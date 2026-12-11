"""Kamera Tamu (kamera.py): the roll per phone, the window, the reveal (at once
or overnight), the photographer's name and message, the couple's album, and
the local storage stand-in used in tests."""
import io
import shutil
import tempfile
from datetime import datetime, timedelta, timezone as dt_timezone
from unittest import mock

from django.contrib.auth.models import User
from django.test import override_settings
from PIL import Image

from apps.invitations import kamera
from apps.invitations.models import Event, KameraGuest, KameraShot

from .base import APITestBase

# The wedding: Saturday 12 December 2026, 10:00 and 19:00 WIB.
AKAD = datetime(2026, 12, 12, 3, tzinfo=dt_timezone.utc)
RESEPSI = datetime(2026, 12, 12, 12, tzinfo=dt_timezone.utc)
DURING = datetime(2026, 12, 12, 14, tzinfo=dt_timezone.utc)            # 21:00 WIB, at the reception
BEFORE = datetime(2026, 12, 11, 10, tzinfo=dt_timezone.utc)            # the day before
NEXT_EARLY = datetime(2026, 12, 12, 23, 30, tzinfo=dt_timezone.utc)    # 06:30 WIB next day: closed, not yet developed
NEXT_MORNING = datetime(2026, 12, 13, 0, 30, tzinfo=dt_timezone.utc)   # 07:30 WIB: developed
DEVICE = 'phone-1234567890abcdef'


def jpeg(size=(400, 300)):
    out = io.BytesIO()
    Image.new('RGB', size, (180, 120, 90)).save(out, 'JPEG', quality=80)
    return out.getvalue()


def at(moment):
    return mock.patch('apps.invitations.kamera.timezone.now', return_value=moment)


class KameraBase(APITestBase):
    """A live invitation with Kamera Tamu, and a phone's flow."""
    def setUp(self):
        super().setUp()
        self.media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media, ignore_errors=True)
        settings = override_settings(MEDIA_ROOT=self.media)
        settings.enable()
        self.addCleanup(settings.disable)
        self.owner = User.objects.create_user('andini', password='x-Strong-pass-91')
        self.inv = self.make_invitation(owner=self.owner, slug='live', active=True, addons=['kamera-tamu-10'])
        Event.objects.create(invitation=self.inv, event_type='akad', venue_name='-', address='-', start=AKAD, is_primary=True)
        Event.objects.create(invitation=self.inv, event_type='resepsi', venue_name='-', address='-', start=RESEPSI)

    def join(self, device=DEVICE, slug='live', name='Raka', message='Selamat menempuh hidup baru!'):
        return self.client.post(f'/api/invitations/{slug}/kamera/guest/',
                                {'device': device, 'name': name, 'message': message}, format='json')

    def shoot(self, device=DEVICE, slug='live'):
        """The phone's whole flow: name, claim, upload both files, confirm. Returns the last response."""
        self.join(device, slug)
        photo, thumb = jpeg((1200, 900)), jpeg((300, 225))
        res = self.client.post(f'/api/invitations/{slug}/kamera/shots/',
                               {'device': device, 'size': len(photo), 'thumb_size': len(thumb)}, format='json')
        if res.status_code != 201:
            return res
        for part, data in (('photo', photo), ('thumb', thumb)):
            put = self.client.generic('PUT', res.data[part]['url'], data, content_type='image/jpeg')
            self.assertEqual(put.status_code, 200)
        return self.client.post(f"/api/invitations/{slug}/kamera/shots/{res.data['id']}/done/", {'device': device}, format='json')


