"""Instagram-story cards (story.py): who can fetch them, what they show, and
that they follow edits."""
import io
from datetime import datetime, timezone

from django.contrib.auth.models import User
from django.test import override_settings
from PIL import Image

from apps.invitations import story
from apps.invitations.models import Event

from .base import APITestBase


@override_settings(FRONTEND_URL='https://vowvella.id')
class StoryCardTests(APITestBase):
    def setUp(self):
        super().setUp()
        self.inv = self.make_invitation(slug='live', active=True, theme='floral')
        Event.objects.create(
            invitation=self.inv, event_type='akad', venue_name='Masjid Raya', address='Jl. Mawar 1',
            start=datetime(2026, 12, 12, 1, 0, tzinfo=timezone.utc), timezone='Asia/Jakarta', is_primary=True,
        )

    def get(self, slug='live', kind='couple'):
        return self.client.get(f'/api/invitations/{slug}/story/{kind}.jpg')

    def test_both_kinds_are_story_sized_jpegs(self):
        for kind in story.KINDS:
            res = self.get(kind=kind)
            self.assertEqual(res.status_code, 200, kind)
            self.assertEqual(res['Content-Type'], 'image/jpeg')
            data = b''.join(res.streaming_content)
            self.assertLessEqual(len(data), story.MAX_BYTES)
            self.assertEqual(Image.open(io.BytesIO(data)).size, story.SIZE)

    def test_card_shows_names_date_and_link_never_the_venue(self):
        data = story.card_data(self.inv, 'couple')
        self.assertEqual((data['bride'], data['groom']), ('Andini', 'Bagus'))
        self.assertEqual(data['date'], 'Sabtu, 12 Desember 2026')
        self.assertEqual(data['link'], 'vowvella.id/live')
        drawn = ' '.join(str(v) for v in data.values())
        self.assertNotIn('Masjid', drawn)
        self.assertNotIn('Mawar', drawn)

    def test_draft_is_hidden_from_guests_but_shown_to_its_owner(self):
        owner = User.objects.create_user('pasangan', password='x-Strong-pass-91')
        self.make_invitation(slug='draft', active=False, theme='floral', owner=owner)
        self.assertEqual(self.get('draft').status_code, 404)
        self.login(owner)
        self.assertEqual(self.get('draft').status_code, 200)

    def test_unknown_kind_and_packs_without_a_card_are_404(self):
        self.assertEqual(self.get(kind='poster').status_code, 404)
        self.make_invitation(slug='sage', active=True, theme='sage')
        self.assertFalse(story.available('sage'))
        self.assertEqual(self.get('sage').status_code, 404)

    def test_hash_follows_edits(self):
        before = story.card_hash(story.card_data(self.inv, 'couple'))
        self.assertNotEqual(story.card_hash(story.card_data(self.inv, 'guest')), before)
        couple = self.inv.couple
        couple.bride_name = 'Andini Putri'
        couple.save()
        self.inv.refresh_from_db()
        self.assertNotEqual(story.card_hash(story.card_data(self.inv, 'couple')), before)

    def test_long_names_render(self):
        couple = self.inv.couple
        couple.bride_name = 'Raden Ajeng Anindya Kusumawardani Putri'
        couple.groom_name = 'Muhammad Rizky Pratama Wijayakusuma'
        couple.save()
        self.inv.refresh_from_db()
        for pack in ('floral', 'javanese', 'papercut'):
            self.inv.theme = pack
            image = Image.open(io.BytesIO(story.render(story.card_data(self.inv, 'couple'))))
            self.assertEqual(image.size, story.SIZE)
