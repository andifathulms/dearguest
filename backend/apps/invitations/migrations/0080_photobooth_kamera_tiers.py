"""Photobooth becomes an add-on (Rp15.000); Kamera Tamu's tiers become 5 and 10
photos per phone (kamera-tamu-24 goes off sale, still honoured if bought).

Photobooth was included in every invitation until now, so the invitations
already live keep it: each active, non-demo invitation is granted the add-on
(a couple may have printed its QR card already)."""
from django.db import migrations

PHOTOBOOTH = dict(name='Photobooth', price=15000, order=19, is_active=True,
                  description='Bingkai undangan kalian untuk foto tamu: 1 foto, strip 3 foto atau grid 4 foto, langsung ke story.')
KAMERA_5 = dict(name='Kamera Tamu (5 foto)', price=49000, order=20, is_active=True,
                description='Tamu memotret dengan HP mereka, 5 foto per HP, lengkap dengan nama dan ucapan. Hanya untuk kalian.')
KAMERA_10 = dict(name='Kamera Tamu (10 foto)', price=89000, order=21, is_active=True,
                 description='Seperti kamera sekali pakai: 10 foto per HP tamu, lengkap dengan nama dan ucapan. Hanya untuk kalian.')


def _is_demo(slug):
    from apps.invitations import themes   # the theme registry (shared/themes.json), not a model
    return slug.startswith('demo-') or themes.is_demo_slug(slug)


def forwards(apps, schema_editor):
    AddOn = apps.get_model('invitations', 'AddOn')
    Invitation = apps.get_model('invitations', 'Invitation')
    AddOn.objects.update_or_create(slug='photobooth', defaults=PHOTOBOOTH)
    AddOn.objects.update_or_create(slug='kamera-tamu-5', defaults=KAMERA_5)
    AddOn.objects.update_or_create(slug='kamera-tamu-10', defaults=KAMERA_10)
    AddOn.objects.filter(slug='kamera-tamu-24').update(is_active=False, order=22)
    for inv in Invitation.objects.filter(is_active=True):
        if _is_demo(inv.slug) or 'photobooth' in (inv.addons or []):
            continue
        inv.addons = [*(inv.addons or []), 'photobooth']
        inv.save(update_fields=['addons'])


def backwards(apps, schema_editor):
    AddOn = apps.get_model('invitations', 'AddOn')
    Invitation = apps.get_model('invitations', 'Invitation')
    AddOn.objects.filter(slug__in=['photobooth', 'kamera-tamu-5']).delete()
    AddOn.objects.filter(slug='kamera-tamu-24').update(is_active=True, order=21)
    AddOn.objects.filter(slug='kamera-tamu-10').update(price=49000, order=20)
    for inv in Invitation.objects.all():
        if 'photobooth' in (inv.addons or []):
            inv.addons = [a for a in inv.addons if a != 'photobooth']
            inv.save(update_fields=['addons'])


class Migration(migrations.Migration):
    dependencies = [('invitations', '0079_kamera_guest_reveal')]
    operations = [migrations.RunPython(forwards, backwards)]