class KameraTests(KameraBase):
    def test_schedule_opens_on_the_day_closes_at_six_reveals_at_seven(self):
        self.inv.kamera_reveal = 'morning'
        opens, closes, reveal, delete_at = kamera.schedule(self.inv)
        self.assertEqual(opens.isoformat(), '2026-12-12T00:00:00+07:00')
        self.assertEqual(closes.isoformat(), '2026-12-13T06:00:00+07:00')
        self.assertEqual(reveal.isoformat(), '2026-12-13T07:00:00+07:00')
        self.assertEqual(delete_at - reveal, timedelta(days=kamera.KEEP_DAYS))

    def test_by_default_the_couple_sees_the_photos_at_once(self):
        self.assertEqual(self.inv.kamera_reveal, 'now')
        opens, _, reveal, delete_at = kamera.schedule(self.inv)
        self.assertEqual(reveal, opens)
        self.assertEqual(delete_at.isoformat(), '2027-02-11T07:00:00+07:00')   # still 60 days after the morning
        with at(DURING):
            self.shoot()
        self.login(self.owner)
        with at(DURING):
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertTrue(album['revealed'])
        self.assertEqual(len(album['photos']), 1)

    def test_the_couple_chooses_when_the_photos_show(self):
        self.login(self.owner)
        res = self.client.patch('/api/my/invitations/live/kamera/', {'reveal': 'morning'}, format='json')
        self.assertEqual(res.data['reveal'], 'morning')
        self.inv.refresh_from_db()
        self.assertEqual(self.inv.kamera_reveal, 'morning')
        self.assertEqual(self.client.patch('/api/my/invitations/live/kamera/', {'reveal': 'later'}, format='json').status_code, 400)

    def test_no_photo_before_a_name_and_a_message(self):
        with at(DURING):
            res = self.client.post('/api/invitations/live/kamera/shots/', {'device': DEVICE, 'size': 5000, 'thumb_size': 500},
                                   format='json')
            self.assertEqual((res.status_code, res.data['code']), (403, 'name'))
            self.assertEqual(self.join(name='  ').status_code, 400)
            self.assertEqual(self.join(message='').data['field'], 'message')
            self.assertEqual(self.join(name='x' * 61).status_code, 400)
            self.assertEqual(self.join(name='  Raka   Pratama ').data['name'], 'Raka Pratama')
            self.assertEqual(self.join(name='Raka P.').status_code, 200)   # changed, not doubled
            status = self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data
            self.assertEqual((status['name'], status['message']), ('Raka P.', 'Selamat menempuh hidup baru!'))
            self.assertEqual(self.client.get('/api/invitations/live/kamera/?device=another-phone-12345678').data['name'], '')
        self.assertEqual(KameraGuest.objects.count(), 1)

    def test_the_album_shows_who_took_each_photo_and_their_message(self):
        with at(DURING):
            self.shoot()
            self.shoot()
            self.join('quiet-phone-1234567890', name='Sari')   # named, never shot: not listed
        self.login(self.owner)
        with at(DURING):
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertEqual([p['by'] for p in album['photos']], ['Raka', 'Raka'])
        self.assertEqual(album['photos'][0]['message'], 'Selamat menempuh hidup baru!')   # beside the photo in the viewer
        self.assertEqual(album['guests'], [{'name': 'Raka', 'message': 'Selamat menempuh hidup baru!', 'photos': 2}])

    def test_pre_wedding_events_and_ngunduh_mantu_dont_open_the_camera(self):
        Event.objects.create(invitation=self.inv, event_type='lainnya', title='Pengajian', venue_name='-', address='-',
                             start=AKAD - timedelta(days=7))
        Event.objects.create(invitation=self.inv, event_type='ngunduh_mantu', venue_name='-', address='-',
                             start=AKAD + timedelta(days=14))
        opens, closes, reveal, _ = kamera.schedule(self.inv)
        self.assertEqual((opens.isoformat(), closes.isoformat()), ('2026-12-12T00:00:00+07:00', '2026-12-13T06:00:00+07:00'))

    def test_an_event_marked_main_counts_whatever_its_type(self):
        Event.objects.filter(invitation=self.inv).delete()
        Event.objects.create(invitation=self.inv, event_type='adat', venue_name='-', address='-', start=AKAD, is_primary=True)
        Event.objects.create(invitation=self.inv, event_type='lainnya', venue_name='-', address='-', start=AKAD - timedelta(days=3))
        self.assertEqual(kamera.schedule(self.inv)[0].isoformat(), '2026-12-12T00:00:00+07:00')

    def test_a_guest_shoots_their_roll_and_no_more(self):
        self.inv.addons = ['kamera-tamu-10']
        self.inv.save()
        with at(DURING):
            for _ in range(10):
                self.assertEqual(self.shoot().status_code, 200)
            res = self.shoot()
            self.assertEqual(res.status_code, 403)
            self.assertEqual(res.data['code'], 'roll')
            status = self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data
            self.assertEqual((status['mode'], status['used'], status['left']), ('live', 10, 0))
            self.assertEqual(self.shoot(device='another-phone-12345678').status_code, 200)   # another phone, a new roll
        self.assertEqual(KameraShot.objects.filter(ready=True).count(), 11)

    def test_the_bigger_tier_wins(self):
        self.inv.addons = ['kamera-tamu-5', 'kamera-tamu-10']
        self.assertEqual(kamera.tier(self.inv), {'roll': 10, 'cap': 1500})
        self.inv.addons = ['kamera-tamu-5']
        self.assertEqual(kamera.tier(self.inv)['roll'], 5)
        self.inv.addons = ['kamera-tamu-24']   # off sale, still honoured
        self.assertEqual(kamera.tier(self.inv)['roll'], 24)

    def claim_and_upload(self, device=DEVICE):
        """A phone that uploaded both files, then lost its signal before confirming."""
        self.join(device)
        photo, thumb = jpeg((1200, 900)), jpeg((300, 225))
        res = self.client.post('/api/invitations/live/kamera/shots/',
                               {'device': device, 'size': len(photo), 'thumb_size': len(thumb)}, format='json')
        for part, data in (('photo', photo), ('thumb', thumb)):
            self.client.generic('PUT', res.data[part]['url'], data, content_type='image/jpeg')
        return res.data['id']

    def test_a_photo_uploaded_but_never_confirmed_is_kept(self):
        with at(DURING):
            self.claim_and_upload()
            self.client.post('/api/invitations/live/kamera/shots/', {'device': DEVICE, 'size': 5000, 'thumb_size': 500},
                             format='json')   # claimed, never uploaded
        self.assertEqual(KameraShot.objects.filter(ready=True).count(), 0)
        self.assertEqual(kamera.purge(DURING + timedelta(hours=3)),
                         {'kamera_unfinished': 1, 'kamera_rescued': 1, 'kamera_expired': 0, 'kamera_tests': 0})
        self.assertEqual(KameraShot.objects.filter(ready=True).count(), 1)

    def test_the_album_settles_unconfirmed_photos_without_waiting_for_the_night(self):
        with at(DURING):
            self.claim_and_upload()
        self.login(self.owner)
        with at(DURING + timedelta(minutes=5)):   # its upload link is still alive: left alone
            self.assertEqual(self.client.get('/api/my/invitations/live/kamera/').data['count'], 0)
        with at(DURING + timedelta(minutes=25)):
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertEqual((album['count'], [p['by'] for p in album['photos']]), (1, ['Raka']))

    def test_a_confirmation_sent_twice_is_harmless(self):
        with at(DURING):
            shot = self.claim_and_upload()
            for _ in range(2):
                res = self.client.post(f'/api/invitations/live/kamera/shots/{shot}/done/', {'device': DEVICE}, format='json')
                self.assertEqual(res.status_code, 200)
            self.assertEqual(self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data['used'], 1)

    def test_a_whole_wedding_fits_through_one_venue_wifi(self):
        rate = kamera.KameraThrottle().get_rate()
        per_hour = int(rate.split('/')[0])
        self.assertGreaterEqual(per_hour, 2 * kamera.TIERS['kamera-tamu-24']['cap'])   # two calls per photo

    def test_closed_before_the_day_and_after_six(self):
        for moment in (BEFORE, NEXT_EARLY):
            with at(moment):
                res = self.shoot()
                self.assertEqual(res.status_code, 403, moment)
                self.assertEqual(res.data['code'], 'closed')

    def test_without_the_add_on_or_on_a_draft_guests_get_nothing(self):
        self.make_invitation(slug='plain', active=True)
        self.make_invitation(slug='draft', active=False, addons=['kamera-tamu-10'])
        with at(DURING):
            for slug in ('plain', 'draft'):
                self.assertFalse(self.client.get(f'/api/invitations/{slug}/kamera/?device={DEVICE}').data['enabled'])
                self.assertEqual(self.shoot(slug=slug).status_code, 404)

    def test_the_couple_tries_it_any_time_and_sees_their_tests_at_once(self):
        self.login(self.owner)
        with at(BEFORE):
            self.assertEqual(self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data['mode'], 'test')
            self.assertEqual(self.shoot().status_code, 200)
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertEqual(len(album['tests']), 1)
        self.assertEqual(album['count'], 0)   # tests are not the guests' album

    def test_the_album_develops_the_next_morning(self):
        self.inv.kamera_reveal = 'morning'
        self.inv.save()
        with at(DURING):
            self.shoot()
        self.login(self.owner)
        with at(NEXT_EARLY):
            album = self.client.get('/api/my/invitations/live/kamera/').data
            self.assertEqual((album['revealed'], album['count'], album['photos'], album['guests']), (False, 1, [], []))
        with at(NEXT_MORNING):
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertTrue(album['revealed'])
        self.assertEqual(len(album['photos']), 1)
        res = self.client.get(album['photos'][0]['thumb'])   # the signed view link (local stand-in)
        self.assertEqual(res.status_code, 200)

    def test_a_bad_upload_is_refused_and_frees_the_frame(self):
        with at(DURING):
            self.join()
            res = self.client.post('/api/invitations/live/kamera/shots/', {'device': DEVICE, 'size': 5000, 'thumb_size': 500},
                                   format='json')
            # Nothing uploaded: the confirmation fails and the frame is given back.
            done = self.client.post(f"/api/invitations/live/kamera/shots/{res.data['id']}/done/", {'device': DEVICE}, format='json')
            self.assertEqual(done.status_code, 400)
            self.assertEqual(self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data['used'], 0)

    def test_upload_link_pins_the_length(self):
        with at(DURING):
            self.join()
            res = self.client.post('/api/invitations/live/kamera/shots/', {'device': DEVICE, 'size': 5000, 'thumb_size': 500},
                                   format='json')
        put = self.client.generic('PUT', res.data['photo']['url'], b'x' * 4999, content_type='image/jpeg')
        self.assertEqual(put.status_code, 400)

    def test_sizes_and_devices_are_checked(self):
        with at(DURING):
            for body in ({'device': 'short', 'size': 5000, 'thumb_size': 500},
                         {'device': DEVICE, 'size': 50 * 1024 * 1024, 'thumb_size': 500},
                         {'device': DEVICE, 'size': 5000, 'thumb_size': 0}):
                self.assertEqual(self.client.post('/api/invitations/live/kamera/shots/', body, format='json').status_code, 400)

    def test_demos_show_the_camera_but_upload_nothing(self):
        with mock.patch('apps.invitations.kamera.themes.is_demo_slug', return_value=True):
            self.assertEqual(self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data['mode'], 'demo')
            self.assertEqual(self.shoot().status_code, 403)

    def test_the_couple_deletes_a_photo_and_its_files(self):
        with at(DURING):
            self.shoot()
        shot = KameraShot.objects.get()
        path = kamera.storage._local_path(shot.key)
        self.assertTrue(path.is_file())
        self.login(self.owner)
        self.assertEqual(self.client.delete(f'/api/my/invitations/live/kamera/{shot.pk}/').status_code, 204)
        self.assertFalse(path.is_file())

    def test_purge_removes_old_albums_and_unfinished_uploads(self):
        with at(DURING):
            self.shoot()
            self.client.post('/api/invitations/live/kamera/shots/', {'device': DEVICE, 'size': 5000, 'thumb_size': 500}, format='json')
        self.assertTrue(KameraGuest.objects.exists())
        self.assertEqual(kamera.purge(DURING + timedelta(minutes=5)), {'kamera_unfinished': 0, 'kamera_rescued': 0, 'kamera_expired': 0, 'kamera_tests': 0})
        self.assertEqual(kamera.purge(DURING + timedelta(hours=3))['kamera_unfinished'], 1)
        self.assertEqual(kamera.purge(NEXT_MORNING + timedelta(days=61))['kamera_expired'], 1)
        self.assertFalse(KameraShot.objects.exists())
        self.assertFalse(KameraGuest.objects.exists())   # the names and messages go too

    @override_settings(DEBUG=False, TESTING=False)
    def test_off_in_production_until_r2_is_set(self):
        with at(DURING):
            self.assertFalse(self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data['enabled'])

    def test_the_card_speaks_of_kamera_tamu_when_bought(self):
        from apps.invitations import photobooth
        self.assertEqual(photobooth.card_data(self.inv, 'kamera')['kamera'], 10)
        self.inv.addons = []
        self.assertEqual(photobooth.card_data(self.inv, 'kamera')['kamera'], 0)


