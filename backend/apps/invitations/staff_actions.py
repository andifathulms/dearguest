"""What staff can do to an invitation, account, wish or report, from the
backoffice (staff_views.py) or the Django admin. Each action is audited the
same way: Django's admin history (LogEntry), a structured audit log line that
ships off the server, and a 'staff_action' row in the activity feed."""
import logging
import secrets
from datetime import timedelta
from urllib.parse import quote

from django.conf import settings
from django.contrib.admin.models import CHANGE, LogEntry
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from . import activity, vouchers
from .models import EXPIRY_DAYS_LONG, AddOn, Coupon, CoupleProfile, Invitation, Payment, Plan

audit_log = logging.getLogger('vowvella.audit')
TIER_LABELS = dict(Invitation.TIER_CHOICES)


def record(user, obj, action):
    LogEntry.objects.log_actions(user.pk, [obj], CHANGE, change_message=action, single_object=True)
    invitation = obj if isinstance(obj, Invitation) else getattr(obj, 'invitation', None)
    activity.record('staff_action', invitation, user, actor='staff', action=action)
    audit_log.info('staff action', extra={'audit': {
        'action': action, 'model': obj._meta.label, 'object_id': obj.pk, 'staff_id': user.pk,
    }})


def issue_code(inv, user):
    inv.activation_code = secrets.token_hex(3).upper()   # 6 characters, e.g. A7K2QX
    inv.save(update_fields=['activation_code'])
    record(user, inv, 'Kode aktivasi diterbitkan')


def valid_addons(slugs):
    """The AddOn slugs among `slugs` that exist, in catalogue order."""
    wanted = set(slugs or [])
    return [a.slug for a in AddOn.objects.all() if a.slug in wanted]


def _apply_addons(inv, slugs):
    """Grant add-ons and what they unlock; returns the newly added slugs.
    Saving is the caller's (addons, expires_at)."""
    new = [s for s in slugs if s not in (inv.addons or [])]
    inv.addons = [*(inv.addons or []), *new]
    if 'aktif-1-tahun' in new:
        inv.expires_at = max(inv.expires_at or inv.wedding_date, inv.wedding_date + timedelta(days=EXPIRY_DAYS_LONG))
    if 'undangan-kedua' in new and inv.couple_user:
        profile, _ = CoupleProfile.objects.get_or_create(user=inv.couple_user)
        profile.max_invitations += 1
        profile.save(update_fields=['max_invitations'])
    return new


@transaction.atomic
def fulfill(inv, user, tier, amount, channel='transfer', coupon=None, note='', addons=()):
    """The couple paid: record it, set the tier, grant any add-ons and issue
    the code staff send them by WhatsApp. Bisnis (retired) also allows a second
    invitation. With a voucher, it must still be usable for this plan
    (vouchers.VoucherError otherwise) and is redeemed; without one, a code the
    couple pasted is released. Vouchers take money off the plan, not add-ons."""
    addons = valid_addons(addons)
    if coupon:
        coupon = Coupon.objects.select_for_update().get(pk=coupon.pk)   # the quota can't be overrun
        vouchers.check(coupon, tier=tier, user=inv.couple_user, invitation=inv)
    inv.tier = tier
    inv.activation_code = secrets.token_hex(3).upper()
    _apply_addons(inv, addons)
    inv.requested_addons = []
    inv.save(update_fields=['tier', 'activation_code', 'addons', 'requested_addons', 'expires_at'])
    payment = Payment.objects.create(invitation=inv, tier=tier, amount=amount, channel=channel, coupon=coupon,
                                     addons=addons, note=note, recorded_by=user)
    if coupon:
        list_price = Plan.objects.filter(slug=tier).values_list('price', flat=True).first() or 0
        vouchers.redeem(inv, coupon, payment, tier, list_price)
    else:
        vouchers.release_claim(inv)
    if tier == 'bisnis' and inv.couple_user:
        profile, _ = CoupleProfile.objects.get_or_create(user=inv.couple_user)
        if profile.max_invitations < 2:
            profile.max_invitations = 2
            profile.save(update_fields=['max_invitations'])
    extra = f' + {", ".join(addons)}' if addons else ''
    record(user, inv, f'Lunas: {TIER_LABELS[tier]}{extra}, kode diterbitkan')


