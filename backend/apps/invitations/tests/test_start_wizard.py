"""The start wizard (Coba Gratis): names, theme, gaya teks and date are chosen
before the account exists, then one sign-up and one create.

- the address check answers before sign-up;
- sign-up needs no username (one is generated; login takes the WhatsApp number);
- the invitation is created with the couple's names."""
from datetime import date, timedelta

from django.contrib.auth.models import User
from rest_framework.test import APIClient

from apps.invitations.models import CoupleProfile, Invitation

from .base import APITestBase


class SlugCheckBeforeSignUpTests(APITestBase):
    def test_anonymous_check(self):
        self.make_invitation(slug='andini-bagus')
        free = self.client.get('/api/my/slug-check/', {'slug': 'kartika-dimas'})
        taken = self.client.get('/api/my/slug-check/', {'slug': 'andini-bagus'})
        reserved = self.client.get('/api/my/slug-check/', {'slug': 'dashboard'})
        bad = self.client.get('/api/my/slug-check/', {'slug': 'Kartika Dimas'})
        self.assertEqual(free.status_code, 200)
        self.assertEqual(free.data, {'slug': 'kartika-dimas', 'valid': True, 'available': True})
        self.assertFalse(taken.data['available'])
        self.assertFalse(reserved.data['available'])
        self.assertFalse(bad.data['valid'])


class SignUpWithoutUsernameTests(APITestBase):
    def register(self, **extra):
        data = {'whatsapp': '081234567890', 'password': 'Melati-Putih-2026', **extra}
        return APIClient().post('/api/auth/register/', data, format='json')

    def test_username_generated_from_whatsapp(self):
        res = self.register()
        self.assertEqual(res.status_code, 201, res.data)
        user = User.objects.get(username=res.data['username'])
        self.assertEqual(user.username, 'pasangan7890')
        self.assertEqual(CoupleProfile.objects.get(user=user).whatsapp, '081234567890')

    def test_username_generated_from_email_and_kept_unique(self):
        User.objects.create_user(username='dinda.raka', password='x-Strong-pass-91')
        res = self.register(email='dinda.raka@example.com')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['username'], 'dinda.raka2')

    def test_login_with_whatsapp_after_wizard_sign_up(self):
        self.register()
        res = APIClient().post('/api/auth/login/', {'username': '0812-3456-7890', 'password': 'Melati-Putih-2026'}, format='json')
        self.assertEqual(res.status_code, 200, res.data)

    def test_given_username_still_checked(self):
        self.make_user('andini')
        res = self.register(username='Andini')
        self.assertEqual(res.status_code, 400)
        self.assertIn('username', res.data)


class CreateWithNamesTests(APITestBase):
    def test_names_and_order_saved_on_create(self):
        user = self.make_user()
        self.client.force_authenticate(user)
        res = self.client.post('/api/my/invitations/', {
            'slug': 'kartika-dimas', 'theme': 'sage', 'wedding_date': str(date.today() + timedelta(days=90)),
            'copy_variant': 'umum', 'bride_name': ' Kartika ', 'groom_name': 'Dimas', 'groom_first': True,
        }, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        couple = Invitation.objects.get(slug='kartika-dimas').couple
        self.assertEqual((couple.bride_name, couple.groom_name, couple.groom_first), ('Kartika', 'Dimas', True))

    def test_names_optional(self):
        user = self.make_user()
        self.client.force_authenticate(user)
        res = self.client.post('/api/my/invitations/', {
            'slug': 'tanpa-nama', 'theme': 'sage', 'wedding_date': str(date.today() + timedelta(days=90)),
        }, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(Invitation.objects.get(slug='tanpa-nama').couple.bride_name, '')

    def test_cap_message_names_the_add_on(self):
        user = self.make_user()
        self.make_invitation(owner=user, slug='pertama')
        self.client.force_authenticate(user)
        res = self.client.post('/api/my/invitations/', {
            'slug': 'kedua', 'theme': 'sage', 'wedding_date': str(date.today() + timedelta(days=90)),
        }, format='json')
        self.assertEqual(res.status_code, 403)
        self.assertIn('Undangan Kedua', res.data['detail'])
        self.assertNotIn('Bisnis', res.data['detail'])


class HomeSummaryTests(APITestBase):
    """/my reads its status timeline and counts from the list summary."""
    def test_list_carries_code_state_order_and_counts(self):
        from apps.invitations.models import RSVP, Guest
        user = self.make_user()
        inv = self.make_invitation(owner=user, slug='andini-bagus', active=False)
        inv.activation_code = 'A7K2QX'
        inv.save(update_fields=['activation_code'])
        Guest.objects.create(invitation=inv, name='Ibu Ratna')
        RSVP.objects.create(invitation=inv, guest_name='Budi', attending=True, pax=2)
        self.client.force_authenticate(user)
        row = self.client.get('/api/my/invitations/').data['invitations'][0]
        self.assertTrue(row['has_activation_code'])
        self.assertFalse(row['groom_first'])
        self.assertEqual(row['guest_stats']['total'], 1)
        self.assertEqual(row['guest_stats']['attending_pax'], 2)
        # Data & privasi: the end and the deletion dates, and what was bought.
        self.assertEqual(row['expires_at'], str(inv.expires_at))
        self.assertGreater(row['deletion_date'], row['expires_at'])
        self.assertEqual(row['addons'], [])


class PasswordResetByWhatsappTests(APITestBase):
    """Wizard accounts sign in with their number; the reset form takes it too."""
    def test_reset_finds_the_account_by_whatsapp(self):
        from django.core import mail
        from apps.invitations.models import CoupleProfile
        user = self.make_user()
        user.email = 'andini@example.com'
        user.save(update_fields=['email'])
        CoupleProfile.objects.update_or_create(user=user, defaults={'whatsapp': '081234567890'})
        res = self.client.post('/api/auth/password-reset/', {'username_or_email': '+62 812-3456-7890'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['andini@example.com'])

    def test_unknown_number_still_answers_the_same(self):
        from django.core import mail
        res = self.client.post('/api/auth/password-reset/', {'username_or_email': '089999999999'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)


class SealSeenTests(APITestBase):
    """The going-live seal plays once per invitation, whichever device sees it."""
    def test_marks_once_and_only_when_live(self):
        user = self.make_user()
        inv = self.make_invitation(owner=user, slug='andini-bagus', active=False)
        self.client.force_authenticate(user)
        url = '/api/my/invitations/andini-bagus/sealed/'
        self.assertIsNone(self.client.post(url).data['sealed_at'])   # not live: nothing to remember
        inv.is_active = True
        inv.save(update_fields=['is_active'])
        first = self.client.post(url).data['sealed_at']
        self.assertIsNotNone(first)
        self.assertEqual(self.client.post(url).data['sealed_at'], first)
        row = self.client.get('/api/my/invitations/').data['invitations'][0]
        self.assertIsNotNone(row['sealed_at'])

    def test_only_the_owner(self):
        owner, other = self.make_user(), self.make_user('other')
        self.make_invitation(owner=owner, slug='andini-bagus', active=True)
        self.client.force_authenticate(other)
        self.assertEqual(self.client.post('/api/my/invitations/andini-bagus/sealed/').status_code, 404)
