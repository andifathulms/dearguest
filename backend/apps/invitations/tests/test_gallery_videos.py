"""Video links in the gallery: up to six http(s) URLs, owner-editable, public."""
from apps.invitations.models import Invitation

from .base import APITestBase

YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'


class GalleryVideoTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner, theme='sage')
        self.login(self.owner)
        self.url = f'/api/my/invitations/{self.inv.slug}/'

    def test_empty_by_default_and_public(self):
        res = self.client.get(f'/api/invitations/{self.inv.slug}/')
        self.assertEqual(res.data['gallery_videos'], [])

    def test_owner_saves_links(self):
        links = [YT, 'https://youtu.be/abcDEF12345', 'https://www.instagram.com/reel/xyz/']
        res = self.client.patch(self.url, {'gallery_videos': links}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(Invitation.objects.get(pk=self.inv.pk).gallery_videos, links)
        self.assertEqual(self.client.get(f'/api/invitations/{self.inv.slug}/').data['gallery_videos'], links)

    def test_rejects_bad_links_and_too_many(self):
        for bad in (['javascript:alert(1)'], ['not a url'], [YT] * 7, 'https://x.com', [123]):
            with self.subTest(bad=bad):
                res = self.client.patch(self.url, {'gallery_videos': bad}, format='json')
                self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(Invitation.objects.get(pk=self.inv.pk).gallery_videos, [])

    def test_place_before_by_default_and_only_known_values(self):
        res = self.client.get(f'/api/invitations/{self.inv.slug}/')
        self.assertEqual(res.data['gallery_videos_place'], 'before')
        res = self.client.patch(self.url, {'gallery_videos_place': 'after'}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.client.get(f'/api/invitations/{self.inv.slug}/').data['gallery_videos_place'], 'after')
        res = self.client.patch(self.url, {'gallery_videos_place': 'middle'}, format='json')
        self.assertEqual(res.status_code, 400, res.data)