class KameraRehearsalTests(KameraBase):
    """A rehearsal (gladi): staff open the camera before the day; guests' shots are tests."""
    def open_rehearsal(self, moment=BEFORE):
        self.inv.kamera_rehearsal_from = moment - timedelta(minutes=1)
        self.inv.save(update_fields=['kamera_rehearsal_from'])

    def test_closed_the_day_before_unless_staff_open_a_rehearsal(self):
        with at(BEFORE):
            self.assertEqual(self.shoot().data['code'], 'closed')
        self.open_rehearsal()
        with at(BEFORE):
            status = self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data
            self.assertEqual((status['mode'], status['open'], status['rehearsal']), ('rehearsal', True, True))
            self.assertEqual(status['roll'], kamera.tier(self.inv)['roll'])   # the wedding's own roll
            self.assertEqual(self.shoot().status_code, 200)
        shot = KameraShot.objects.get(invitation=self.inv)
        self.assertTrue(shot.test)

    def test_rehearsal_shots_are_not_counted_nor_in_the_album(self):
        self.open_rehearsal()
        with at(BEFORE):
            self.shoot()
        with at(DURING):   # the real window: a fresh roll, the real mode
            status = self.client.get(f'/api/invitations/live/kamera/?device={DEVICE}').data
            self.assertEqual((status['mode'], status['used']), ('live', 0))
            self.shoot()
        self.login(self.owner)
        with at(DURING):
            album = self.client.get('/api/my/invitations/live/kamera/').data
        self.assertEqual((album['count'], len(album['photos']), len(album['tests'])), (1, 1, 1))

    def test_test_shots_go_once_the_day_is_over(self):
        self.open_rehearsal()
        with at(BEFORE):
            self.shoot()
        with at(DURING):
            self.shoot()
        self.assertEqual(kamera.purge(NEXT_MORNING)['kamera_tests'], 1)
        self.assertEqual(list(KameraShot.objects.values_list('test', flat=True)), [False])

    def test_staff_open_and_close_it_from_the_backoffice(self):
        from apps.invitations import staff_actions
        staff = User.objects.create_user('admin', password='x-Strong-pass-91', is_staff=True)
        staff_actions.set_kamera_rehearsal(self.inv, staff, True)
        self.assertIsNotNone(self.inv.kamera_rehearsal_from)
        staff_actions.set_kamera_rehearsal(self.inv, staff, False)
        self.inv.refresh_from_db()
        self.assertIsNone(self.inv.kamera_rehearsal_from)
