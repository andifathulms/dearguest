"""Events per guest group (sessions, family-only akad) and the headcount."""
from datetime import datetime, timezone

from apps.invitations import og
from apps.invitations.models import RSVP, Event, Guest

from .base import APITestBase


def at(hour):
    return datetime(2026, 12, 12, hour, tzinfo=timezone.utc)


class AudienceTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner)
        self.akad = Event.objects.create(invitation=self.inv, event_type='akad', venue_name='Masjid', address='-',
                                         start=at(1), is_primary=True, groups=['Keluarga'], order=0)
        self.sesi1 = Event.objects.create(invitation=self.inv, event_type='resepsi', title='Sesi 1', venue_name='Gedung',
                                          address='-', start=at(4), groups=['keluarga', 'Kantor'], order=1)
        self.sesi2 = Event.objects.create(invitation=self.inv, event_type='resepsi', title='Sesi 2', venue_name='Gedung',
                                          address='-', start=at(6), groups=['Teman'], order=2)
        self.ngunduh = Event.objects.create(invitation=self.inv, event_type='ngunduh_mantu', venue_name='Rumah',
                                            address='-', start=at(9), order=3)
        self.family = Guest.objects.create(invitation=self.inv, name='Om Bambang', group=' KELUARGA ', max_pax=4)
        self.office = Guest.objects.create(invitation=self.inv, name='Rina', group='Kantor', max_pax=2)
        self.friend = Guest.objects.create(invitation=self.inv, name='Agus', group='Teman')

    def titles(self, code=None):
        url = f'/api/invitations/{self.inv.slug}/' + (f'?g={code}' if code else '')
        events = self.client.get(url).data['events']
        self.assertTrue(all('groups' not in e for e in events), 'group names must not reach guests')
        return [e['title'] or e['event_type'] for e in events]

    def test_each_link_sees_its_own_events(self):
        self.assertEqual(self.titles(self.family.code), ['akad', 'Sesi 1', 'ngunduh_mantu'])
        self.assertEqual(self.titles(self.office.code.lower()), ['Sesi 1', 'ngunduh_mantu'])
        self.assertEqual(self.titles(self.friend.code), ['Sesi 2', 'ngunduh_mantu'])
        self.assertEqual(self.titles(), ['ngunduh_mantu'])
        self.assertEqual(self.titles('NOPE99'), ['ngunduh_mantu'])

    def test_every_link_counts_down_to_the_main_event(self):
        # A guest not invited to the akad (the main event) still counts down to it,
        # not to their own first event; only its times reach them, nothing else.
        for code in (self.family.code, self.office.code, self.friend.code, None):
            url = f'/api/invitations/{self.inv.slug}/' + (f'?g={code}' if code else '')
            main = self.client.get(url).data['main_event']
            self.assertEqual(set(main), {'start', 'end', 'timezone'}, code)
            self.assertTrue(main['start'].startswith('2026-12-12T08:00'), (code, main['start']))

    def test_calendar_file_follows_the_same_rule(self):
        url = f'/api/invitations/{self.inv.slug}/events/{self.akad.pk}/calendar.ics'
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.get(f'{url}?g={self.office.code}').status_code, 404)
        self.assertEqual(self.client.get(f'{url}?g={self.family.code}').status_code, 200)
        self.login(self.owner)
        self.assertEqual(self.client.get(url).status_code, 200)

    def test_link_preview_uses_the_guests_first_event(self):
        self.assertIn('Akad', og.preview_data(self.inv, self.family)['event'])
        self.assertIn('Sesi 2', og.preview_data(self.inv, self.friend)['event'])
        self.assertIn('Ngunduh', og.preview_data(self.inv, None)['event'])

    def test_editor_cleans_group_names(self):
        self.login(self.owner)
        url = f'/api/my/invitations/{self.inv.slug}/events/{self.sesi2.pk}/'
        res = self.client.patch(url, {'groups': [' Teman  Kuliah ', 'teman kuliah', '', 'Kantor']}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data['groups'], ['Teman Kuliah', 'Kantor'])
        self.assertEqual(self.client.patch(url, {'groups': 'Kantor'}, format='json').status_code, 400)

    def test_headcount_per_event_and_group(self):
        RSVP.objects.create(invitation=self.inv, guest=self.family, guest_name='Om', attending=True, pax=3)
        RSVP.objects.create(invitation=self.inv, guest=self.friend, guest_name='Agus', attending=False)
        RSVP.objects.create(invitation=self.inv, guest_name='Tamu umum', attending=True, pax=2)   # general link
        self.login(self.owner)
        data = self.client.get(f'/api/invitations/{self.inv.slug}/headcount/').data
        events = {e['title'] or e['event_type']: e for e in data['events']}
        self.assertEqual((events['akad']['invited'], events['akad']['attending_pax'], events['akad']['estimate_max']), (1, 3, 3))
        sesi1 = events['Sesi 1']   # family (3 coming) + office (no answer, up to 2)
        self.assertEqual((sesi1['invited'], sesi1['attending_pax'], sesi1['awaiting_pax'], sesi1['estimate_max']), (2, 3, 2, 5))
        self.assertEqual((events['Sesi 2']['declined'], events['Sesi 2']['estimate_max']), (1, 0))
        self.assertEqual(events['ngunduh_mantu']['attending_pax'], 5)   # everyone's event counts the general answer
        self.assertEqual([g['name'] for g in data['groups']], ['Kantor', 'KELUARGA', 'Teman'])
        self.assertEqual(data['total']['estimate_max'], 3 + 2 + 2)