@transaction.atomic
def grant_addons(inv, user, addons, amount, channel='transfer', note=''):
    """An already-paid invitation bought add-ons: record the payment and grant
    them straight away (no activation code involved)."""
    addons = valid_addons(addons)
    _apply_addons(inv, addons)
    inv.requested_addons = [s for s in (inv.requested_addons or []) if s not in addons]
    inv.save(update_fields=['addons', 'requested_addons', 'expires_at'])
    Payment.objects.create(invitation=inv, tier=inv.tier, amount=amount, channel=channel, addons=addons,
                           note=note, recorded_by=user)
    record(user, inv, f'Tambahan lunas: {", ".join(addons) or "-"}')
    return addons


def set_active(inv, user, on):
    if inv.is_active != on:
        inv.is_active = on
        inv.save(update_fields=['is_active'])
        record(user, inv, 'Diaktifkan' if on else 'Dinonaktifkan')


def extend(inv, user, days=30):
    inv.expires_at = max(inv.expires_at or inv.wedding_date, timezone.localdate()) + timedelta(days=days)
    inv.save(update_fields=['expires_at'])
    record(user, inv, f'Masa aktif diperpanjang sampai {inv.expires_at:%d-%m-%Y}')


def set_watermark(inv, user, on):
    inv.watermark = on
    inv.save(update_fields=['watermark'])
    record(user, inv, 'Watermark dipasang' if on else 'Watermark dihapus')


def set_kamera_rehearsal(inv, user, on):
    """Open Kamera Tamu to guests now, as a rehearsal until the real window opens (kamera.py)."""
    inv.kamera_rehearsal_from = timezone.now() if on else None
    inv.save(update_fields=['kamera_rehearsal_from'])
    record(user, inv, 'Gladi Kamera Tamu dibuka' if on else 'Gladi Kamera Tamu ditutup')


def allow_two(couple_user, user):
    profile, _ = CoupleProfile.objects.get_or_create(user=couple_user)
    profile.max_invitations = max(profile.max_invitations, 2)
    profile.save(update_fields=['max_invitations'])
    record(user, profile, 'Batas undangan dinaikkan ke 2')


def reset_link(couple_user, user):
    """Owner only (callers check). A reset link opens the account, so it is
    shown once, for sending to the couple's own WhatsApp. It stops working once
    used or once they log in."""
    uid = urlsafe_base64_encode(force_bytes(couple_user.pk))
    link = f'{settings.FRONTEND_URL}/reset-password?uid={uid}&token={default_token_generator.make_token(couple_user)}'
    profile, _ = CoupleProfile.objects.get_or_create(user=couple_user)
    text = f'Halo, ini tautan untuk mengatur ulang kata sandi akun Vowvella kamu: {link}'
    record(user, profile, 'Tautan reset sandi dibuat')
    return {'link': link, 'whatsapp': f'https://wa.me/{profile.whatsapp_intl}?text={quote(text)}' if profile.whatsapp else None}


def set_wish(rsvp, user, status):
    rsvp.wish_status = status
    rsvp.save(update_fields=['wish_status'])
    record(user, rsvp.invitation, f'Ucapan {"disembunyikan" if status == "hidden" else "ditampilkan"} (RSVP {rsvp.pk})')


def save_voucher(user, fields, instance=None):
    """Create or change a voucher from fields vouchers.clean() accepted."""
    coupon = instance or Coupon(created_by=user)
    for name, value in fields.items():
        setattr(coupon, name, value)
    coupon.save()
    if instance:
        record(user, coupon, f'Voucher {coupon.code} diubah: {", ".join(sorted(fields))}')
    else:
        record(user, coupon, f'Voucher {coupon.code} dibuat ({coupon.label()})')
    return coupon


def delete_voucher(user, coupon):
    """Only a voucher nobody has used; used ones are deactivated instead."""
    record(user, coupon, f'Voucher {coupon.code} dihapus')
    coupon.delete()


DECISIONS = {
    # decision: (report status, invitation active afterwards or None to leave it, audit text)
    'takedown': ('takedown', False, 'Laporan: undangan dinonaktifkan'),
    'no_action': ('no_action', None, 'Laporan: tidak ada tindakan'),
    'restore': ('resolved', True, 'Laporan selesai: undangan aktif lagi'),
}


