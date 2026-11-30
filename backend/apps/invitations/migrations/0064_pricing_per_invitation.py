"""Pricing from December 2026: one price per invitation plus add-ons.

- "Coba Gratis" (gratis): build and preview everything; pay to share.
- "Undangan" (premium): Rp79.000, everything included, no watermark.
- Bisnis is retired (hidden); invitations that bought it keep what they had.
- Four add-ons: Buku Tamu Digital, Undangan Kedua, Kami Bantu Isi, Aktif 1 Tahun.
Prices stay editable in the admin (Plan, Tambahan)."""
from django.db import migrations

PLANS = {
    'gratis': dict(
        name='Coba Gratis', price=0, compare_at_price=None, badge='', is_featured=False, order=0,
        audience='Buat dan lihat pratinjau sepuasnya, tanpa transfer dulu.', cta_label='Mulai gratis',
        features='Semua tema dan fitur bisa dicoba\nPratinjau langsung saat mengisi\nBayar hanya saat siap dibagikan'),
    'premium': dict(
        name='Undangan', price=79000, compare_at_price=None, badge='Sekali bayar', is_featured=True, order=1,
        audience='Satu undangan lengkap, semua fitur, tanpa biaya bulanan.', cta_label='Buat undangan',
        features='Semua tema berlukis\nTautan pribadi untuk setiap tamu\nKirim lewat WhatsApp dari daftar tamu\n'
                 'RSVP, ucapan & amplop digital\nGaleri foto, kisah cinta & musik\n'
                 'Tanpa watermark, aktif sampai 90 hari setelah acara'),
}

ADDONS = [
    ('buku-tamu', 'Buku Tamu Digital', 50000,
     'Penerima tamu memindai QR tamu di pintu: hitung kehadiran, nomor amplop, suvenir, dan layar sambutan.'),
    ('undangan-kedua', 'Undangan Kedua', 49000,
     'Satu undangan lagi di akun yang sama, mis. untuk ngunduh mantu atau resepsi keluarga.'),
    ('bantu-isi', 'Kami Bantu Isi', 50000,
     'Kirim data dan foto lewat WhatsApp, admin yang mengisi undangannya untuk kalian.'),
    ('aktif-1-tahun', 'Aktif 1 Tahun', 25000,
     'Undangan tetap bisa dibuka sampai 1 tahun setelah pernikahan (standar 90 hari).'),
]


def forwards(apps, schema_editor):
    Plan = apps.get_model('invitations', 'Plan')
    AddOn = apps.get_model('invitations', 'AddOn')
    for slug, fields in PLANS.items():
        Plan.objects.update_or_create(slug=slug, defaults={**fields, 'is_active': True})
    Plan.objects.filter(slug='bisnis').update(is_active=False)
    for order, (slug, name, price, description) in enumerate(ADDONS):
        AddOn.objects.update_or_create(slug=slug, defaults=dict(
            name=name, price=price, description=description, order=order, is_active=True))


def backwards(apps, schema_editor):
    Plan = apps.get_model('invitations', 'Plan')
    Plan.objects.filter(slug='bisnis').update(is_active=True)
    apps.get_model('invitations', 'AddOn').objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [('invitations', '0063_addons')]
    operations = [migrations.RunPython(forwards, backwards)]
