"""An optional photo per story moment: uploaded after the text, shown on the invitation, removable."""
from apps.invitations.models import Story

from .base import APITestBase, png_upload


class StoryPhotoTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.owner = self.make_user()
        self.inv = self.make_invitation(owner=self.owner)
        self.login(self.owner)
        self.url = f'/api/my/invitations/{self.inv.slug}/stories/'

    def test_text_first_then_photo_then_removed(self):
        res = self.client.post(self.url, {'title': 'Pertama bertemu', 'description': 'Di kampus.', 'date': None, 'order': 0}, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        story_url = f"{self.url}{res.data['id']}/"
        self.assertIsNone(res.data['photo'])

        res = self.client.patch(story_url, {'photo': png_upload('kampus.png')}, format='multipart')
        self.assertEqual(res.status_code, 200, res.data)
        story = Story.objects.get(pk=res.data['id'])
        self.assertTrue(story.photo.name.startswith('stories/'))

        public = self.client.get(f'/api/invitations/{self.inv.slug}/').data['stories'][0]
        self.assertTrue(public['photo'].endswith('.png') or '/stories/' in public['photo'])
        self.assertIn('photo_meta', public)

        # Saving the text again (JSON, no photo key) keeps the photo.
        self.client.patch(story_url, {'title': 'Pertama kali bertemu'}, format='json')
        story.refresh_from_db()
        self.assertTrue(story.photo)

        res = self.client.patch(story_url, {'photo': None}, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        story.refresh_from_db()
        self.assertFalse(story.photo)
        self.assertIsNone(self.client.get(f'/api/invitations/{self.inv.slug}/').data['stories'][0]['photo'])

    def test_rejects_a_non_image(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        res = self.client.post(self.url, {'title': 'Lamaran', 'description': '-', 'order': 0}, format='json')
        bad = SimpleUploadedFile('x.png', b'not an image', content_type='image/png')
        res = self.client.patch(f"{self.url}{res.data['id']}/", {'photo': bad}, format='multipart')
        self.assertEqual(res.status_code, 400)