class PerGuestEventTests(APITestBase):
    """Pengajian for family, akad for family, resepsi for everyone; some
    guests invited one by one."""

    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner)
        self.pengajian = Event.objects.create(invitation=self.inv, event_type='lainnya', title='Pengajian', venue_name='Rumah',
                                              address='-', start=at(1), invited_only=True, order=0)
        self.akad = Event.objects.create(invitation=self.inv, event_type='akad', venue_name='Masjid', address='-',
                                         start=at(3), groups=['Keluarga'], invited_only=True, order=1)
        self.resepsi = Event.objects.create(invitation=self.inv, event_type='resepsi', venue_name='Gedung', address='-',
                                            start=at(6), is_primary=True, order=2)
        self.family = Guest.objects.create(invitation=self.inv, name='Pak Hasan', group='Keluarga', max_pax=4)
        self.rina = Guest.objects.create(invitation=self.inv, name='Rina', group='Kantor', max_pax=2)
        self.guests_url = f'/api/invitations/{self.inv.slug}/guests/'

    def ids(self, code=None):
        url = f'/api/invitations/{self.inv.slug}/' + (f'?g={code}' if code else '')
        events = self.client.get(url).data['events']
        self.assertTrue(all('groups' not in e and 'invited_only' not in e for e in events))
        return [e['id'] for e in events]

    def test_picked_events_win_over_the_group_and_general_link_shows_open_events(self):
        self.assertEqual(self.ids(self.family.code), [self.akad.id, self.resepsi.id])
        self.assertEqual(self.ids(self.rina.code), [self.resepsi.id])
        self.assertEqual(self.ids(), [self.resepsi.id])          # invited-only events stay off the general link
        self.family.event_ids = [self.pengajian.id, self.akad.id, self.resepsi.id]
        self.family.save()
        self.assertEqual(self.ids(self.family.code), [self.pengajian.id, self.akad.id, self.resepsi.id])
        self.rina.event_ids = [self.akad.id]                     # picked: not in Keluarga, still sees the akad, not the resepsi
        self.rina.save()
        self.assertEqual(self.ids(self.rina.code), [self.akad.id])

    def test_owner_picks_events_per_guest(self):
        self.login(self.owner)
        url = f'{self.guests_url}{self.rina.pk}/'
        res = self.client.patch(url, {'event_ids': [self.pengajian.id, self.resepsi.id, 999999]}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual((res.data['event_ids'], res.data['seen_event_ids']), ([self.pengajian.id, self.resepsi.id],) * 2)
        # Picking what the group already gives goes back to following the group.
        res = self.client.patch(url, {'event_ids': [self.resepsi.id]}, format='json')
        self.assertEqual((res.data['event_ids'], res.data['seen_event_ids']), (None, [self.resepsi.id]))
        self.assertEqual(self.client.patch(url, {'event_ids': []}, format='json').status_code, 400)
        self.assertEqual(self.client.patch(url, {'event_ids': [999999]}, format='json').status_code, 400)
        listing = self.client.get(self.guests_url).data
        self.assertEqual([e['id'] for e in listing['events']], [self.pengajian.id, self.akad.id, self.resepsi.id])
        self.assertEqual([e['invited_only'] for e in listing['events']], [True, True, False])
        self.assertEqual(self.client.patch(url, {'name': '  '}, format='json').status_code, 400)

    def test_bulk_invite_and_uninvite(self):
        self.login(self.owner)
        bulk = f'{self.guests_url}bulk/'
        res = self.client.post(bulk, {'ids': [self.family.pk, self.rina.pk], 'action': 'events',
                                      'add': [self.pengajian.id]}, format='json')
        self.assertEqual(res.data, {'updated': 2, 'skipped': []})
        self.family.refresh_from_db(); self.rina.refresh_from_db()
        self.assertEqual(self.family.event_ids, [self.pengajian.id, self.akad.id, self.resepsi.id])
        self.assertEqual(self.rina.event_ids, [self.pengajian.id, self.resepsi.id])
        res = self.client.post(bulk, {'ids': [self.family.pk, self.rina.pk], 'action': 'events',
                                      'remove': [self.pengajian.id, self.resepsi.id]}, format='json')
        self.assertEqual(res.data, {'updated': 1, 'skipped': ['Rina']})   # Rina would be left with nothing
        self.family.refresh_from_db()
        self.assertEqual(self.family.event_ids, [self.akad.id])
        self.client.post(bulk, {'ids': [self.rina.pk], 'action': 'group', 'group': ' Teman  kuliah '}, format='json')
        self.rina.refresh_from_db()
        self.assertEqual(self.rina.group, 'Teman kuliah')
        other = self.make_invitation(owner=self.make_user('someone-else'), slug='lain')
        stranger = Guest.objects.create(invitation=other, name='Asing')
        self.client.post(bulk, {'ids': [stranger.pk], 'action': 'delete'}, format='json')
        self.assertTrue(Guest.objects.filter(pk=stranger.pk).exists())   # another couple's guest is untouched

    def test_add_and_import_with_events(self):
        self.login(self.owner)
        res = self.client.post(self.guests_url, {'names': ['Dimas', 'Ayu'], 'group': 'Keluarga',
                                                 'event_ids': [self.pengajian.id, self.akad.id, self.resepsi.id]}, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual({g['event_ids'] and len(g['event_ids']) for g in res.data}, {3})
        res = self.client.post(f'{self.guests_url}import/', {
            'rows': [{'name': 'Joko', 'group': 'Kantor'}, {'name': 'Sari', 'group': 'Keluarga'}],
            'event_ids': [self.akad.id, self.resepsi.id]}, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(Guest.objects.get(name='Joko').event_ids, [self.akad.id, self.resepsi.id])
        self.assertIsNone(Guest.objects.get(name='Sari').event_ids)   # Keluarga already gives akad + resepsi

    def answer(self, guest, **data):
        return self.client.post(f'/api/invitations/{self.inv.slug}/rsvp/',
                                {'guest_name': guest.name, 'attending': True, 'pax': 2, 'guest_code': guest.code, **data},
                                format='json')

    def test_rsvp_per_event_and_headcount(self):
        self.assertEqual(self.answer(self.family, event_ids=[self.resepsi.id, self.pengajian.id]).status_code, 201)
        rsvp = RSVP.objects.get(guest=self.family)
        self.assertEqual(rsvp.event_ids, [self.resepsi.id])       # the pengajian isn't one of his events
        self.answer(self.family, event_ids=[self.akad.id, self.resepsi.id])
        rsvp.refresh_from_db()
        self.assertIsNone(rsvp.event_ids)                          # all of them
        self.answer(self.family, event_ids=[self.akad.id])
        self.answer(self.rina, event_ids=[])                       # ticked nothing: not coming
        self.assertFalse(RSVP.objects.get(guest=self.rina).attending)
        self.login(self.owner)
        data = self.client.get(f'/api/invitations/{self.inv.slug}/headcount/').data
        events = {e['id']: e for e in data['events']}
        self.assertEqual((events[self.akad.id]['attending_pax'], events[self.resepsi.id]['attending_pax']), (2, 0))
        self.assertEqual((events[self.resepsi.id]['invited'], events[self.resepsi.id]['declined']), (2, 2))
        self.assertEqual(events[self.pengajian.id]['invited'], 0)
        listed = {r['guest_name']: r['coming_event_ids'] for r in self.client.get(f'/api/invitations/{self.inv.slug}/rsvps/').data['rsvps']}
        self.assertEqual(listed, {'Pak Hasan': [self.akad.id], 'Rina': []})
        csv_text = self.client.get(f'/api/invitations/{self.inv.slug}/rsvps.csv').content.decode()
        self.assertIn('Akad Nikah', csv_text)

    def test_deleting_an_event_forgets_it(self):
        self.rina.event_ids = [self.pengajian.id]
        self.rina.save()
        self.family.event_ids = [self.pengajian.id, self.resepsi.id]
        self.family.save()
        self.pengajian.delete()
        self.rina.refresh_from_db(); self.family.refresh_from_db()
        self.assertEqual((self.rina.event_ids, self.family.event_ids), (None, [self.resepsi.id]))

    def test_editor_keeps_invited_only_and_groups_in_step(self):
        self.login(self.owner)
        url = f'/api/my/invitations/{self.inv.slug}/events/{self.resepsi.pk}/'
        self.assertTrue(self.client.patch(url, {'groups': ['Kantor']}, format='json').data['invited_only'])
        res = self.client.patch(url, {'invited_only': False}, format='json')
        self.assertEqual((res.data['invited_only'], res.data['groups']), (False, []))
        res = self.client.patch(url, {'invited_only': True, 'groups': []}, format='json')
        self.assertEqual((res.data['invited_only'], res.data['groups']), (True, []))
        self.assertEqual(self.client.patch(url, {'groups': []}, format='json').data['invited_only'], False)   # an older editor
