"""Photobooth frames (photobooth.py): who can fetch them and what they show."""
import io

from django.contrib.auth.models import User
from django.test import override_settings
from PIL import Image

from apps.invitations import photobooth, themes

from .base import APITestBase


@override_settings(FRONTEND_URL='https://vowvella.id')
class PhotoboothFrameTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.inv = self.make_invitation(slug='live', active=True, theme='javanese', addons=['photobooth'])

    def _image(self, url):
        res = self.client.get(url)
        self.assertEqual(res.status_code, 200, url)
        return res, Image.open(io.BytesIO(b''.join(res.streaming_content)))

    def test_every_layout_is_a_png_with_clear_windows_and_solid_bands(self):
        for layout in photobooth.LAYOUTS.values():
            res, image = self._image(f"/api/invitations/live/photobooth.png?layout={layout['id']}")
            self.assertEqual(res['Content-Type'], 'image/png')
            self.assertEqual(image.size, photobooth.SIZE)
            for x0, y0, x1, y1 in layout['windows']:   # each photo shows through
                self.assertEqual(image.getpixel(((x0 + x1) // 2, (y0 + y1) // 2))[3], 0, layout['id'])
            self.assertEqual(image.getpixel((540, 20))[3], 255)     # top band
            self.assertEqual(image.getpixel((540, 1900))[3], 255)   # bottom band

    def test_unknown_layout_gets_one_photo(self):
        self.assertEqual(photobooth.frame_data(self.inv, 'nonsense')['layout'], 'single')

    def test_thumbnail_is_a_small_webp(self):
        res, image = self._image('/api/invitations/live/photobooth.png?layout=strip&thumb=1')
        self.assertEqual(res['Content-Type'], 'image/webp')
        self.assertEqual(image.size, photobooth.THUMB_SIZE)

    def test_page_info_lists_the_layouts(self):
        res = self.client.get('/api/invitations/live/photobooth/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual([l['id'] for l in res.data['layouts']], ['single', 'strip', 'grid'])
        self.assertEqual(res.data['names'], 'Andini & Bagus')
        self.assertTrue(res.data['paper'].startswith('#'))
        self.assertEqual(res.data['theme'], self.inv.theme)   # the page loads the pack's fonts and art
        self.assertIn('font_choice', res.data)

    def test_card_is_a_printable_png_pointing_at_the_photobooth(self):
        res, image = self._image('/api/invitations/live/photobooth-card.png')
        self.assertIn('attachment', res['Content-Disposition'])
        self.assertEqual(image.size, photobooth.CARD_SIZE)
        self.assertEqual(photobooth.card_data(self.inv)['card'], 'https://vowvella.id/live/photobooth?buka=foto')

    def test_photobooth_and_kamera_tamu_each_have_their_own_card(self):
        both = self.make_invitation(slug='both', active=True, theme='javanese', addons=['photobooth', 'kamera-tamu-5'])
        frames, camera = photobooth.card_data(both, 'photobooth'), photobooth.card_data(both, 'kamera')
        self.assertEqual(frames['card'], 'https://vowvella.id/both/photobooth?buka=foto')
        self.assertEqual(camera['card'], 'https://vowvella.id/both/photobooth')   # the link printed before
        self.assertNotEqual(photobooth.data_hash(frames), photobooth.data_hash(camera))
        self.assertEqual(photobooth.card_kind(both), 'kamera')   # no kind: the old single card
        a, frames_png = self._image('/api/invitations/both/photobooth-card.png?kind=photobooth')
        b, camera_png = self._image('/api/invitations/both/photobooth-card.png?kind=kamera')
        self.assertNotEqual(frames_png.tobytes(), camera_png.tobytes())
        self.assertIn('photobooth-both', a['Content-Disposition'])
        self.assertIn('kamera-both', b['Content-Disposition'])

    def test_frame_shows_brand_names_and_date_only(self):
        data = photobooth.frame_data(self.inv)
        self.assertEqual(data['brand'], 'vowvella.id')
        self.assertEqual((data['bride'], data['groom']), ('Andini', 'Bagus'))
        self.assertNotIn('guest', data)

    def test_card_qr_carries_the_couples_initials(self):
        self.assertEqual(photobooth.initials(photobooth.frame_data(self.inv)), 'A&B')
        self.assertEqual(photobooth.initials({'bride': 'Andini', 'groom': ''}), '')

    def test_drafts_and_unknown_packs_are_404(self):
        self.make_invitation(slug='draft', active=False, theme='javanese')
        self.make_invitation(slug='retired', active=True, theme='retired-pack')
        for url in ('photobooth.png', 'photobooth/', 'photobooth-card.png'):
            self.assertEqual(self.client.get(f'/api/invitations/draft/{url}').status_code, 404)
            self.assertEqual(self.client.get(f'/api/invitations/retired/{url}').status_code, 404)

    def test_photobooth_is_an_add_on_the_couple_may_try(self):
        owner = User.objects.create_user('sari', password='x-Strong-pass-91')
        self.make_invitation(slug='plain', active=True, theme='javanese', owner=owner)
        info = self.client.get('/api/invitations/plain/photobooth/').data
        self.assertEqual((info['photobooth'], info['trial']), (False, False))   # the page still answers (Kamera Tamu)
        self.assertEqual(self.client.get('/api/invitations/plain/photobooth.png?layout=single').status_code, 404)
        self.assertEqual(self.client.get('/api/invitations/plain/photobooth-card.png').status_code, 404)
        self.assertFalse(self.client.get('/api/invitations/plain/').data['photobooth'])
        self.assertTrue(self.client.get('/api/invitations/live/').data['photobooth'])
        self.login(owner)
        info = self.client.get('/api/invitations/plain/photobooth/').data
        self.assertEqual((info['photobooth'], info['trial']), (True, True))
        self.assertEqual(self.client.get('/api/invitations/plain/photobooth.png?layout=single').status_code, 200)
        self.assertEqual(self.client.get('/api/invitations/plain/photobooth-card.png').status_code, 200)

    def test_kamera_tamu_alone_gets_the_card_but_no_frames(self):
        self.make_invitation(slug='kamera', active=True, theme='javanese', addons=['kamera-tamu-5'])
        self.assertEqual(self.client.get('/api/invitations/kamera/photobooth-card.png').status_code, 200)
        self.assertEqual(self.client.get('/api/invitations/kamera/photobooth-card.png?kind=kamera').status_code, 200)
        self.assertEqual(self.client.get('/api/invitations/kamera/photobooth-card.png?kind=photobooth').status_code, 404)
        self.assertEqual(self.client.get('/api/invitations/kamera/photobooth.png?layout=single').status_code, 404)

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
