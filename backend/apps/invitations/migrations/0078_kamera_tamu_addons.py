"""Kamera Tamu add-ons, two roll sizes. Off sale (is_active=False) until R2 is
set up: the owner switches them on in backoffice → Pembayaran → Tambahan
("Jual lagi"). Prices are first guesses, editable there."""
from django.db import migrations

ADDONS = [
    ('kamera-tamu-10', 'Kamera Tamu (10 foto)', 49000, 20,
     'Tamu memotret dengan HP mereka, 10 foto per HP. Fotonya "dicuci" semalam dan jadi besok pagi, hanya untuk kalian.'),
    ('kamera-tamu-24', 'Kamera Tamu (24 foto)', 89000, 21,
     'Seperti kamera sekali pakai: 24 foto per HP tamu. Fotonya jadi besok pagi, hanya untuk kalian.'),
]


def forwards(apps, schema_editor):
    AddOn = apps.get_model('invitations', 'AddOn')
    for slug, name, price, order, description in ADDONS:
        AddOn.objects.get_or_create(slug=slug, defaults=dict(
            name=name, price=price, description=description, order=order, is_active=False))


def backwards(apps, schema_editor):
    apps.get_model('invitations', 'AddOn').objects.filter(slug__in=[a[0] for a in ADDONS]).delete()


class Migration(migrations.Migration):
    dependencies = [('invitations', '0077_kamera_shot')]
    operations = [migrations.RunPython(forwards, backwards)]
