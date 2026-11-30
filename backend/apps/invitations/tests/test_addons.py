"""Pricing from December 2026: one paid plan plus add-ons (AddOn). Staff grant
add-ons with the payment; each unlocks something (staff_actions._apply_addons),
and the usher link needs "buku-tamu"."""
from datetime import date
from unittest import mock

from rest_framework.test import APIClient

from apps.invitations import usher
from apps.invitations.models import CoupleProfile, Invitation, Payment

from .test_backoffice import StaffBase


def as_couple(test, user):
    """StaffBase.login goes through the staff login; couples just authenticate."""
    test.client = APIClient()
    test.client.force_authenticate(user)


class FulfillWithAddonsTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user('pasangan')
        self.inv = self.make_invitation(owner=self.couple, active=False, wedding_date=date(2027, 6, 12))

    def request(self, **body):
        as_couple(self, self.couple)
        return self.client.post(f'/api/my/invitations/{self.inv.slug}/request-activation/', body, format='json')

    def test_couple_requests_plan_and_addons_and_staff_grant_them(self):
        res = self.request(plan='premium', addons=['buku-tamu', 'aktif-1-tahun', 'tidak-ada'])
        self.assertEqual(res.data['requested_addons'], ['buku-tamu', 'aktif-1-tahun'])
        self.as_helper()
        row = self.client.get('/api/staff/activations/').data['results'][0]
        self.assertEqual((row['kind'], row['requested_addons']), ('activation', ['buku-tamu', 'aktif-1-tahun']))
        self.assertEqual(list(row['prices']), ['premium'])   # Bisnis is retired
        res = self.client.post(f'/api/staff/activations/{self.inv.pk}/fulfill/', {
            'tier': 'premium', 'amount': 154000, 'channel': 'qris', 'addons': ['buku-tamu', 'aktif-1-tahun']}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        self.inv.refresh_from_db()
        self.assertEqual(self.inv.addons, ['buku-tamu', 'aktif-1-tahun'])
        self.assertEqual(self.inv.requested_addons, [])
        self.assertEqual(self.inv.expires_at, date(2028, 6, 11))   # a year after the wedding
        self.assertEqual(Payment.objects.get().addons, ['buku-tamu', 'aktif-1-tahun'])

    def test_unknown_addon_is_refused(self):
        self.as_helper()
        res = self.client.post(f'/api/staff/activations/{self.inv.pk}/fulfill/', {
            'tier': 'premium', 'amount': 79000, 'addons': ['emas']}, format='json')
        self.assertEqual((res.status_code, set(res.data)), (400, {'addons'}))
        self.assertFalse(Payment.objects.exists())

    def test_second_invitation_raises_the_account_cap(self):
        self.as_helper()
        self.client.post(f'/api/staff/activations/{self.inv.pk}/fulfill/', {
            'tier': 'premium', 'amount': 128000, 'addons': ['undangan-kedua']}, format='json')
        self.assertEqual(CoupleProfile.objects.get(user=self.couple).max_invitations, 2)

    def test_long_expiry_survives_a_date_change(self):
        self.inv.addons = ['aktif-1-tahun']
        self.inv.save()
        inv = Invitation.objects.get(pk=self.inv.pk)
        inv.wedding_date = date(2027, 8, 1)
        inv.save()
        self.assertEqual(inv.expires_at, date(2028, 7, 31))


class LiveAddonTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user('pasangan')
        self.inv = self.make_invitation(owner=self.couple, active=True, tier='premium')

    def test_live_invitation_buys_buku_tamu_later(self):
        as_couple(self, self.couple)
        url = f'/api/my/invitations/{self.inv.slug}/request-addons/'
        self.assertEqual(self.client.post(url, {'addons': []}, format='json').status_code, 400)
        self.assertEqual(self.client.post(url, {'addons': ['buku-tamu']}, format='json').data,
                         {'requested_addons': ['buku-tamu']})
        self.as_helper()
        row = self.client.get('/api/staff/activations/').data['results'][0]
        self.assertEqual((row['slug'], row['kind']), (self.inv.slug, 'addons'))
        res = self.client.post(f'/api/staff/activations/{self.inv.pk}/addons/',
                               {'addons': ['buku-tamu'], 'amount': 50000, 'channel': 'qris'}, format='json')
        self.assertEqual(res.data, {'addons': ['buku-tamu']})
        self.inv.refresh_from_db()
        self.assertEqual((self.inv.requested_addons, self.inv.activation_code), ([], ''))   # no code for add-ons
        self.assertEqual(Payment.objects.get().amount, 50000)
        self.assertEqual(self.client.get('/api/staff/activations/').data['results'], [])

    def test_draft_uses_the_publish_card_instead(self):
        self.inv.is_active = False
        self.inv.save()
        as_couple(self, self.couple)
        res = self.client.post(f'/api/my/invitations/{self.inv.slug}/request-addons/', {'addons': ['buku-tamu']}, format='json')
        self.assertEqual(res.status_code, 400)


class GuestBookGateTests(StaffBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user('pasangan')
        self.inv = self.make_invitation(owner=self.couple, tier='premium')
        as_couple(self, self.couple)
        body = self.client.patch(f'/api/my/invitations/{self.inv.slug}/usher/', {'usher_enabled': True}, format='json').data
        self.token = body['token']
        self.assertFalse(body['paid'])
        patcher = mock.patch.object(usher, 'window_open', return_value=True)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_ushers_need_the_addon_the_couple_can_rehearse(self):
        self.assertEqual(self.client.get(f'/api/usher/{self.token}/').status_code, 200)   # the couple
        self.client = APIClient()   # an usher, not logged in
        res = self.client.get(f'/api/usher/{self.token}/')
        self.assertEqual((res.status_code, res.data['code']), (403, 'addon_required'))
        Invitation.objects.filter(pk=self.inv.pk).update(addons=['buku-tamu'])
        self.assertEqual(self.client.get(f'/api/usher/{self.token}/').status_code, 200)

    def test_retired_bisnis_keeps_it(self):
        Invitation.objects.filter(pk=self.inv.pk).update(tier='bisnis')
        self.client = APIClient()
        self.assertEqual(self.client.get(f'/api/usher/{self.token}/').status_code, 200)