@transaction.atomic
def decide_report(report, user, decision, note=''):
    status, active, text = DECISIONS[decision]
    report.status, report.decided_by, report.decided_at = status, user, timezone.now()
    if note:
        report.decision_note = note
    report.save(update_fields=['status', 'decided_by', 'decided_at', 'decision_note'])
    inv = report.invitation
    if inv and active is not None and inv.is_active != active:
        inv.is_active = active
        inv.save(update_fields=['is_active'])
    record(user, inv or report, text)


def save_payment_method(user, method, image=None):
    """Create or change where couples pay; a new QRIS image replaces the old."""
    created = method.pk is None
    if image is not None:
        if method.qris_image:
            method.qris_image.delete(save=False)
        method.qris_image = image
    method.full_clean()
    method.save()
    record(user, method, f'Cara bayar {"ditambah" if created else "diubah"}: {method}')


def delete_payment_method(user, method):
    record(user, method, f'Cara bayar dihapus: {method}')
    if method.qris_image:
        method.qris_image.delete(save=False)
    method.delete()


def create_addon(user, addon):
    """A new add-on. Only the slugs in AddOn's docstring unlock anything in
    code; any other one is a service staff deliver by hand, like bantu-isi."""
    addon.full_clean()
    addon.save()
    record(user, addon, f'Tambahan ditambah: {addon}')


def update_priced(user, obj, changes):
    """A Plan or AddOn: name, price and their copy. The audit line says the
    prices before and after, so a price change can be traced."""
    before = obj.price
    for field, value in changes.items():
        setattr(obj, field, value)
    obj.save(update_fields=list(changes) or None)
    price = f', harga Rp{before:,} → Rp{obj.price:,}'.replace(',', '.') if obj.price != before else ''
    kind = 'Tambahan' if isinstance(obj, AddOn) else 'Paket'
    record(user, obj, f'{kind} {obj.name} diubah: {", ".join(sorted(changes))}{price}')


def save_event_preset(user, preset, created):
    """An event name for the editor's list (EventPreset): added, renamed, hidden or reordered."""
    preset.full_clean()
    preset.save()
    record(user, preset, f'Jenis acara {"ditambah" if created else "diubah"}: {preset}')


def delete_event_preset(user, preset):
    """Events picked from it keep their name: the editor saved it as their title."""
    record(user, preset, f'Jenis acara dihapus: {preset}')
    preset.delete()


def save_music_preset(user, preset, audio=None):
    """A song couples can pick in the editor (MusicPreset): uploaded, renamed or reordered."""
    created = preset.pk is None
    if audio is not None:
        preset.audio = audio
    preset.full_clean()   # validate_audio_upload: content-checked, size-capped
    preset.save()
    record(user, preset, f'Lagu {"ditambah" if created else "diubah"}: {preset}')


def delete_music_preset(user, preset):
    """Only a song no invitation plays (the view checks): its file goes too."""
    record(user, preset, f'Lagu dihapus: {preset}')
    preset.audio.delete(save=False)
    preset.delete()


def save_payment_badge(user, badge, logo=None):
    """An official bank / e-wallet logo for gift cards (PaymentBadge); a new image replaces the old."""
    created = badge.pk is None
    if logo is not None:
        if badge.logo:
            badge.logo.delete(save=False)
        badge.logo = logo
    badge.full_clean()
    badge.save()
    record(user, badge, f'Logo bank {"ditambah" if created else "diubah"}: {badge}')


def delete_payment_badge(user, badge):
    """Cards for that bank fall back to their drawn badge."""
    record(user, badge, f'Logo bank dihapus: {badge}')
    badge.logo.delete(save=False)
    badge.delete()


def save_testimonial(user, testimonial, photo=None, remove_photo=False):
    """A couple's quote for the landing page (backoffice → Testimoni). The audit names
    the row by number only: the activity feed keeps no personal names."""
    created = testimonial.pk is None
    if (photo is not None or remove_photo) and testimonial.photo:
        testimonial.photo.delete(save=False)
        testimonial.photo = None
    if photo is not None:
        testimonial.photo = photo
    testimonial.full_clean()
    testimonial.save()
    state = 'tampil' if testimonial.is_published else 'disembunyikan'
    record(user, testimonial, f'Testimoni #{testimonial.pk} {"ditambah" if created else "diubah"} ({state})')


def delete_testimonial(user, testimonial):
    record(user, testimonial, f'Testimoni #{testimonial.pk} dihapus')
    if testimonial.photo:
        testimonial.photo.delete(save=False)
    testimonial.delete()
