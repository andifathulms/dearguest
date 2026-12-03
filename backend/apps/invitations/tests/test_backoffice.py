"""The backoffice (/backoffice, API at /api/staff/): activity recorded at the
right moments without personal data; a staff login that needs the
authenticator code and a session the couples' login can't stand in for;
revenue and reset links for the owner only; each staff action; and the Staf
group and activated_at backfill (migrations 0054/0055)."""
from datetime import timedelta
from urllib.parse import parse_qs, urlsplit

from django.contrib.admin.models import LogEntry
from django.contrib.auth.models import Group, User
from django.core.management import call_command
from django.test import Client, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from django_otp.oath import totp
from django_otp.plugins.otp_totp.models import TOTPDevice
from rest_framework.test import APIClient

from apps.invitations import activity, funnel, themes
from apps.invitations.models import (
    AbuseReport, ActivityEvent, Coupon, CoupleProfile, Event, Guest, Invitation, Payment, RSVP,
    Testimonial,
)
from apps.invitations.retention import delete_invitation
from apps.invitations.staff_urls import urlpatterns as STAFF_PATTERNS

from .base import APITestBase
from .migration_base import MigrationTestCase

PASSWORD = 'x-Strong-pass-91'


class ActivityRecordingTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.client.force_authenticate(self.owner)

    def kinds(self):
        return list(ActivityEvent.objects.order_by('created_at').values_list('kind', flat=True))

    def test_register_is_recorded_with_its_source_only(self):
        self.client.force_authenticate(None)
        res = self.client.post('/api/auth/register/', {
            'username': 'sinta', 'password': PASSWORD, 'email': 'sinta@example.com', 'whatsapp': '081234567890',
            'utm': {'utm_source': 'ig'}}, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        ev = ActivityEvent.objects.get(kind='register')
        self.assertEqual(ev.user.username, 'sinta')
        self.assertEqual(ev.meta, {'source': 'ig'})

    def test_draft_theme_change_request_and_activation(self):
        res = self.client.post('/api/my/invitations/', {'slug': 'rani-dimas', 'wedding_date': '2027-02-14'}, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        inv = Invitation.objects.get(slug='rani-dimas')
        other = next(t for t in themes.entries() if themes.is_selectable(t) and t != inv.theme)
        self.client.patch('/api/my/invitations/rani-dimas/', {'theme': other}, format='json')
        self.client.patch('/api/my/invitations/rani-dimas/', {'opening_text': 'Halo'}, format='json')  # no theme change
        self.client.post('/api/my/invitations/rani-dimas/request-activation/')
        inv.refresh_from_db()
        inv.activation_code = 'A7K2QX'
        inv.save(update_fields=['activation_code'])
        self.client.post('/api/my/invitations/rani-dimas/activate/', {'code': 'a7k2qx'}, format='json')

        self.assertEqual(self.kinds(), ['invitation_created', 'theme_changed', 'activation_requested', 'activated'])
        self.assertEqual(ActivityEvent.objects.get(kind='theme_changed').meta['new'], other)
        inv.refresh_from_db()
        self.assertIsNotNone(inv.activated_at)

    def test_events_survive_account_deletion_without_the_link(self):
        inv = self.make_invitation(owner=self.owner)
        activity.record('activation_requested', inv, self.owner)
        delete_invitation(inv)
        self.owner.delete()
        ev = ActivityEvent.objects.get(kind='activation_requested')
        self.assertIsNone(ev.invitation)
        self.assertIsNone(ev.user)

    def test_old_activity_and_reports_are_pruned(self):
        old = activity.record('register')
        ActivityEvent.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=activity.KEEP_DAYS + 1))
        activity.record('register')
        report = AbuseReport.objects.create(url='a', reason='spam')
        AbuseReport.objects.filter(pk=report.pk).update(created_at=timezone.now() - timedelta(days=366))
        AbuseReport.objects.create(url='b', reason='spam')
        call_command('purge_expired', stdout=open('/dev/null', 'w'))
        self.assertEqual(ActivityEvent.objects.count(), 1)
        self.assertEqual(list(AbuseReport.objects.values_list('url', flat=True)), ['b'])


