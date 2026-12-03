"""Ukuran teks: the couple's text size for the invitation (Invitation.text_scale)."""
from .base import APITestBase


class TextScaleTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner, active=True)
        self.login(self.owner)
        self.url = f'/api/my/invitations/{self.inv.slug}/'

    def test_the_couple_picks_a_size_and_guests_get_it(self):
        self.assertEqual(self.client.get(f'/api/invitations/{self.inv.slug}/').data['text_scale'], 100)
        res = self.client.patch(self.url, {'text_scale': 94}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.client.get(f'/api/invitations/{self.inv.slug}/').data['text_scale'], 94)

    def test_only_the_listed_sizes(self):
        for bad in (95, 50, 300):
            res = self.client.patch(self.url, {'text_scale': bad}, format='json')
            self.assertEqual(res.status_code, 400, bad)
            self.assertIn('text_scale', res.data)
