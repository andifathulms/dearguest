"""Seed one public demo invitation per theme so the landing page can link to
live examples. Idempotent — safe to run repeatedly."""
import hashlib
import os
from datetime import date, datetime
from decimal import Decimal
from zoneinfo import ZoneInfo
from django.core.files import File
from django.core.management.base import BaseCommand
from apps.invitations import themes
from apps.invitations.models import Invitation, Couple, Event, Story, BankAccount, Photo

ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'seed_assets')
GALLERY = ['gallery-1.jpg', 'gallery-2.jpg', 'gallery-3.jpg', 'gallery-4.jpg', 'gallery-5.jpg']


def _attach(field, fname, savename, folder=ASSETS):
    src = os.path.join(folder, fname)
    if os.path.exists(src):
        with open(src, 'rb') as fh:
            field.save(savename, File(fh), save=True)


# Themes outside Pesona Nusantara share a couple by mood (prompts/photos/to-do/PROMPT-SET-*).
PHOTO_SETS = {
    'sage': 'set-garden', 'lavender': 'set-garden', 'meadow': 'set-garden', 'jasmine': 'set-garden', 'lotus': 'set-garden', 'citrus': 'set-garden', 'bougainvillea': 'set-garden',
    'floral': 'set-evening', 'navy': 'set-evening', 'deco': 'set-evening',
    'fern': 'set-nature', 'tropis': 'set-nature', 'rustic': 'set-nature', 'edelweiss': 'set-nature',
    'arch': 'set-modern', 'lineart': 'set-modern', 'terrazzo': 'set-modern', 'marble': 'set-modern', 'washi': 'set-modern', 'papercut': 'set-modern', 'cyanotype': 'set-modern', 'dapple': 'set-modern', 'brush': 'set-modern', 'hydrangea': 'set-garden',
}


def _photo_dir(theme):
    """The demo photos for a theme (prompts/photos): its own couple in its wedding dress
    (seed_assets/themes/<id>/), else its mood's shared set, else the original stock set."""
    for name in (theme, PHOTO_SETS.get(theme)):
        folder = os.path.join(ASSETS, 'themes', name) if name else None
        if folder and os.path.exists(os.path.join(folder, 'hero.jpg')):
            return folder
    return ASSETS


def _tag(folder, fname):
    """A short fingerprint of a source photo, carried in the stored file's name, so a
    demo whose photos changed gets the new ones on the next run (and only then)."""
    path = os.path.join(folder, fname)
    if not os.path.exists(path):
        return ''
    with open(path, 'rb') as fh:
        return hashlib.sha1(fh.read()).hexdigest()[:8]


def _current(field, tag):
    return bool(field) and f'-{tag}' in os.path.basename(field.name)


def _put(field, folder, fname, savename):
    """Attach `fname` unless the field already holds this exact photo; replaces an older one."""
    tag = _tag(folder, fname)
    if not tag or _current(field, tag):
        return
    if field:
        field.delete(save=False)
    _attach(field, fname, f'{savename}-{tag}.jpg', folder)

def demo_themes():
    """(theme id, demo slug) for every registry entry with a demo. Packs that are
    still "coming" have nothing to render yet, so they get no demo."""
    return [
        (t['id'], t['demoSlug'])
        for t in themes.entries().values()
        if t.get('demoSlug') and not (t['kind'] == 'pack' and t['status'] == 'coming')
    ]


# Real venues, so the demo map shows the place rather than a whole city.
# Coordinates from OpenStreetMap (Nominatim), October 2026.
VENUE_PINS = {
    'kauman': dict(maps_link='-7.803820, 110.362392', lat=Decimal('-7.803820'), lng=Decimal('110.362392')),
    'ambarrukmo': dict(maps_link='-7.782146, 110.402654', lat=Decimal('-7.782146'), lng=Decimal('110.402654')),
}