class ActivatedAtTests(APITestBase):
    def test_first_activation_is_stamped_once(self):
        inv = self.make_invitation(active=False)
        self.assertIsNone(inv.activated_at)
        inv.is_active = True
        inv.save(update_fields=['is_active'])
        inv.refresh_from_db()
        first = inv.activated_at
        self.assertIsNotNone(first)
        inv.is_active = False
        inv.save()
        inv.is_active = True
        inv.save()
        inv.refresh_from_db()
        self.assertEqual(inv.activated_at, first)


class StaffBase(APITestBase):
    """Helpers that log in through the staff login, with the OTP check off."""

    def staff(self, name='bantu', owner=False):
        user = User.objects.create_user(name, password=PASSWORD, is_staff=True, is_superuser=owner)
        if not owner:
            user.groups.add(Group.objects.get(name='Staf'))
        return user

    def login(self, user):
        self.client = APIClient()
        with override_settings(ADMIN_REQUIRE_OTP=False):
            res = self.client.post('/api/staff/login/', {'username': user.username, 'password': PASSWORD}, format='json')
        self.assertEqual(res.status_code, 200, res.content)

    def as_owner(self):
        self.login(User.objects.filter(username='pemilik').first() or self.staff('pemilik', owner=True))

    def as_helper(self):
        self.login(User.objects.filter(username='bantu').first() or self.staff())


