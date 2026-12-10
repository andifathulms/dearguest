"""Backoffice → Pembayaran: where couples pay, the price and the add-ons.
Everyone in the backoffice reads them; only the owner changes them, and the
public marketing API shows the result straight away."""
import io

from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.invitations.models import AddOn, PaymentMethod, Plan

from .test_backoffice import StaffBase


def png():
    buf = io.BytesIO()
    Image.new('RGB', (60, 60), 'white').save(buf, 'PNG')
    return SimpleUploadedFile('qris.png', buf.getvalue(), content_type='image/png')


def public():
    return APIClient().get('/api/site/marketing/').json()


class PaymentSettingsTests(StaffBase):
    def test_helpers_read_but_cannot_change(self):
        PaymentMethod.objects.create(kind='bank', label='BCA', account_number='123')
        self.as_helper()
        data = self.client.get('/api/staff/payment-settings/').data
        self.assertFalse(data['can_change'])
        self.assertEqual([m['label'] for m in data['methods']], ['BCA'])
        self.assertEqual([p['slug'] for p in data['plans']], ['premium'])
        self.assertEqual(len(data['addons']), 8)   # the four of 0064, Kamera Tamu's three (0078, 0080) and Photobooth (0080)
        plan = Plan.objects.get(slug='premium')
        self.assertEqual(self.client.patch(f'/api/staff/plans/{plan.pk}/', {'price': 1}, format='json').status_code, 403)
        self.assertEqual(self.client.post('/api/staff/payment-methods/', {'kind': 'bank', 'label': 'X', 'account_number': '1'}).status_code, 403)
        self.assertEqual(Plan.objects.get(slug='premium').price, 79000)

    def test_owner_adds_a_qris_with_its_image(self):
        self.as_owner()
        self.assertTrue(self.client.get('/api/staff/payment-settings/').data['can_change'])
        missing = self.client.post('/api/staff/payment-methods/', {'kind': 'qris', 'label': 'QRIS'})
        self.assertEqual((missing.status_code, list(missing.data)), (400, ['qris_image']))
        res = self.client.post('/api/staff/payment-methods/', {'kind': 'qris', 'label': 'QRIS', 'account_name': 'Andi',
                                                               'qris_image': png()})
        self.assertEqual(res.status_code, 201, res.content)
        self.assertTrue(res.data['qris_image'])
        self.assertEqual([m['label'] for m in public()['payment_methods']], ['QRIS'])
        # Hide it, then delete it.
        pk = res.data['id']
        self.client.patch(f'/api/staff/payment-methods/{pk}/', {'is_active': 'false'})
        self.assertEqual(public()['payment_methods'], [])
        self.assertEqual(self.client.delete(f'/api/staff/payment-methods/{pk}/').status_code, 204)
        self.assertFalse(PaymentMethod.objects.exists())

    def test_bank_account_needs_a_number(self):
        self.as_owner()
        res = self.client.post('/api/staff/payment-methods/', {'kind': 'bank', 'label': 'BCA'})
        self.assertEqual((res.status_code, list(res.data)), (400, ['account_number']))

    def test_owner_changes_the_price_and_an_addon(self):
        self.as_owner()
        plan = Plan.objects.get(slug='premium')
        res = self.client.patch(f'/api/staff/plans/{plan.pk}/', {'price': 89000, 'compare_at_price': None, 'badge': 'Promo'},
                                format='json')
        self.assertEqual((res.status_code, res.data['price'], res.data['badge']), (200, 89000, 'Promo'))
        self.assertEqual(next(p for p in public()['plans'] if p['slug'] == 'premium')['price'], 89000)
        self.assertEqual(self.client.patch(f'/api/staff/plans/{plan.pk}/', {'price': -1}, format='json').status_code, 400)

        addon = AddOn.objects.get(slug='bantu-isi')
        self.client.patch(f'/api/staff/addons/{addon.pk}/', {'price': 75000, 'is_active': False}, format='json')
        self.assertNotIn('bantu-isi', [a['slug'] for a in public()['addons']])
        self.assertEqual(AddOn.objects.get(pk=addon.pk).price, 75000)


class AddOnCatalogueTests(StaffBase):
    def test_owner_hides_an_addon_and_adds_a_service(self):
        self.as_owner()
        second = AddOn.objects.get(slug='undangan-kedua')
        self.client.patch(f'/api/staff/addons/{second.pk}/', {'is_active': False}, format='json')
        self.assertNotIn('undangan-kedua', [a['slug'] for a in public()['addons']])
        res = self.client.post('/api/staff/addons/', {'name': 'Video Undangan', 'price': '150000',
                                                      'description': 'Video 30 detik untuk Story.'}, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual((res.data['slug'], res.data['price'], res.data['is_active']), ('video-undangan', 150000, True))
        self.assertIn('video-undangan', [a['slug'] for a in public()['addons']])
        # Same name again: a slug of its own.
        again = self.client.post('/api/staff/addons/', {'name': 'Video Undangan', 'price': 1}, format='json')
        self.assertEqual(again.data['slug'], 'video-undangan-2')
        bad = self.client.post('/api/staff/addons/', {'name': '', 'price': 'x'}, format='json')
        self.assertEqual((bad.status_code, sorted(bad.data)), (400, ['name', 'price']))

    def test_helpers_cannot_add(self):
        self.as_helper()
        self.assertEqual(self.client.post('/api/staff/addons/', {'name': 'X', 'price': 1}, format='json').status_code, 403)
        self.assertFalse(AddOn.objects.filter(slug='x').exists())
