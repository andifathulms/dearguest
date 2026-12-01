"""The owner may open and edit any couple's invitation, but only from a backoffice
session (staff login: password + TOTP); see admin_access.py."""
from django.contrib.auth.models import Group, User
from django.test import override_settings
from rest_framework.test import APIClient

from apps.invitations.models import ActivityEvent

from .base import APITestBase

PASSWORD = 'x-Strong-pass-91'


class AdminAccessTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.couple = self.make_user()
        self.inv = self.make_invitation(owner=self.couple, active=False)
        self.url = f'/api/my/invitations/{self.inv.slug}/'

    def staff_login(self, user):
        self.client = APIClient()
        with override_settings(ADMIN_REQUIRE_OTP=False):
            self.assertEqual(self.client.post('/api/staff/login/', {'username': user.username, 'password': PASSWORD},
                                              format='json').status_code, 200)

    def test_the_admin_opens_and_edits_a_couples_invitation(self):
        admin = self.login_admin()
        self.assertEqual(self.client.get(self.url).status_code, 200)
        res = self.client.put(f'{self.url}couple/', {'bride_full_name': 'Dewanti Giant Tiana'}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.client.put(f'{self.url}couple/', {'groom_full_name': 'Refka Parza Setiawan'}, format='json')
        self.inv.couple.refresh_from_db()
        self.assertEqual(self.inv.couple.bride_full_name, 'Dewanti Giant Tiana')
        # recorded, once per sitting rather than per autosave
        self.assertEqual(ActivityEvent.objects.filter(invitation=self.inv, user=admin).count(), 1)

    def test_a_helper_cannot(self):
        helper = User.objects.create_user('bantu', password=PASSWORD, is_staff=True)
        helper.groups.add(Group.objects.get(name='Staf'))
        self.staff_login(helper)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.put(f'{self.url}couple/', {'bride_name': 'X'}, format='json').status_code, 404)

    def test_the_owner_through_the_couples_login_cannot(self):
        # no staff_otp claim: the TOTP was never asked for
        self.login(User.objects.create_user('pemilik', password=PASSWORD, is_staff=True, is_superuser=True))
        self.assertEqual(self.client.get(self.url).status_code, 404)
