"""The paywall: a couple can build and rehearse, but nothing they send makes an
invitation live, paid or unlocked. Only staff do (backoffice, admin), after a
payment, or the couple with the code staff issue after one.

Each test is one way a couple might try to get round it."""
from datetime import date, timedelta

from apps.invitations.models import Invitation

from .base import APITestBase


class ActivationWallTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner, active=False)
        self.login(self.owner)
        self.my = f'/api/my/invitations/{self.inv.slug}/'

    def fresh(self):
        return Invitation.objects.get(pk=self.inv.pk)

    def test_settings_ignore_the_paid_fields(self):
        later = (date.today() + timedelta(days=900)).isoformat()
        res = self.client.patch(self.my, {
            'is_active': True, 'tier': 'premium', 'watermark': False, 'expires_at': later,
            'addons': ['buku-tamu', 'aktif-1-tahun'], 'activation_code': 'AAAAAA', 'usher_enabled': True,
        }, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        inv = self.fresh()
        self.assertFalse(inv.is_active)
        self.assertEqual(inv.tier, 'free')
        self.assertTrue(inv.watermark)
        self.assertNotEqual(inv.expires_at.isoformat(), later)
        self.assertEqual(inv.addons, [])
        self.assertEqual(inv.activation_code, '')

    def test_no_code_no_activation(self):
        for body in ({}, {'code': ''}, {'code': 'AAAAAA'}):
            self.assertEqual(self.client.post(f'{self.my}activate/', body, format='json').status_code, 400)
        self.assertFalse(self.fresh().is_active)

    def test_the_code_is_never_shown_to_the_couple(self):
        self.inv.activation_code = 'K7MPQ2'
        self.inv.save()
        body = self.client.get(self.my).content.decode()
        self.assertNotIn('K7MPQ2', body)
        self.assertIn('"has_activation_code":true', body.replace(' ', ''))

    def test_a_switched_off_invitation_cannot_be_put_back_with_its_old_code(self):
        self.inv.activation_code = 'K7MPQ2'
        self.inv.save()
        self.assertEqual(self.client.post(f'{self.my}activate/', {'code': 'K7MPQ2'}, format='json').status_code, 200)
        inv = self.fresh()
        inv.is_active = False   # staff take it down (abuse, a refunded payment)
        inv.save(update_fields=['is_active'])
        self.assertEqual(self.fresh().activation_code, '')
        self.assertEqual(self.client.post(f'{self.my}activate/', {'code': 'K7MPQ2'}, format='json').status_code, 400)
        self.assertFalse(self.fresh().is_active)

    def test_requests_only_ask(self):
        self.client.post(f'{self.my}request-activation/', {'addons': ['buku-tamu']}, format='json')
        inv = self.fresh()
        self.assertTrue(inv.activation_requested)
        self.assertFalse(inv.is_active)
        self.assertEqual(inv.addons, [])

    def test_a_draft_is_closed_to_guests_and_to_its_owner_alike(self):
        slug = self.inv.slug
        self.assertIn(self.client.get(f'/api/invitations/{slug}/').status_code, (403, 404))
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(f'/api/invitations/{slug}/').status_code, (403, 404))
        self.assertEqual(self.client.post(f'/api/invitations/{slug}/rsvp/',
                                          {'guest_name': 'X', 'attending': True, 'pax': 1}, format='json').status_code, 404)
        self.assertEqual(self.client.get(f'/api/invitations/{slug}/wishes/').status_code, 404)

    def test_the_backoffice_is_closed_to_couples(self):
        for url in ('/api/staff/invitations/', f'/api/staff/invitations/{self.inv.pk}/action/',
                    f'/api/staff/activations/{self.inv.pk}/fulfill/', f'/api/staff/activations/{self.inv.pk}/addons/'):
            self.assertIn(self.client.post(url, {'action': 'activate', 'tier': 'premium', 'amount': 0,
                                                 'addons': ['buku-tamu']}, format='json').status_code, (401, 403))
        inv = self.fresh()
        self.assertFalse(inv.is_active)
        self.assertEqual(inv.addons, [])

    def test_another_couples_invitation_is_out_of_reach(self):
        other = self.make_invitation(slug='pasangan-lain', owner=self.make_user('lain'), active=False)
        url = f'/api/my/invitations/{other.slug}/'
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, {'theme': 'floral'}, format='json').status_code, 404)
        self.assertEqual(self.client.post(f'{url}activate/', {'code': 'X'}, format='json').status_code, 404)


class CacheReleaseTests(APITestBase):
    """A deploy never serves a payload the previous code built: keys carry the release."""

    def test_payload_keys_change_with_the_release(self):
        from django.test import override_settings
        from apps.invitations import payload_cache
        with override_settings(RELEASE='aaaaaaaaaaaa1111'):
            before = payload_cache.payload_key(1, 'vowvella.id', None)
            wishes = payload_cache.wishes_key(1, 1)
        with override_settings(RELEASE='bbbbbbbbbbbb2222'):
            self.assertNotEqual(payload_cache.payload_key(1, 'vowvella.id', None), before)
            self.assertNotEqual(payload_cache.wishes_key(1, 1), wishes)