@override_settings(ADMIN_REQUIRE_OTP=True)
class StaffLoginTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.user = self.staff('pemilik', owner=True)
        self.device = TOTPDevice.objects.create(user=self.user, name='hp', confirmed=True)

    def code(self):
        d = self.device
        return str(totp(d.bin_key, d.step, d.t0, d.digits, d.drift)).zfill(6)

    def post(self, **data):
        return self.client.post('/api/staff/login/', {'username': 'pemilik', 'password': PASSWORD, **data}, format='json')

    def test_password_alone_is_not_enough(self):
        self.assertEqual(self.post().status_code, 400)
        self.assertEqual(self.client.get('/api/staff/me/').status_code, 401)

    def test_password_and_code_get_in(self):
        res = self.post(otp=self.code())
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data, {'username': 'pemilik', 'role': 'owner', 'can_see_revenue': True,
                                    'can_manage_vouchers': True})
        self.client.post('/api/auth/refresh/')   # the staff claim survives a refresh
        self.assertEqual(self.client.get('/api/staff/overview/').status_code, 200)

    def test_couples_cannot_log_in_here(self):
        self.make_user('pasangan')
        res = self.client.post('/api/staff/login/', {'username': 'pasangan', 'password': PASSWORD, 'otp': '000000'},
                               format='json')
        self.assertEqual(res.status_code, 400)

    def test_five_failures_lock_the_login_out(self):
        for _ in range(5):
            self.assertEqual(self.post(otp='000000').status_code, 400)
        self.assertEqual(self.post(otp=self.code()).status_code, 429)

    def test_the_couples_login_does_not_open_the_backoffice(self):
        res = self.client.post('/api/auth/login/', {'username': 'pemilik', 'password': PASSWORD}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(self.client.get('/api/staff/overview/').status_code, 403)


class StaffAccessTests(StaffBase):
    """Every /api/staff/ endpoint but the login refuses the anonymous, couples
    and staff whose session didn't come from the staff login. The ownership
    sweep (test_ownership) leaves api/staff/ to this class."""

    def check_denied(self, client):
        for p in STAFF_PATTERNS:
            route = str(p.pattern)
            if route == 'login/':
                continue
            url = '/api/staff/' + route.replace('<int:pk>', '1')
            for method in ('get', 'post'):
                with self.subTest(url=url, method=method):
                    self.assertIn(getattr(client, method)(url, {}, format='json').status_code, (401, 403, 405))

    def test_anonymous(self):
        self.check_denied(APIClient())

    def test_a_couple(self):
        client = APIClient()
        client.force_authenticate(self.make_user('pasangan'))
        self.check_denied(client)

    def test_staff_without_the_staff_login(self):
        client = APIClient()
        client.force_authenticate(self.staff())
        self.check_denied(client)

    def test_owner_only_endpoints(self):
        self.as_helper()
        couple = self.make_user('pasangan')
        self.assertEqual(self.client.get('/api/staff/revenue/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/staff/couples/{couple.pk}/reset-link/').status_code, 403)
        self.assertEqual(self.client.get('/api/staff/me/').data,
                         {'username': 'bantu', 'role': 'staff', 'can_see_revenue': False,
                          'can_manage_vouchers': False})

    def test_staf_group(self):
        perms = set(Group.objects.get(name='Staf').permissions.values_list('codename', flat=True))
        self.assertIn('add_payment', perms)
        self.assertIn('change_abusereport', perms)
        self.assertNotIn('view_payment', perms)
        self.assertFalse(any(p.startswith('delete_') for p in perms))


class OverviewTests(StaffBase):
    def test_numbers_and_revenue_for_the_owner_only(self):
        inv = self.make_invitation(active=False, activation_requested=True,
                                   activation_requested_at=timezone.now() - timedelta(hours=26))
        Payment.objects.create(invitation=inv, tier='premium', amount=99000)
        demo = next(t['demoSlug'] for t in themes.entries().values() if t.get('demoSlug'))
        self.make_invitation(slug=demo, active=True)
        self.as_owner()
        numbers = self.client.get('/api/staff/overview/').data['numbers']
        self.assertEqual((numbers['pending_activations'], numbers['live'], numbers['revenue_month']), (1, 0, 99000))

        self.as_helper()
        res = self.client.get('/api/staff/overview/')
        self.assertNotIn('revenue_month', res.data['numbers'])
        self.assertNotIn(b'99000', res.content)

    def test_wedding_watch_flags_what_is_not_ready(self):
        soon = timezone.localdate() + timedelta(days=3)
        ready = self.make_invitation(slug='siap-nikah', wedding_date=soon)
        Event.objects.create(invitation=ready, event_type='akad', start=timezone.now() + timedelta(days=3),
                             venue_name='Masjid', address='Jl. Melati')
        Guest.objects.create(invitation=ready, name='Tamu', sent_at=timezone.now())
        self.make_invitation(slug='belum-siap', wedding_date=soon, active=False)
        self.make_invitation(slug='masih-lama', wedding_date=soon + timedelta(days=30))
        self.as_helper()
        rows = {w['slug']: w for w in self.client.get('/api/staff/watch/').data['results']}
        self.assertEqual(set(rows), {'siap-nikah', 'belum-siap'})
        self.assertEqual(rows['siap-nikah']['flags'], [])
        self.assertIn({'tone': 'bad', 'text': 'belum aktif'}, rows['belum-siap']['flags'])

    def test_activity_feed_filters(self):
        a = self.make_invitation(slug='andini-bagus')
        b = self.make_invitation(slug='sari-joko')
        activity.record('activation_requested', a)
        activity.record('guests_imported', b, count=12)
        activity.record('register')
        self.as_helper()
        res = self.client.get('/api/staff/activity/', {'kind': 'guests_imported'})
        self.assertEqual([r['text'] for r in res.data['results']], ['12 tamu diimpor'])
        res = self.client.get('/api/staff/activity/', {'slug': 'andini'})
        self.assertEqual([r['slug'] for r in res.data['results']], ['andini-bagus'])

    def test_system(self):
        self.as_helper()
        res = self.client.get('/api/staff/system/')
        self.assertIn('database', [c['key'] for c in res.data['checks']])


class InvitationTests(StaffBase):
    def test_status_filter_and_counts(self):
        today = timezone.localdate()
        live = self.make_invitation(slug='aktif')
        for i in range(3):
            Guest.objects.create(invitation=live, name=f'T{i}', open_count=2)
        self.make_invitation(slug='draf', active=False)
        self.make_invitation(slug='minta', active=False, activation_requested=True)
        self.make_invitation(slug='lewat', wedding_date=today - timedelta(days=200))
        self.as_helper()
        res = self.client.get('/api/staff/invitations/', {'status': 'live'})
        self.assertEqual([r['slug'] for r in res.data['results']], ['aktif'])
        row = res.data['results'][0]
        self.assertEqual((row['guests'], row['opens'], row['missing']), (3, 6, ['acara', 'foto']))
        self.assertEqual(res.data['status_counts'], {'purged': 0, 'expired': 1, 'live': 1, 'requested': 1, 'draft': 1})
        self.assertEqual(self.client.get('/api/staff/invitations/', {'q': 'Andini'}).data['count'], 4)

    def test_actions_are_audited(self):
        inv = self.make_invitation(slug='perpanjang')
        before = inv.expires_at
        self.as_helper()
        for action in ('extend', 'watermark_off', 'deactivate'):
            res = self.client.post(f'/api/staff/invitations/{inv.pk}/action/', {'action': action}, format='json')
            self.assertEqual(res.status_code, 200)
        res = self.client.post(f'/api/staff/invitations/{inv.pk}/action/', {'action': 'delete'}, format='json')
        self.assertEqual(res.status_code, 400)
        inv.refresh_from_db()
        self.assertEqual((inv.expires_at, inv.watermark, inv.is_active), (before + timedelta(days=30), False, False))
        self.assertEqual(ActivityEvent.objects.filter(kind='staff_action', invitation=inv).count(), 3)
        self.assertEqual(LogEntry.objects.filter(object_id=str(inv.pk)).count(), 3)

    def test_detail_shows_payments_to_the_owner_only(self):
        inv = self.make_invitation()
        Payment.objects.create(invitation=inv, tier='premium', amount=99000)
        self.as_helper()
        self.assertNotIn('payments', self.client.get(f'/api/staff/invitations/{inv.pk}/').data)
        self.as_owner()
        self.assertEqual(self.client.get(f'/api/staff/invitations/{inv.pk}/').data['payments'][0]['amount'], 99000)


class FulfillTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user('pasangan')
        self.inv = self.make_invitation(owner=self.couple, active=False, activation_requested=True,
                                        activation_requested_at=timezone.now())

    def test_staff_record_a_payment_and_get_the_code(self):
        self.as_helper()
        self.assertEqual([r['slug'] for r in self.client.get('/api/staff/activations/').data['results']], [self.inv.slug])
        coupon = Coupon.objects.create(code='MUA10', discount_percent=10)
        res = self.client.post(f'/api/staff/activations/{self.inv.pk}/fulfill/', {
            'tier': 'bisnis', 'amount': 179000, 'channel': 'qris', 'coupon': coupon.pk}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        self.inv.refresh_from_db()
        self.assertEqual(res.data['activation_code'], self.inv.activation_code)
        payment = Payment.objects.get()
        self.assertEqual((payment.amount, payment.tier, payment.channel, payment.coupon, payment.recorded_by.username),
                         (179000, 'bisnis', 'qris', coupon, 'bantu'))
        self.assertEqual(CoupleProfile.objects.get(user=self.couple).max_invitations, 2)

    def test_bad_input_changes_nothing(self):
        self.as_helper()
        res = self.client.post(f'/api/staff/activations/{self.inv.pk}/fulfill/', {'tier': 'gold', 'amount': '-5'},
                               format='json')
        self.assertEqual((res.status_code, set(res.data)), (400, {'tier', 'amount'}))
        self.assertFalse(Payment.objects.exists())

    @override_settings(ADMIN_REQUIRE_OTP=False)
    def test_the_admin_action_records_the_payment_too(self):
        web = Client()
        web.force_login(self.staff('pemilik', owner=True))
        url = reverse('admin:invitations_activationrequest_changelist')
        self.assertContains(web.post(url, {'action': 'fulfill_premium', '_selected_action': [self.inv.pk]}),
                            'Jumlah diterima')
        web.post(url, {'action': 'fulfill_premium', '_selected_action': [self.inv.pk], 'apply': '1',
                       'amount': '99000', 'channel': 'transfer'})
        self.assertEqual(Payment.objects.get().amount, 99000)


class CoupleTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user('rani', email='rani@example.com')
        CoupleProfile.objects.create(user=self.couple, whatsapp='081234567890')
        inv = self.make_invitation(owner=self.couple, slug='rani-dimas')
        Payment.objects.create(invitation=inv, tier='premium', amount=99000)

    def test_list_with_paid_for_the_owner(self):
        self.as_owner()
        rows = self.client.get('/api/staff/couples/').data['results']
        self.assertEqual([(r['username'], r['paid'], r['invitations'][0]['slug']) for r in rows],
                         [('rani', 99000, 'rani-dimas')])
        self.as_helper()
        self.assertNotIn('paid', self.client.get('/api/staff/couples/').data['results'][0])

    def test_allow_two_and_a_reset_link_that_works_once(self):
        self.as_owner()
        self.client.post(f'/api/staff/couples/{self.couple.pk}/allow-two/')
        self.assertEqual(CoupleProfile.objects.get(user=self.couple).max_invitations, 2)
        res = self.client.post(f'/api/staff/couples/{self.couple.pk}/reset-link/')
        self.assertIn('wa.me/6281234567890', res.data['whatsapp'])
        q = parse_qs(urlsplit(res.data['link']).query)
        body = {'uid': q['uid'][0], 'token': q['token'][0], 'password': 'An0ther-Strong-pass'}
        anon = APIClient()
        self.assertEqual(anon.post('/api/auth/password-reset-confirm/', body, format='json').status_code, 200)
        self.assertEqual(anon.post('/api/auth/password-reset-confirm/', body, format='json').status_code, 400)


class ModerationTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.inv = self.make_invitation(slug='dilapor')
        self.as_helper()

    def test_hide_a_wish(self):
        rsvp = RSVP.objects.create(invitation=self.inv, guest_name='X', attending=True, wishes='kasar')
        self.assertEqual(self.client.get('/api/staff/wishes/').data['results'][0]['wishes'], 'kasar')
        self.client.post(f'/api/staff/wishes/{rsvp.pk}/', {'wish_status': 'hidden'}, format='json')
        rsvp.refresh_from_db()
        self.assertEqual(rsvp.wish_status, 'hidden')

    def test_log_a_report_take_it_down_and_restore(self):
        res = self.client.post('/api/staff/reports/', {'url': 'https://x/dilapor/', 'reason': 'impersonation',
                                                       'reporter': 'WA 0813'}, format='json')
        self.assertEqual((res.status_code, res.data['slug']), (201, 'dilapor'))
        self.assertEqual(self.client.get('/api/staff/overview/').data['numbers']['reports_new'], 1)
        pk = res.data['id']
        res = self.client.post(f'/api/staff/reports/{pk}/decide/', {'decision': 'takedown', 'note': 'jelas palsu'},
                               format='json')
        self.assertEqual((res.data['status'], res.data['invitation_active'], res.data['decided_by']),
                         ('takedown', False, 'bantu'))
        res = self.client.post(f'/api/staff/reports/{pk}/decide/', {'decision': 'restore'}, format='json')
        self.assertEqual((res.data['status'], res.data['invitation_active']), ('resolved', True))


class ThemesGrowthRevenueTests(StaffBase):
    def test_themes(self):
        a, b = [t for t in themes.entries() if themes.is_selectable(t)][:2]
        self.make_invitation(slug='satu', theme=a, tier='premium')
        self.make_invitation(slug='dua', theme=a, active=False)
        moved = self.make_invitation(slug='tiga', theme=b)
        activity.record('theme_changed', moved, old=a, new=b)
        activity.record('invitation_created', moved, theme=a)
        self.as_helper()
        rows = self.client.get('/api/staff/themes/').data['results']
        by_id = {r['id']: r for r in rows}
        self.assertEqual([by_id[a][k] for k in ('total', 'live', 'paid', 'away', 'created')], [2, 1, 1, 1, 1])
        self.assertEqual((by_id[b]['total'], by_id[b]['to']), (1, 1))
        self.assertEqual(rows[0]['id'], a)

    def test_growth_and_revenue(self):
        for step, n in (('visit', 10), ('register', 4), ('onboarded', 2)):
            for _ in range(n):
                funnel.record(step, {'utm_source': 'ig'})
        coupon = Coupon.objects.create(code='MUA10', discount_percent=10)
        inv = self.make_invitation()
        Payment.objects.create(invitation=inv, tier='premium', amount=89000, channel='qris', coupon=coupon)
        Payment.objects.create(invitation=inv, tier='bisnis', amount=179000)
        self.as_helper()
        res = self.client.get('/api/staff/growth/')
        self.assertEqual(res.data['sources'][0], {'source': 'ig', 'visit': 10, 'register': 4, 'onboarded': 2})
        self.assertEqual(res.data['coupons'][0]['used'], 1)
        self.assertNotIn('revenue', res.data['coupons'][0])

        self.as_owner()
        res = self.client.get('/api/staff/revenue/')
        self.assertEqual((res.data['total'], len(res.data['months']), res.data['months'][-1]['total']),
                         (268000, 12, 268000))
        self.assertEqual([r['label'] for r in res.data['by_coupon']], ['(tanpa kupon)', 'MUA10'])


class ActivatedAtBackfillTests(MigrationTestCase):
    migrate_from = '0053_backoffice'
    migrate_to = '0054_backoffice_staff_group'

    def setUpBeforeMigration(self, apps):
        self.make_old_invitation(apps, slug='sudah-aktif', is_active=True)
        self.make_old_invitation(apps, slug='masih-draf', is_active=False)

    def test_live_invitations_get_an_activation_time(self):
        Invitation = self.apps.get_model('invitations', 'Invitation')
        self.assertIsNotNone(Invitation.objects.get(slug='sudah-aktif').activated_at)
        self.assertIsNone(Invitation.objects.get(slug='masih-draf').activated_at)


class EventPresetTests(StaffBase):
    """Backoffice → Jenis acara: the names the editor offers after the built-in types."""

    def test_public_list_shows_the_active_ones_in_order(self):
        from apps.invitations.models import EventPreset
        self.assertEqual(self.client.get('/api/event-presets/').data[0], 'Pengajian')   # seeded by 0065
        EventPreset.objects.filter(name='Siraman').update(is_active=False)
        self.assertNotIn('Siraman', self.client.get('/api/event-presets/').data)

    def test_owner_adds_renames_hides_and_deletes(self):
        from apps.invitations.models import EventPreset
        self.as_owner()
        res = self.client.post('/api/staff/event-presets/', {'name': '  Mappacci '}, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['name'], 'Mappacci')
        self.assertEqual(self.client.post('/api/staff/event-presets/', {'name': 'mappacci'}, format='json').status_code, 400)
        pk = res.data['id']
        self.assertEqual(self.client.patch(f'/api/staff/event-presets/{pk}/', {'name': 'Mappaci', 'is_active': False},
                                           format='json').data['is_active'], False)
        self.assertNotIn('Mappaci', self.client.get('/api/event-presets/').data)
        self.assertEqual(self.client.delete(f'/api/staff/event-presets/{pk}/').status_code, 204)
        self.assertFalse(EventPreset.objects.filter(pk=pk).exists())
        self.assertTrue(LogEntry.objects.filter(change_message__startswith='Jenis acara').exists())

    def test_helpers_read_but_cannot_change(self):
        from apps.invitations.models import EventPreset
        self.as_helper()
        res = self.client.get('/api/staff/event-presets/')
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data['can_change'])
        self.assertEqual(self.client.post('/api/staff/event-presets/', {'name': 'X'}, format='json').status_code, 403)
        pk = EventPreset.objects.first().pk
        self.assertEqual(self.client.patch(f'/api/staff/event-presets/{pk}/', {'name': 'X'}, format='json').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/staff/event-presets/{pk}/').status_code, 403)


class MusicPresetStaffTests(StaffBase):
    """Backoffice → Musik: songs couples pick in the editor."""

    def test_owner_uploads_renames_and_deletes_an_unused_song(self):
        from apps.invitations.models import MusicPreset
        from .base import mp3_upload
        self.as_owner()
        res = self.client.post('/api/staff/music/', {'title': 'Akad Instrumental', 'audio': mp3_upload()}, format='multipart')
        self.assertEqual(res.status_code, 201, res.data)
        pk = res.data['id']
        self.assertEqual(self.client.get('/api/music-presets/').data[0]['title'], 'Akad Instrumental')   # the editor sees it
        self.assertEqual(self.client.patch(f'/api/staff/music/{pk}/', {'title': 'Akad (piano)'}, format='json').data['title'], 'Akad (piano)')
        self.assertEqual(self.client.delete(f'/api/staff/music/{pk}/').status_code, 204)
        self.assertFalse(MusicPreset.objects.filter(pk=pk).exists())

    def test_a_song_in_use_is_not_deleted(self):
        from apps.invitations.models import MusicPreset
        from .base import mp3_upload
        self.as_owner()
        pk = self.client.post('/api/staff/music/', {'title': 'Lagu', 'audio': mp3_upload()}, format='multipart').data['id']
        inv = self.make_invitation()
        inv.music_preset_id = pk
        inv.save()
        self.assertEqual(self.client.get('/api/staff/music/').data['results'][0]['used_by'], 1)
        self.assertEqual(self.client.delete(f'/api/staff/music/{pk}/').status_code, 409)
        self.assertTrue(MusicPreset.objects.filter(pk=pk).exists())

    def test_not_audio_is_refused_and_helpers_cannot_upload(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        self.as_owner()
        bad = SimpleUploadedFile('x.mp3', b'<html>', content_type='audio/mpeg')
        self.assertEqual(self.client.post('/api/staff/music/', {'title': 'X', 'audio': bad}, format='multipart').status_code, 400)
        self.as_helper()
        from .base import mp3_upload
        self.assertEqual(self.client.post('/api/staff/music/', {'title': 'X', 'audio': mp3_upload()}, format='multipart').status_code, 403)
        self.assertEqual(self.client.get('/api/staff/music/').data['can_change'], False)


class PaymentBadgeTests(StaffBase):
    """Backoffice → Pembayaran → Logo bank: official logos shown on gift cards."""

    def test_owner_uploads_a_logo_and_matching_gift_cards_show_it(self):
        from apps.invitations.models import BankAccount
        from .base import png_upload
        self.as_owner()
        res = self.client.post('/api/staff/payment-badges/', {'name': 'Mandiri', 'keywords': 'livin, bank mandiri ', 'logo': png_upload()},
                               format='multipart')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['keywords'], 'livin, bank mandiri')
        inv = self.make_invitation(active=True)
        BankAccount.objects.create(invitation=inv, bank_name='Bank Mandiri', account_number='1', account_name='A')
        BankAccount.objects.create(invitation=inv, bank_name='BCA', account_number='2', account_name='B')
        accounts = self.client.get(f'/api/invitations/{inv.slug}/').data['bank_accounts']
        logos = {a['bank_name']: a['logo'] for a in accounts}
        self.assertIn('/payment-badges/', logos['Bank Mandiri'])
        self.assertIsNone(logos['BCA'])   # no upload: the card draws its own badge
        pk = res.data['id']
        self.assertEqual(self.client.delete(f'/api/staff/payment-badges/{pk}/').status_code, 204)
        accounts = self.client.get(f'/api/invitations/{inv.slug}/').data['bank_accounts']
        self.assertIsNone(next(a for a in accounts if a['bank_name'] == 'Bank Mandiri')['logo'])   # the cache was bumped

    def test_matching_is_whole_words(self):
        from apps.invitations.models import PaymentBadge
        bri = PaymentBadge(name='BRI', keywords='bank rakyat')
        self.assertTrue(bri.matches('Bank BRI'))
        self.assertTrue(bri.matches('bank rakyat indonesia'))
        self.assertFalse(bri.matches('Fabrizio'))

    def test_helpers_cannot_upload(self):
        from .base import png_upload
        self.as_helper()
        res = self.client.post('/api/staff/payment-badges/', {'name': 'BCA', 'logo': png_upload()}, format='multipart')
        self.assertEqual(res.status_code, 403)


class TestimonialShowcaseTests(StaffBase):
    """Backoffice → Testimoni: real couples on the landing page, with consent."""

    def test_owner_picks_a_couple_and_the_landing_page_shows_them(self):
        from .base import png_upload
        inv = self.make_invitation(active=True)
        self.as_owner()
        res = self.client.post('/api/staff/testimonials/', {
            'names': 'Rani & Dimas', 'quote': 'Tamu kami bilang undangannya cantik.', 'city': 'Makassar',
            'invitation': inv.pk, 'photo': png_upload(), 'consented_at': '2026-12-03',
            'consent_note': 'lewat WhatsApp', 'show_invitation': 'true', 'is_published': 'true',
        }, format='multipart')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['invitation']['slug'], inv.slug)
        row = self.client.get('/api/site/marketing/').json()['testimonials'][0]
        self.assertEqual(row['names'], 'Rani & Dimas')
        self.assertEqual(row['invitation_url'], f'/{inv.slug}')
        self.assertEqual(row['theme'], inv.theme)              # none set: the invitation's own
        self.assertEqual(row['wedding_month'], inv.wedding_date.strftime('%Y-%m'))
        self.assertIn('/testimonials/', row['photo']['fallback'])
        # the activity feed names the row, never the couple
        self.assertFalse(ActivityEvent.objects.filter(meta__action__contains='Rani').exists())

        # once guests can no longer open it, the link goes, the quote stays
        inv.is_active = False
        inv.save()
        row = self.client.get('/api/site/marketing/').json()['testimonials'][0]
        self.assertIsNone(row['invitation_url'])

    def test_a_real_couple_needs_consent_to_be_published(self):
        self.as_owner()
        res = self.client.post('/api/staff/testimonials/', {'names': 'A & B', 'quote': 'Bagus', 'is_published': True},
                               format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('consented_at', res.data)
        res = self.client.post('/api/staff/testimonials/', {'names': 'A & B', 'quote': 'Bagus', 'show_invitation': True},
                               format='json')
        self.assertIn('show_invitation', res.data)   # nothing to link to

    def test_link_only_when_allowed(self):
        inv = self.make_invitation(active=True)
        Testimonial.objects.create(names='A & B', quote='Bagus', invitation=inv, is_published=True, is_sample=True)
        row = APIClient().get('/api/site/marketing/').json()['testimonials'][0]
        self.assertIsNone(row['invitation_url'])

    def test_helpers_read_but_cannot_change(self):
        t = Testimonial.objects.create(names='A & B', quote='Bagus')
        self.as_helper()
        res = self.client.get('/api/staff/testimonials/')
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data['can_change'])
        self.assertEqual(self.client.post('/api/staff/testimonials/', {'names': 'X', 'quote': 'Y'}, format='json').status_code, 403)
        self.assertEqual(self.client.patch(f'/api/staff/testimonials/{t.pk}/', {'quote': 'Z'}, format='json').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/staff/testimonials/{t.pk}/').status_code, 403)

    def test_owner_edits_removes_photo_and_deletes(self):
        from .base import png_upload
        t = Testimonial.objects.create(names='A & B', quote='Bagus')
        self.as_owner()
        res = self.client.patch(f'/api/staff/testimonials/{t.pk}/', {'photo': png_upload()}, format='multipart')
        self.assertTrue(res.data['photo'])
        res = self.client.patch(f'/api/staff/testimonials/{t.pk}/', {'remove_photo': True, 'city': ' Bone '}, format='json')
        self.assertIsNone(res.data['photo'])
        self.assertEqual(res.data['city'], 'Bone')
        self.assertEqual(self.client.delete(f'/api/staff/testimonials/{t.pk}/').status_code, 204)
        self.assertFalse(Testimonial.objects.exists())


class GrantAddonsAnyInvitationTests(StaffBase):
    """"Beri tambahan" on an invitation's page: no request from the couple needed."""

    def test_buku_tamu_given_free_to_a_live_invitation(self):
        from apps.invitations.models import Payment
        inv = self.make_invitation(active=True)
        self.as_helper()   # Staf record payments too
        detail = self.client.get(f'/api/staff/invitations/{inv.pk}/').data
        self.assertTrue(detail['can_record_payment'])
        self.assertIn('buku-tamu', [a['slug'] for a in detail['addon_catalogue']])
        res = self.client.post(f'/api/staff/activations/{inv.pk}/addons/',
                               {'addons': ['buku-tamu'], 'amount': 0, 'channel': 'other'}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        inv.refresh_from_db()
        self.assertIn('buku-tamu', inv.addons)
        self.assertEqual(Payment.objects.get(invitation=inv).amount, 0)


class SeedPaymentBadgesTests(TestCase):
    def test_adds_the_official_logos_once_and_keeps_uploads(self):
        from io import StringIO

        from django.core.management import call_command

        from apps.invitations.management.commands.seed_payment_badges import BADGES
        from apps.invitations.models import PaymentBadge
        PaymentBadge.objects.create(name='OVO', keywords='mine', logo='payment-badges/own.png', order=99)
        call_command('seed_payment_badges', stdout=StringIO())
        self.assertEqual(PaymentBadge.objects.count(), len(BADGES))
        self.assertEqual(PaymentBadge.objects.get(name='OVO').keywords, 'mine')   # the owner's upload wins
        call_command('seed_payment_badges', stdout=StringIO())
        self.assertEqual(PaymentBadge.objects.count(), len(BADGES))
        # The more specific badge is listed first, so it wins the match.
        first = next(b for b in PaymentBadge.objects.all() if b.matches('BCA Syariah'))
        self.assertEqual(first.name, 'BCA Syariah')
