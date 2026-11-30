""""Masuk dengan Google" (the token check is mocked; apps/auth_api/google.py
does the real one), the WhatsApp step for Google accounts, and where couples
pay: the payment methods on /api/site/marketing/ and the plan on the
activation request."""
from unittest import mock

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from apps.auth_api import google
from apps.auth_api.cookies import ACCESS_COOKIE
from apps.invitations.models import ActivityEvent, CoupleProfile, PaymentMethod

from .base import APITestBase

CLAIMS = {'sub': '1098', 'email': 'dinda.raka@gmail.com', 'email_verified': True, 'iss': 'https://accounts.google.com'}


def signed_in_as(claims=CLAIMS):
    return mock.patch.object(google, 'verify', return_value=claims)


@override_settings(GOOGLE_CLIENT_ID='client-123.apps.googleusercontent.com')
class GoogleLoginTests(APITestBase):
    url = '/api/auth/google/'

    def test_get_returns_the_client_id(self):
        self.assertEqual(self.client.get(self.url).json(), {'client_id': 'client-123.apps.googleusercontent.com'})

    @override_settings(GOOGLE_CLIENT_ID='')
    def test_off_without_a_client_id(self):
        self.assertEqual(self.client.get(self.url).json(), {'client_id': None})
        self.assertEqual(self.client.post(self.url, {'credential': 'x'}, format='json').status_code, 404)

    def test_first_sign_in_creates_a_passwordless_account(self):
        with signed_in_as():
            res = self.client.post(self.url, {'credential': 'tok'}, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json(), {'username': 'dinda.raka', 'created': True})
        self.assertIn(ACCESS_COOKIE, res.cookies)
        user = User.objects.get(username='dinda.raka')
        self.assertEqual(user.email, 'dinda.raka@gmail.com')
        self.assertFalse(user.has_usable_password())
        self.assertEqual(user.profile.google_sub, '1098')

    def test_second_sign_in_logs_into_the_same_account(self):
        with signed_in_as():
            self.client.post(self.url, {'credential': 'tok'}, format='json')
            res = self.client.post(self.url, {'credential': 'tok'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()['created'])
        self.assertEqual(User.objects.filter(email='dinda.raka@gmail.com').count(), 1)

    def test_username_taken_gets_a_number(self):
        self.make_user('dinda.raka')
        with signed_in_as():
            self.client.post(self.url, {'credential': 'tok'}, format='json')
        self.assertTrue(User.objects.filter(username='dinda.raka2', profile__google_sub='1098').exists())

    def test_email_of_a_password_account_is_not_linked(self):
        # Whoever registered the address first may not own it.
        owner = self.make_user('andini', email='Dinda.Raka@gmail.com')
        with signed_in_as():
            res = self.client.post(self.url, {'credential': 'tok'}, format='json')
        self.assertEqual(res.status_code, 409)
        self.assertEqual(res.json()['code'], 'email_taken')
        self.assertNotIn(ACCESS_COOKIE, res.cookies)
        owner.refresh_from_db()
        self.assertTrue(owner.has_usable_password())

    def test_bad_token_is_refused(self):
        with mock.patch.object(google, 'verify', side_effect=google.GoogleTokenError('bad')):
            res = self.client.post(self.url, {'credential': 'forged'}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_deactivated_account_cannot_sign_in(self):
        with signed_in_as():
            self.client.post(self.url, {'credential': 'tok'}, format='json')
            User.objects.filter(username='dinda.raka').update(is_active=False)
            res = self.client.post(self.url, {'credential': 'tok'}, format='json')
        self.assertEqual(res.status_code, 403)

    def test_google_account_adds_whatsapp_once(self):
        with signed_in_as():
            self.client.post(self.url, {'credential': 'tok'}, format='json')
        me = self.client.get('/api/auth/me/').json()
        self.assertTrue(me['needs_whatsapp'])
        self.assertFalse(me['has_password'])
        self.assertEqual(self.client.patch('/api/auth/me/', {'whatsapp': '+62 812-3456-7890'}, format='json').json(),
                         {'whatsapp': '081234567890'})
        self.assertFalse(self.client.get('/api/auth/me/').json()['needs_whatsapp'])

    def test_whatsapp_must_be_valid_and_unused(self):
        other = self.make_user('lain')
        CoupleProfile.objects.update_or_create(user=other, defaults={'whatsapp': '081234567890'})
        self.login(self.make_user('baru'))
        self.assertEqual(self.client.patch('/api/auth/me/', {'whatsapp': '1234'}, format='json').status_code, 400)
        res = self.client.patch('/api/auth/me/', {'whatsapp': '081234567890'}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('sudah terdaftar', res.json()['whatsapp'][0])

    def test_google_account_reauths_with_google_only_for_its_own_sub(self):
        with signed_in_as():
            self.client.post(self.url, {'credential': 'tok'}, format='json')
            self.assertEqual(self.client.post('/api/auth/reauth/', {'credential': 'fresh'}, format='json').status_code, 204)
        with signed_in_as({**CLAIMS, 'sub': 'someone-else'}):
            self.assertEqual(self.client.post('/api/auth/reauth/', {'credential': 'fresh'}, format='json').status_code, 403)

    def test_password_account_cannot_reauth_with_a_google_token(self):
        self.login(self.make_user('andini'))
        with signed_in_as():
            res = self.client.post('/api/auth/reauth/', {'credential': 'tok'}, format='json')
        self.assertEqual(res.status_code, 403)


class PaymentMethodTests(APITestBase):
    url = '/api/site/marketing/'

    def test_active_methods_in_order_with_absolute_qris_url(self):
        PaymentMethod.objects.create(kind='bank', label='BCA', account_number='1234567890', account_name='Andi', order=2)
        PaymentMethod.objects.create(kind='qris', label='QRIS', order=1,
                                     qris_image=SimpleUploadedFile('q.png', _png(), content_type='image/png'))
        PaymentMethod.objects.create(kind='bank', label='Lama', account_number='1', is_active=False)
        rows = self.client.get(self.url).json()['payment_methods']
        self.assertEqual([r['label'] for r in rows], ['QRIS', 'BCA'])
        self.assertTrue(rows[0]['qris_image'].startswith('http://testserver/'))
        self.assertEqual(rows[1], {'kind': 'bank', 'label': 'BCA', 'account_number': '1234567890',
                                   'account_name': 'Andi', 'qris_image': None})

    def test_activation_request_records_the_plan(self):
        user = self.make_user()
        inv = self.make_invitation(owner=user, active=False)
        self.login(user)
        res = self.client.post(f'/api/my/invitations/{inv.slug}/request-activation/', {'plan': 'premium'}, format='json')
        self.assertEqual(res.status_code, 200)
        event = ActivityEvent.objects.filter(kind='activation_requested').latest('pk')
        self.assertEqual(event.meta.get('plan'), 'premium')

    def test_unknown_plan_is_ignored(self):
        user = self.make_user()
        inv = self.make_invitation(owner=user, active=False)
        self.login(user)
        self.client.post(f'/api/my/invitations/{inv.slug}/request-activation/', {'plan': 'gratis'}, format='json')
        event = ActivityEvent.objects.filter(kind='activation_requested').latest('pk')
        self.assertNotIn('plan', event.meta)


def _png():
    import io

    from PIL import Image
    buf = io.BytesIO()
    Image.new('RGB', (40, 40), 'white').save(buf, 'PNG')
    return buf.getvalue()
