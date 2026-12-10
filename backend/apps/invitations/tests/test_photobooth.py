"""Photobooth frames (photobooth.py): who can fetch them and what they show."""
import io

from django.test import override_settings
from PIL import Image

from apps.invitations import photobooth, themes

from .base import APITestBase


@override_settings(FRONTEND_URL='https://vowvella.id')
class PhotoboothFrameTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.inv = self.make_invitation(slug='live', active=True, theme='javanese')

    def test_frame_is_a_png_with_a_clear_window_and_solid_bands(self):
        res = self.client.get('/api/invitations/live/photobooth.png')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res['Content-Type'], 'image/png')
        image = Image.open(io.BytesIO(b''.join(res.streaming_content)))
        self.assertEqual(image.size, photobooth.SIZE)
        x0, y0, x1, y1 = photobooth.WINDOW
        self.assertEqual(image.getpixel(((x0 + x1) // 2, (y0 + y1) // 2))[3], 0)   # the photo shows through
        self.assertEqual(image.getpixel((540, 20))[3], 255)                       # top band
        self.assertEqual(image.getpixel((540, 1900))[3], 255)                     # bottom band

    def test_frame_shows_brand_names_and_date_only(self):
        data = photobooth.frame_data(self.inv)
        self.assertEqual(data['brand'], 'vowvella.id')
        self.assertEqual((data['bride'], data['groom']), ('Andini', 'Bagus'))
        self.assertNotIn('guest', data)

    def test_drafts_and_unknown_packs_are_404(self):
        self.make_invitation(slug='draft', active=False, theme='javanese')
        self.make_invitation(slug='retired', active=True, theme='retired-pack')
        self.assertEqual(self.client.get('/api/invitations/draft/photobooth.png').status_code, 404)
        self.assertEqual(self.client.get('/api/invitations/retired/photobooth.png').status_code, 404)

    def test_hash_follows_edits(self):
        before = photobooth.frame_hash(photobooth.frame_data(self.inv))
        couple = self.inv.couple
        couple.bride_name = 'Andini Putri'
        couple.save()
        self.inv.refresh_from_db()
        self.assertNotEqual(photobooth.frame_hash(photobooth.frame_data(self.inv)), before)

    def test_every_pack_has_a_frame(self):
        packs = list(themes.entries())
        self.assertGreater(len(packs), 50)
        for pack in packs:
            self.assertTrue(photobooth.available(pack), pack)