class Command(BaseCommand):
    help = 'Create/update a public demo invitation for each theme.'

    def handle(self, *args, **options):
        demos = demo_themes()
        # Demos of themes that no longer exist: seeded, ownerless, unlinked.
        stale = (Invitation.objects.filter(slug__startswith='demo-', couple_user__isnull=True)
                 .exclude(slug__in=[slug for _, slug in demos]))
        removed = stale.count()
        stale.delete()
        if removed:
            self.stdout.write(f'  removed {removed} stale demo invitation(s)')
        for theme, slug in demos:
            inv, _ = Invitation.objects.update_or_create(
                slug=slug,
                defaults=dict(
                    theme=theme,
                    is_active=True,
                    wedding_date=date(2026, 12, 12),
                    opening_text='Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami.',
                    closing_text='Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
                    dress_code='Earth tone / Batik',
                    watermark=True,
                    tier='free',
                ),
            )
            couple, _ = Couple.objects.update_or_create(invitation=inv, defaults=dict(
                bride_name='Andini', bride_parents='Bapak Suryadi & Ibu Lestari',
                bride_father='Suryadi', bride_mother='Lestari', bride_child_order='pertama',
                bride_bio='Putri pertama yang penuh kasih.',
                groom_name='Bagus', groom_parents='Bapak Hartono & Ibu Wulandari',
                groom_father='Hartono', groom_mother='Wulandari', groom_child_order='kedua',
                groom_bio='Putra kedua yang penuh tanggung jawab.',
            ))
            # Sample photos: the theme's own couple when it has them. Idempotent: a
            # photo is (re)attached only when its source changed (_put).
            folder = _photo_dir(theme)
            _put(inv.hero_photo, folder, 'hero.jpg', f'{slug}-hero')
            _put(couple.bride_photo, folder, 'bride.jpg', f'{slug}-bride')
            _put(couple.groom_photo, folder, 'groom.jpg', f'{slug}-groom')
            tags = [_tag(folder, fname) for fname in GALLERY]
            have = list(inv.photos.order_by('order'))
            wanted = [t for t in tags if t]
            if len(have) != len(wanted) or any(not _current(p.image, t) for p, t in zip(have, wanted)):
                for p in have:
                    p.image.delete(save=False)
                    p.delete()
                for n, fname in enumerate(GALLERY):
                    if tags[n]:
                        photo = Photo(invitation=inv, caption='', order=n)
                        _attach(photo.image, fname, f'{slug}-g{n + 1}-{tags[n]}.jpg', folder)
            inv.events.all().delete()
            wib = ZoneInfo('Asia/Jakarta')
            Event.objects.create(invitation=inv, event_type='akad', start=datetime(2026, 12, 12, 8, 0, tzinfo=wib),
                                 end=datetime(2026, 12, 12, 10, 0, tzinfo=wib), timezone='Asia/Jakarta',
                                 venue_name='Masjid Gedhe Kauman', address='Jl. Kauman, Ngupasan, Gondomanan, Kota Yogyakarta',
                                 **VENUE_PINS['kauman'], is_primary=True, order=0)
            Event.objects.create(invitation=inv, event_type='resepsi', start=datetime(2026, 12, 12, 11, 0, tzinfo=wib),
                                 timezone='Asia/Jakarta',
                                 venue_name='Royal Ambarrukmo Yogyakarta',
                                 address='Jl. Laksda Adisucipto No. 81, Caturtunggal, Depok, Sleman',
                                 **VENUE_PINS['ambarrukmo'], order=1)
            inv.stories.all().delete()
            Story.objects.create(invitation=inv, title='Pertama Bertemu', description='Dipertemukan di sebuah acara kampus.', date=date(2021, 3, 1), order=0)
            Story.objects.create(invitation=inv, title='Lamaran', description='Bagus melamar Andini di hadapan keluarga.', date=date(2025, 11, 1), order=1)
            inv.bank_accounts.all().delete()
            BankAccount.objects.create(invitation=inv, account_type='bank', bank_name='BCA', account_number='1234567890', account_name='Andini', order=0)
            BankAccount.objects.create(invitation=inv, account_type='ewallet', bank_name='GoPay', account_number='081234567890', account_name='Bagus', order=1)
            self.stdout.write(f'  demo ready: /{slug} ({theme})')
        self.stdout.write(self.style.SUCCESS(f'All {len(demos)} demo invitations seeded.'))
