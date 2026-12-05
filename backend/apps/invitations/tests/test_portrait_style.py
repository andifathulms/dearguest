"""Tampilan mempelai: photos or the theme's painted couple, per invitation."""
from apps.invitations.models import Invitation

from .base import APITestBase


class PortraitStyleTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner, theme='sage')
        self.login(self.owner)

    def test_defaults_to_auto_and_is_public(self):
        res = self.client.get(f'/api/invitations/{self.inv.slug}/')
        self.assertEqual(res.data['portrait_style'], 'auto')

    def test_owner_can_choose(self):
        for value in ('photo', 'figure', 'figure_hijab', 'auto'):
            with self.subTest(value=value):
                res = self.client.patch(f'/api/my/invitations/{self.inv.slug}/', {'portrait_style': value}, format='json')
                self.assertEqual(res.status_code, 200, res.data)
                self.assertEqual(Invitation.objects.get(pk=self.inv.pk).portrait_style, value)
                self.assertEqual(res.data['portrait_style'], value)

    def test_unknown_style_is_rejected(self):
        res = self.client.patch(f'/api/my/invitations/{self.inv.slug}/', {'portrait_style': 'cartoon'}, format='json')
        self.assertEqual(res.status_code, 400)
