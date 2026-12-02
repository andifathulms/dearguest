"""Load the official bank and e-wallet logos (seed_assets/payment-badges/) as
PaymentBadge rows, for backoffice -> Pembayaran -> Logo bank.

A badge whose name already exists is left alone, so the owner's own uploads and
edits always win. Run once per environment: `manage.py seed_payment_badges`."""
from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand

from apps.invitations.models import PaymentBadge

ASSETS = Path(__file__).resolve().parents[2] / 'seed_assets' / 'payment-badges'

# file stem -> (name, keywords). More specific names first: "BCA Syariah" before "BCA".
BADGES = [
    ('bca-syariah', 'BCA Syariah', ''),
    ('blu', 'BCA Digital', 'blu, blu by bca'),
    ('bca', 'BCA', 'bank central asia, klikbca'),
    ('mandiri', 'Mandiri', 'bank mandiri, livin'),
    ('bri', 'BRI', 'bank rakyat indonesia, brimo'),
    ('bni', 'BNI', 'bank negara indonesia'),
    ('bsi', 'BSI', 'bank syariah indonesia, syariah indonesia'),
    ('cimb', 'CIMB Niaga', 'cimb, octo'),
    ('permata', 'Permata', 'permatabank, bank permata'),
    ('danamon', 'Danamon', 'bank danamon'),
    ('btn', 'BTN', 'bank tabungan negara'),
    ('jago', 'Jago', 'bank jago'),
    ('seabank', 'SeaBank', 'sea bank'),
    ('jenius', 'Jenius', 'btpn, smbc indonesia'),
    ('ocbc', 'OCBC', 'ocbc nisp, nisp'),
    ('dki', 'Bank DKI', 'dki'),
    ('bjb', 'bank bjb', 'bjb'),
    ('jatim', 'Bank Jatim', 'jatim'),
    ('gopay', 'GoPay', 'go-pay'),
    ('ovo', 'OVO', ''),
    ('dana', 'DANA', ''),
    ('shopeepay', 'ShopeePay', 'shopee pay, shopee'),
    ('linkaja', 'LinkAja', 'link aja'),
    ('qris', 'QRIS', ''),
]


class Command(BaseCommand):
    help = 'Add the official bank and e-wallet logos that are not in Logo bank yet.'

    def handle(self, *args, **options):
        added = 0
        for order, (stem, name, keywords) in enumerate(BADGES):
            if PaymentBadge.objects.filter(name__iexact=name).exists():
                continue
            badge = PaymentBadge(name=name, keywords=keywords, order=order)
            with open(ASSETS / f'{stem}.png', 'rb') as f:
                badge.logo.save(f'{stem}.png', File(f), save=True)
            added += 1
        self.stdout.write(f'{added} logos added, {len(BADGES) - added} already there.')
