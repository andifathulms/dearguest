import re
import secrets
from django.core.exceptions import ValidationError
from django.db import models
from datetime import timedelta

from .copy import DEFAULT_VARIANT, validate_variant
from .themes import DEFAULT_THEME, validate_registered_theme
from .uploads import SafeFileField, SafeImageField, validate_audio_upload, validate_image_upload


# An invitation stays reachable this long after the wedding.
EXPIRY_DAYS_AFTER_WEDDING = 90
EXPIRY_DAYS_LONG = 365   # with the "aktif-1-tahun" add-on


# Guest codes go into links people read aloud, type and scan: no 0/O, 1/l/I.
GUEST_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
GUEST_CODE_LENGTH = 6   # 31^6 ~ 887 million per invitation


def generate_guest_code():
    """Short code for /<slug>/<code> links and QR codes. Unique per invitation
    (Guest.save retries on a clash); not derived from anything guessable."""
    return ''.join(secrets.choice(GUEST_CODE_ALPHABET) for _ in range(GUEST_CODE_LENGTH))


def find_guest(invitation, code):
    """The invitation's guest with this code, or None. New codes are upper
    case; links are often retyped in lower case, and codes made before
    October 2026 are lower-case hex, so try the code as given, then upper."""
    code = (code or '').strip()
    if not code or len(code) > 12:
        return None
    guests = invitation.guests
    return guests.filter(code=code).first() or guests.filter(code=code.upper()).first()


GALLERY_VIDEOS_MAX = 6


def validate_gallery_videos(value):
    """The gallery's video links (YouTube shows a thumbnail and plays in place; any
    other http(s) link opens in a new tab): a list of up to six URLs."""
    from django.core.validators import URLValidator
    if not isinstance(value, list):
        raise ValidationError('Daftar video tidak valid.')
    if len(value) > GALLERY_VIDEOS_MAX:
        raise ValidationError(f'Maksimal {GALLERY_VIDEOS_MAX} video.')
    check = URLValidator(schemes=['http', 'https'])
    for url in value:
        if not isinstance(url, str) or len(url) > 500:
            raise ValidationError('Tautan video tidak valid.')
        try:
            check(url)
        except ValidationError:
            raise ValidationError(f'Tautan video tidak valid: {url[:80]}')


class Invitation(models.Model):
    # Photo treatment a pack can offer (theme.json → photoFilters); applied to
    # every couple photo on the invitation.
    PHOTO_FILTER_CHOICES = [
        ('none', 'Asli'),
        ('soft-warm', 'Hangat lembut'),
        ('bw', 'Hitam putih'),
    ]
    # How the couple appear (prompts/figures): 'auto' shows their photos once they
    # upload some, and until then the theme's painted bride and groom; 'photo' and
    # the two figure sets are the couple's own choice. A theme without painted
    # figures shows the photos, or its attire objects, as before.
    PORTRAIT_STYLES = [
        ('auto', 'Otomatis'),
        ('photo', 'Foto'),
        ('figure', 'Ilustrasi'),
        ('figure_hijab', 'Ilustrasi berhijab'),
    ]
    # Scripture block: the variant's default verse, the couple's own, or none.
    SCRIPTURE_MODES = [
        ('default', 'Ayat bawaan'),
        ('custom', 'Ayat pilihan sendiri'),
        ('none', 'Tanpa ayat'),
    ]
    TIER_CHOICES = [
        ('free', 'Gratis'),
        ('premium', 'Undangan'),       # the one paid plan (Rp79.000 from 2026-12)
        ('bisnis', 'Bisnis (lama)'),   # retired plan, kept for invitations that bought it
    ]
    slug = models.SlugField(unique=True, max_length=100)
    tier = models.CharField(max_length=10, choices=TIER_CHOICES, default='free')  # paid tiers remove the watermark
    # Ids come from the theme registry (shared/themes.json), not field choices, so
    # adding or retiring a theme needs no migration.
    theme = models.CharField(max_length=30, default=DEFAULT_THEME, validators=[validate_registered_theme])
    is_active = models.BooleanField(default=False)
    wedding_date = models.DateField()
    expires_at = models.DateField(null=True, blank=True)
    opening_text = models.TextField(blank=True)
    closing_text = models.TextField(blank=True)
    dress_code = models.CharField(max_length=200, blank=True)
    photo_filter = models.CharField(max_length=12, choices=PHOTO_FILTER_CHOICES, default='none')
    portrait_style = models.CharField(max_length=12, choices=PORTRAIT_STYLES, default='auto')
    # Copy variant (shared/copy/copy.json: islam, kristen, katolik, umum, ...). Ids
    # are data, like themes, so a new variant needs no migration.
    copy_variant = models.CharField(max_length=20, default=DEFAULT_VARIANT, validators=[validate_variant])
    scripture_mode = models.CharField(max_length=10, choices=SCRIPTURE_MODES, default='default')
    scripture_ref = models.CharField(max_length=120, blank=True)
    scripture_text = models.TextField(blank=True)
    # Optional address for physical gifts (shown publicly).
    gift_recipient = models.CharField(max_length=200, blank=True)
    gift_address = models.TextField(blank=True)
    gift_phone = models.CharField(max_length=20, blank=True)
    # Wish moderation: hold every wish for approval, and/or hold those matching a term.
    wishes_require_approval = models.BooleanField(default=False)
    wish_blocklist = models.TextField(blank=True, help_text='Satu kata/frasa per baris.')
    # The couple's own WhatsApp messages: {"active": "formal"|"casual", "formal",
    # "casual", "group"}. A missing key means the copy variant's default
    # (blast.* in shared/copy/copy.json), so defaults can improve later.
    wa_templates = models.JSONField(default=dict, blank=True)
    hero_photo = SafeImageField(upload_to='hero/', validators=[validate_image_upload], null=True, blank=True)  # full-bleed hero background
    watermark = models.BooleanField(default=True)
    # Paid add-ons (AddOn slugs), granted by staff when they confirm payment;
    # requested_addons is what the couple asked for and still waits for them.
    addons = models.JSONField(default=list, blank=True)
    requested_addons = models.JSONField(default=list, blank=True)
    # The going-live seal plays once per invitation, on whichever device sees it first.
    sealed_at = models.DateTimeField(null=True, blank=True)
    # Kamera Tamu rehearsal (gladi): staff open the camera to guests before the real
    # window; those shots are tests (kamera.py), not counted and not in the album.
    kamera_rehearsal_from = models.DateTimeField(null=True, blank=True)
    # Kamera Tamu (kamera.py): when the couple sees their guests' photos.
    KAMERA_REVEAL_CHOICES = [('now', 'Langsung'), ('morning', 'Besok pagi')]
    kamera_reveal = models.CharField(max_length=10, choices=KAMERA_REVEAL_CHOICES, default='now')
    music_file = SafeFileField(upload_to='music/', validators=[validate_audio_upload], null=True, blank=True)
    music_preset = models.ForeignKey('MusicPreset', null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    livestream_url = models.URLField(blank=True)  # YouTube/Instagram/Zoom link for remote guests
    # video links shown in the gallery with the photos (validate_gallery_videos)
    gallery_videos = models.JSONField(default=list, blank=True, validators=[validate_gallery_videos])
    # whether those videos come before the photos or after them
    VIDEOS_PLACES = [('before', 'Di atas foto'), ('after', 'Di bawah foto')]
    gallery_videos_place = models.CharField(max_length=6, choices=VIDEOS_PLACES, default='before')
    wishlist_url = models.URLField(blank=True)  # gift registry / wishlist link
    # "Saya sudah kirim hadiah" form under the gift cards (gifts.py).
    gift_confirm = models.BooleanField(default=True)
    # How many people one RSVP may bring when the guest has no limit of their own
    # (Guest.max_pax, set per guest by the couple). 1..MAX_PAX.
    default_max_pax = models.PositiveSmallIntegerField(default=2)
    # A font pairing for the names and titles (frontend/src/fonts/pairings.js); empty =
    # the theme's own fonts. Free text checked for shape only: the frontend falls back to
    # the theme for an id it doesn't know, so pairings can change without a migration.
    font_choice = models.CharField(max_length=40, blank=True)
    # Text size on the invitation, in percent of the theme's (TEXT_SCALES): the couple
    # can make it smaller or, for older guests, larger. Applied as the page's root size.
    text_scale = models.PositiveSmallIntegerField(default=100)
    # Mode Penerima Tamu (usher.py): the ushers' link works while enabled and
    # only around the wedding days; rotating the token cuts old links off.
    usher_enabled = models.BooleanField(default=False)
    usher_token = models.CharField(max_length=40, blank=True, db_index=True)
    souvenir_stock = models.PositiveIntegerField(null=True, blank=True)  # null: souvenirs aren't counted
    # Manual activation (no payment gateway): admin issues activation_code after
    # confirming payment; the couple enters it in the editor to go live.
    activation_code = models.CharField(max_length=20, blank=True)
    activation_requested = models.BooleanField(default=False)
    activation_requested_at = models.DateTimeField(null=True, blank=True)
    activated_at = models.DateTimeField(null=True, blank=True)   # first time it went live (save())
    # Retention (retention.py): guest data is deleted RETENTION_DAYS after
    # expires_at; the couple is emailed a week before.
    purge_notice_sent_at = models.DateTimeField(null=True, blank=True)
    purged_at = models.DateTimeField(null=True, blank=True)
    couple_user = models.ForeignKey(
        'auth.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='invitations'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    # Last full save, i.e. the couple editing in the editor or staff in the admin;
    # saves with update_fields (counters, activation) leave it alone.
    updated_at = models.DateTimeField(auto_now=True, null=True)

    @classmethod
    def from_db(cls, db, field_names, values):
        inv = super().from_db(db, field_names, values)
        inv._loaded_wedding_date = inv.wedding_date  # to spot date changes in save()
        inv._loaded_is_active = inv.is_active        # to spot a switch-off in save()
        return inv

    def save(self, *args, **kwargs):
        date_changed = self.wedding_date != getattr(self, '_loaded_wedding_date', self.wedding_date)
        if not self.expires_at or date_changed:
            days = EXPIRY_DAYS_LONG if 'aktif-1-tahun' in (self.addons or []) else EXPIRY_DAYS_AFTER_WEDDING
            self.expires_at = self.wedding_date + timedelta(days=days)
        # A hand-set expiry may be extended, but never end before the wedding.
        self.expires_at = max(self.expires_at, self.wedding_date + timedelta(days=1))

        stamp_activation = self.is_active and not self.activated_at
        if stamp_activation:
            from django.utils import timezone
            self.activated_at = timezone.now()

        # Switched off (backoffice, admin action or list): the activation code is void,
        # so the couple can't put it back up by typing the old code (ActivateView).
        # Going live again takes staff: a new code, or Aktifkan.
        voids_code = getattr(self, '_loaded_is_active', False) and not self.is_active and bool(self.activation_code)
        if voids_code:
            self.activation_code = ''

        update_fields = kwargs.get('update_fields')
        if update_fields is not None and voids_code:
            kwargs['update_fields'] = update_fields = {*update_fields, 'activation_code'}
        if update_fields is not None and 'wedding_date' in update_fields:
            kwargs['update_fields'] = update_fields = {*update_fields, 'expires_at'}
        if update_fields is not None and stamp_activation:
            kwargs['update_fields'] = {*update_fields, 'activated_at'}
        super().save(*args, **kwargs)
        self._loaded_wedding_date = self.wedding_date
        self._loaded_is_active = self.is_active

    def __str__(self):
        return self.slug


class ActivationRequest(Invitation):
    """Proxy of Invitation for the admin 'pending activations' inbox."""
    class Meta:
        proxy = True
        verbose_name = 'Permintaan Aktivasi'
        verbose_name_plural = 'Permintaan Aktivasi (pending)'


class ProcessedImage(models.Model):
    """Renditions of one stored image (images.py), keyed by its storage name.
    `variants` maps a width ("480") to the WebP rendition's storage name."""
    name = models.CharField(max_length=255, primary_key=True)
    width = models.PositiveIntegerField()
    height = models.PositiveIntegerField()
    variants = models.JSONField(default=dict)
    processed_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


INSTAGRAM_RE = re.compile(r'^[A-Za-z0-9._]{1,30}$')


def validate_instagram(value):
    """Handle only, without '@' or a URL (the serializer strips both)."""
    if value and not INSTAGRAM_RE.match(value):
        raise ValidationError('Username Instagram hanya boleh huruf, angka, titik dan garis bawah.')


class CoupleProfile(models.Model):
    """Per-account settings. max_invitations is the cap; admin bumps it to 2
    for Bisnis customers after payment (free/Premium = 1).

    whatsapp is the couple's own number — activation runs over WhatsApp, so the
    admin needs a way to reach them without waiting to be messaged first."""
    user = models.OneToOneField('auth.User', on_delete=models.CASCADE, related_name='profile')
    max_invitations = models.PositiveIntegerField(default=1)
    whatsapp = models.CharField(max_length=20, blank=True)
    # Google's stable account id ("sub") for "Masuk dengan Google"; set when the
    # account was created through Google. Never the email, which can change.
    google_sub = models.CharField(max_length=64, unique=True, null=True, blank=True)

    @property
    def whatsapp_intl(self):
        """Digits in wa.me form: 08xx -> 628xx, +62 / spaces / dashes stripped."""
        num = re.sub(r'\D', '', self.whatsapp or '')
        if num.startswith('0'):
            num = '62' + num[1:]
        return num

    def __str__(self):
        return f"{self.user.username} (maks {self.max_invitations})"


class Couple(models.Model):
    invitation = models.OneToOneField(Invitation, on_delete=models.CASCADE, related_name='couple')
    bride_name = models.CharField(max_length=200)
    bride_parents = models.CharField(max_length=300, blank=True)
    bride_photo = SafeImageField(upload_to='profiles/', validators=[validate_image_upload], null=True, blank=True)
    bride_bio = models.TextField(blank=True)
    groom_name = models.CharField(max_length=200)
    groom_parents = models.CharField(max_length=300, blank=True)
    groom_photo = SafeImageField(upload_to='profiles/', validators=[validate_image_upload], null=True, blank=True)
    groom_bio = models.TextField(blank=True)

    # Structured family details. `*_parents` stays as the free-text fallback
    # for rows that couldn't be split (and for anyone who prefers one line).
    bride_child_order = models.CharField(max_length=30, blank=True, help_text='mis. pertama, kedua, bungsu')
    bride_father = models.CharField(max_length=150, blank=True)
    bride_father_deceased = models.BooleanField(default=False)
    bride_mother = models.CharField(max_length=150, blank=True)
    bride_mother_deceased = models.BooleanField(default=False)
    bride_instagram = models.CharField(max_length=30, blank=True, validators=[validate_instagram])
    groom_child_order = models.CharField(max_length=30, blank=True, help_text='mis. pertama, kedua, bungsu')
    groom_father = models.CharField(max_length=150, blank=True)
    groom_father_deceased = models.BooleanField(default=False)
    groom_mother = models.CharField(max_length=150, blank=True)
    groom_mother_deceased = models.BooleanField(default=False)
    groom_instagram = models.CharField(max_length=30, blank=True, validators=[validate_instagram])
    # The name fields above are what the cover, hero and monogram show (short, e.g.
    # "Dewanti"); the full name, when given, is printed under the profile photo.
    bride_full_name = models.CharField(max_length=200, blank=True)
    groom_full_name = models.CharField(max_length=200, blank=True)
    # The groom's name and photo come first everywhere (cover, hero, profiles), for
    # families who write it that way. Default: the bride first.
    groom_first = models.BooleanField(default=False)

    def ordered_names(self):
        """(first, second): the two names as the invitation prints them."""
        pair = (self.bride_name, self.groom_name)
        return pair[::-1] if self.groom_first else pair

    def __str__(self):
        return f"{self.bride_name} & {self.groom_name}"


class Event(models.Model):
    EVENT_TYPES = [
        ('akad', 'Akad Nikah'),
        ('pemberkatan', 'Pemberkatan Nikah'),
        ('sakramen', 'Sakramen Perkawinan'),
        ('resepsi', 'Resepsi'),
        ('adat', 'Upacara Adat'),
        ('ngunduh_mantu', 'Ngunduh Mantu'),
        ('lainnya', 'Lainnya'),
    ]
    # Indonesia's three time zones. Times are stored aware (UTC) and shown in
    # the event's own zone, labelled WIB / WITA / WIT.
    TIMEZONES = [
        ('Asia/Jakarta', 'WIB'),
        ('Asia/Makassar', 'WITA'),
        ('Asia/Jayapura', 'WIT'),
    ]
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='events')
    event_type = models.CharField(max_length=20, choices=EVENT_TYPES)
    title = models.CharField(max_length=120, blank=True, help_text='Nama sendiri, mis. "Mappacci" atau "Siraman".')
    start = models.DateTimeField()
    end = models.DateTimeField(null=True, blank=True)
    timezone = models.CharField(max_length=40, choices=TIMEZONES, default='Asia/Jakarta')
    venue_name = models.CharField(max_length=300)
    address = models.TextField()
    maps_link = models.CharField(max_length=500, blank=True)  # as pasted: a Google Maps link or "lat, lng"
    lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    dress_code = models.CharField(max_length=200, blank=True)
    # Who sees it (audience.py): everyone, or only guests invited to it
    # ("Hanya tamu yang diundang"): its `groups`, plus guests the couple picked
    # one by one (Guest.event_ids). Groups imply invited_only (the serializer
    # keeps the two in step).
    invited_only = models.BooleanField(default=False)
    groups = models.JSONField(default=list, blank=True)
    is_primary = models.BooleanField(default=False)  # the countdown's target; exactly one per invitation (API-enforced)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'start']
        constraints = [
            models.UniqueConstraint(
                fields=['invitation'], condition=models.Q(is_primary=True), name='one_primary_event_per_invitation',
            ),
        ]

    def __str__(self):
        return f"{self.invitation.slug} — {self.title or self.get_event_type_display()}"

class Story(models.Model):
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='stories')
    title = models.CharField(max_length=200)
    description = models.TextField()
    date = models.DateField(null=True, blank=True)
    # One optional photo per moment, shown with it on the invitation (resized like the gallery's).
    photo = SafeImageField(upload_to='stories/', validators=[validate_image_upload], null=True, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.invitation.slug} — {self.title}"


class Photo(models.Model):
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='photos')
    image = SafeImageField(upload_to='gallery/', validators=[validate_image_upload])
    caption = models.CharField(max_length=300, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.invitation.slug} — photo {self.order}"


class BankAccount(models.Model):
    ACCOUNT_TYPES = [
        ('bank', 'Bank'),
        ('ewallet', 'E-Wallet'),
        ('qris', 'QRIS'),
    ]
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='bank_accounts')
    account_type = models.CharField(max_length=10, choices=ACCOUNT_TYPES, default='bank')
    bank_name = models.CharField(max_length=100)  # bank name, e-wallet name (GoPay/OVO/DANA), or "QRIS"
    account_number = models.CharField(max_length=50, blank=True)  # phone for e-wallet; empty for QRIS
    account_name = models.CharField(max_length=200)
    qris_image = SafeImageField(upload_to='qris/', responsive=False, validators=[validate_image_upload], null=True, blank=True)  # scannable QRIS image
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.bank_name} — {self.account_name}"


def normalise_whatsapp(value):
    """'0812-3456 789', '+62 812…', '62812…', '812…' -> '62812…'; '' if it can't be a number."""
    digits = re.sub(r'\D', '', value or '')
    if digits.startswith('0'):
        digits = '62' + digits[1:]
    elif digits.startswith('8'):
        digits = '62' + digits
    return digits if 9 <= len(digits) <= 15 else ''


class RSVP(models.Model):
    """One answer per guest: a second submission with the same guest code (or,
    without a code, the same WhatsApp number) updates this row."""
    WISH_STATUSES = [('visible', 'Tampil'), ('pending', 'Menunggu persetujuan'), ('hidden', 'Disembunyikan')]

    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='rsvps')
    guest = models.ForeignKey('Guest', on_delete=models.SET_NULL, null=True, blank=True, related_name='rsvps')
    guest_name = models.CharField(max_length=200)
    whatsapp = models.CharField(max_length=20, blank=True)
    whatsapp_norm = models.CharField(max_length=20, blank=True, db_index=True, editable=False)
    attending = models.BooleanField()
    pax = models.PositiveIntegerField(default=1)
    # Which of the guest's events they come to; null = all they see (and every
    # answer from before per-event RSVP). Only kept when they picked a subset.
    event_ids = models.JSONField(null=True, blank=True)
    wishes = models.TextField(blank=True)
    wish_status = models.CharField(max_length=10, choices=WISH_STATUSES, default='visible')
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-submitted_at']
        constraints = [
            models.UniqueConstraint(fields=['invitation', 'guest'], condition=models.Q(guest__isnull=False),
                                    name='one_rsvp_per_guest'),
            models.UniqueConstraint(fields=['invitation', 'whatsapp_norm'],
                                    condition=models.Q(guest__isnull=True) & ~models.Q(whatsapp_norm=''),
                                    name='one_rsvp_per_whatsapp'),
        ]

    def save(self, *args, **kwargs):
        self.whatsapp_norm = normalise_whatsapp(self.whatsapp)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.guest_name} — {self.invitation.slug}"


class MusicPreset(models.Model):
    """Royalty-free background tracks (uploaded by admin) couples can pick from."""
    title = models.CharField(max_length=120)
    audio = SafeFileField(upload_to='music_presets/', validators=[validate_audio_upload])
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'title']

    def __str__(self):
        return self.title


class EventPreset(models.Model):
    """A name offered in the editor's "Jenis acara" list after the built-in types
    (Pengajian, Siraman, …). Picking one saves the event as 'lainnya' with this
    name as its title, so a new one needs no code or copy. Backoffice → Jenis acara."""
    name = models.CharField(max_length=60, unique=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class PaymentBadge(models.Model):
    """An official logo for a bank or e-wallet, uploaded by the owner (backoffice →
    Pembayaran → Logo bank). A gift card whose bank name matches shows it; without
    one, the card keeps its drawn badge (PaymentLogo.jsx)."""
    name = models.CharField(max_length=60, unique=True)
    keywords = models.CharField(max_length=200, blank=True,
                                help_text='Nama lain, dipisah koma, mis. "bank central asia, klikbca".')
    logo = SafeImageField(upload_to='payment-badges/', responsive=False, validators=[validate_image_upload])
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

    def matches(self, bank_name):
        """A whole-word match of the name or a keyword in the account's bank name."""
        words = [self.name, *self.keywords.split(',')]
        text = (bank_name or '').casefold()
        return any(re.search(rf'(?<!\w){re.escape(w.strip().casefold())}(?!\w)', text) for w in words if w.strip())


class Coupon(models.Model):
    """A voucher: a code a couple pastes (landing page, editor) for money off a
    paid plan. Created in the backoffice; the rules live in vouchers.py.

    Percent vouchers take `discount_percent` off, capped at `max_discount` if
    set; nominal ones take `discount_amount` rupiah off, never below zero.
    `quota` is how many invitations may use it (empty: unlimited), counted
    from VoucherRedemption. The table keeps its old name (Coupon) so codes
    made before vouchers keep working."""
    TYPES = [('percent', 'Persentase'), ('amount', 'Nominal')]

    code = models.CharField(max_length=30, unique=True)
    discount_type = models.CharField(max_length=8, choices=TYPES, default='percent')
    discount_percent = models.PositiveIntegerField(default=0)  # 1–100, for percent vouchers
    discount_amount = models.PositiveIntegerField(default=0, help_text='Rupiah, untuk voucher nominal.')
    max_discount = models.PositiveIntegerField(null=True, blank=True,
                                               help_text='Potongan maksimal (Rp) untuk voucher persentase.')
    plans = models.JSONField(default=list, blank=True, help_text='Slug paket yang boleh; kosong = semua paket berbayar.')
    quota = models.PositiveIntegerField(null=True, blank=True, help_text='Berapa undangan boleh memakai. Kosong = tanpa batas.')
    once_per_account = models.BooleanField(default=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    description = models.CharField(max_length=200, blank=True)
    active = models.BooleanField(default=True)
    created_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    # Superseded by ends_at (migration 0056 copied it). Unused; drop in a later
    # release (RUNBOOK §1, destructive changes ship in two deploys).
    expires_at = models.DateField(null=True, blank=True, editable=False)

    class Meta:
        verbose_name = 'Voucher'
        verbose_name_plural = 'Voucher'

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def is_valid(self):
        """Usable right now, ignoring who asks and for which plan (vouchers.check
        has the full rules)."""
        from . import vouchers
        return vouchers.state(self) == 'active'

    def label(self):
        if self.discount_type == 'amount':
            return f"Rp{self.discount_amount:,}".replace(',', '.')
        return f"{self.discount_percent}%"

    def __str__(self):
        return f"{self.code} (-{self.label()})"


class VoucherRedemption(models.Model):
    """One invitation using a voucher. `claimed` when the couple pastes the code
    (it holds a place in the quota), `redeemed` when staff confirm the payment,
    `released` when the code is removed. Kept when the invitation or account is
    deleted (link cleared), so paid uses still count."""
    STATUSES = [('claimed', 'Dipakai, belum bayar'), ('redeemed', 'Lunas'), ('released', 'Dilepas')]

    coupon = models.ForeignKey(Coupon, on_delete=models.CASCADE, related_name='redemptions')
    invitation = models.ForeignKey(Invitation, on_delete=models.SET_NULL, null=True, blank=True, related_name='voucher_uses')
    user = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    status = models.CharField(max_length=10, choices=STATUSES, default='claimed')
    tier = models.CharField(max_length=10, blank=True)                 # the plan it was redeemed for
    discount = models.PositiveIntegerField(default=0)                  # rupiah off, set when redeemed
    payment = models.OneToOneField('Payment', on_delete=models.SET_NULL, null=True, blank=True, related_name='voucher_use')
    created_at = models.DateTimeField(auto_now_add=True)
    redeemed_at = models.DateTimeField(null=True, blank=True)
    released_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Pemakaian voucher'
        verbose_name_plural = 'Pemakaian voucher'
        constraints = [
            # One live voucher per invitation.
            models.UniqueConstraint(fields=['invitation'], condition=models.Q(status='claimed'),
                                    name='one_claimed_voucher_per_invitation'),
        ]

    def __str__(self):
        return f'{self.coupon.code} · {self.get_status_display()}'


class Plan(models.Model):
    """A pricing card on the landing page, edited in the admin.

    `compare_at_price` is the struck-through "was" price: leave it empty unless
    the plan really sold at that price. `badge` (e.g. "Harga perkenalan") is
    shown instead when there is no honest "was" price to show."""
    slug = models.SlugField(max_length=30, unique=True)
    name = models.CharField(max_length=60)
    price = models.PositiveIntegerField(help_text='Rupiah, e.g. 99000. 0 = gratis.')
    compare_at_price = models.PositiveIntegerField(
        null=True, blank=True,
        help_text='Optional "was" price, shown struck through. Only a price the plan really had.')
    badge = models.CharField(max_length=40, blank=True, help_text='Small label, e.g. "Paling dipilih" or "Harga perkenalan".')
    audience = models.CharField(max_length=140, blank=True, help_text='Who it is for, one line.')
    features = models.TextField(blank=True, help_text='One feature per line.')
    cta_label = models.CharField(max_length=40, default='Pilih paket')
    is_featured = models.BooleanField(default=False, help_text='Highlighted card (dark).')
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'price']

    def feature_list(self):
        return [line.strip() for line in self.features.splitlines() if line.strip()]

    def __str__(self):
        return f"{self.name} (Rp{self.price:,})".replace(',', '.')


class AddOn(models.Model):
    """An optional extra a couple buys with (or after) the invitation, shown on
    the landing page and the publish card. Staff grant it when they confirm the
    payment (staff_actions.fulfill / grant_addons); what each slug unlocks:
    - buku-tamu: the usher link works for the ushers (Mode Penerima Tamu);
    - undangan-kedua: the account may hold one more invitation;
    - aktif-1-tahun: online until 1 year after the wedding instead of 90 days;
    - bantu-isi: a service, staff fill in the invitation (nothing in code);
    - kamera-tamu-5 / kamera-tamu-10: Kamera Tamu with that roll per phone (kamera.py);
      kamera-tamu-24 is retired (off sale) but still honoured;
    - photobooth: the photo frames on /<slug>/photobooth (entitlements, photobooth.py)."""
    slug = models.SlugField(max_length=30, unique=True)
    name = models.CharField(max_length=60)
    description = models.CharField(max_length=200, blank=True)
    price = models.PositiveIntegerField(help_text='Rupiah, mis. 50000.')
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'pk']
        verbose_name = 'Tambahan'
        verbose_name_plural = 'Tambahan'

    def __str__(self):
        return f"{self.name} (Rp{self.price:,})".replace(',', '.')


class PaymentMethod(models.Model):
    """Where couples pay Vowvella for a plan: a QRIS code or a bank / e-wallet
    account, shown on the editor's publish card. Edited in the admin; staff
    still confirm each payment by hand (backoffice Aktivasi)."""
    KINDS = [
        ('qris', 'QRIS'),
        ('bank', 'Transfer bank'),
        ('ewallet', 'E-wallet'),
    ]
    kind = models.CharField(max_length=10, choices=KINDS, default='qris')
    label = models.CharField(max_length=60, help_text='mis. "QRIS", "BCA", "GoPay".')
    account_number = models.CharField(max_length=40, blank=True, help_text='Nomor rekening / nomor e-wallet. Kosongkan untuk QRIS.')
    account_name = models.CharField(max_length=120, blank=True, help_text='Atas nama.')
    qris_image = SafeImageField(upload_to='payment/', responsive=False, validators=[validate_image_upload],
                                null=True, blank=True, help_text='Gambar QRIS statis (untuk jenis QRIS).')
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'pk']
        verbose_name = 'Cara bayar'
        verbose_name_plural = 'Cara bayar'

    def clean(self):
        if self.kind == 'qris' and not self.qris_image:
            raise ValidationError({'qris_image': 'Unggah gambar QRIS.'})
        if self.kind != 'qris' and not self.account_number:
            raise ValidationError({'account_number': 'Isi nomor rekening / e-wallet.'})

    def __str__(self):
        return f'{self.label} {self.account_number}'.strip()


class Testimonial(models.Model):
    """A couple's quote on the landing page. Only published ones are shown.

    Publish real quotes only, with the couple's consent: a made-up testimonial on
    a commercial page misleads buyers. A real couple's row can't be published
    without `consented_at`, and their photo and invitation link are theirs to give
    too. `seed_marketing --sample-testimonials` creates placeholders for local
    development; they are unpublished unless the command is told otherwise.

    Picked in backoffice → Testimoni from the couple's invitation, which gives the
    wedding month, the theme when none is set, and, with `show_invitation`, a link
    to the live invitation (only while guests can open it)."""
    names = models.CharField(max_length=80, help_text='e.g. "Rani & Dimas"')
    city = models.CharField(max_length=60, blank=True)
    theme = models.CharField(max_length=30, blank=True, help_text='Theme id they used (shows its cover).')
    quote = models.TextField(max_length=400)
    invitation = models.ForeignKey('Invitation', on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='testimonials')
    photo = SafeImageField(upload_to='testimonials/', validators=[validate_image_upload], blank=True,
                           help_text="The couple's own photo, shown in an oval frame. Only with their consent.")
    consented_at = models.DateField(null=True, blank=True,
                                    help_text='When the couple agreed to be shown. Needed to publish a real couple.')
    consent_note = models.CharField(max_length=200, blank=True, help_text='How they agreed, e.g. "lewat WhatsApp".')
    show_invitation = models.BooleanField(
        default=False, help_text='Link to their live invitation. Visitors then see all of it, gift accounts and '
                                 'venue included, so only when the couple agreed to that too.')
    is_published = models.BooleanField(default=False)
    is_sample = models.BooleanField(default=False, help_text='Placeholder text, not a real couple. Replace before launch.')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'pk']

    def clean(self):
        from . import themes
        if self.theme:
            themes.validate_registered_theme(self.theme)
        errors = {}
        if self.is_published and not self.is_sample and not self.consented_at:
            errors['consented_at'] = 'Catat kapan pasangan setuju sebelum menampilkannya.'
        if self.show_invitation and not self.invitation_id:
            errors['show_invitation'] = 'Pilih undangannya dulu.'
        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return self.names


class GiftConfirmation(models.Model):
    """A guest's note that they sent a gift, so the couple can match transfers
    to names and say thank you. `channel` is a snapshot of what the guest
    picked ("BCA", "GoPay", "Kado fisik"), kept even if the account is removed.
    The amount is optional and never shown to other guests."""
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='gift_confirmations')
    guest = models.ForeignKey('Guest', on_delete=models.SET_NULL, null=True, blank=True, related_name='gift_confirmations')
    sender_name = models.CharField(max_length=200)
    channel = models.CharField(max_length=100, blank=True)
    amount = models.PositiveBigIntegerField(null=True, blank=True)
    note = models.TextField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    thanked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f"{self.sender_name} — {self.invitation.slug}"


MAX_PAX = 10  # per RSVP when the guest has no own limit


class Guest(models.Model):
    """Pre-registered guest list for per-guest invitation links, QR codes, and check-in."""
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='guests')
    name = models.CharField(max_length=200)
    whatsapp = models.CharField(max_length=20, blank=True)
    group = models.CharField(max_length=100, blank=True)  # e.g. Keluarga, Teman Kantor
    # Where they sit at the reception, free text: "12", "Meja 12", "VIP A".
    # Shown on their invitation and QR pass, to the ushers and on the welcome screen.
    table = models.CharField(max_length=40, blank=True)
    # How many people this invitation is for; null means the invitation-wide limit.
    max_pax = models.PositiveSmallIntegerField(null=True, blank=True)
    # The events this guest is invited to, picked by the couple; null = each
    # event's own setting (everyone, or their group). See audience.py.
    event_ids = models.JSONField(null=True, blank=True)
    # Unique per invitation (the link carries the slug). Pre-Oct-2026 codes are
    # 8 lower-case hex chars and keep working; new ones use GUEST_CODE_ALPHABET.
    code = models.CharField(max_length=12, blank=True)
    checked_in = models.BooleanField(default=False)
    checked_in_at = models.DateTimeField(null=True, blank=True)
    # Filled at the door by the ushers (usher.py): how many came, the number
    # written on their envelope (amplop), and whether they took a souvenir.
    arrived_pax = models.PositiveSmallIntegerField(null=True, blank=True)
    envelope_no = models.CharField(max_length=20, blank=True)
    souvenir_given = models.BooleanField(default=False)
    is_walk_in = models.BooleanField(default=False)   # added at the door, not invited through the list
    # Marked by the couple's send queue when they come back from WhatsApp; we
    # can't see whether WhatsApp actually delivered it.
    sent_at = models.DateTimeField(null=True, blank=True)
    # Last RSVP reminder, marked the same way (send queue, "Pengingat" mode).
    reminded_at = models.DateTimeField(null=True, blank=True)
    # Opens of this guest's personal link (POST .../guest/<code>/open/). No IP,
    # device or location is stored; repeats within 30 minutes count once, and
    # crawlers and the couple's own visits are ignored.
    first_opened_at = models.DateTimeField(null=True, blank=True)
    last_opened_at = models.DateTimeField(null=True, blank=True)
    open_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(fields=['invitation', 'code'], name='guest_code_unique_per_invitation'),
        ]

    def save(self, *args, **kwargs):
        if not self.code:
            code = generate_guest_code()
            while Guest.objects.filter(invitation_id=self.invitation_id, code=code).exists():
                code = generate_guest_code()
            self.code = code
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} — {self.invitation.slug}"


class FunnelEvent(models.Model):
    """One step of a visitor becoming a paying couple, counted per week and
    traffic source. Deliberately anonymous: no user, IP, session or device,
    so steps can't be joined into a person's path, only counted."""
    STEPS = [
        ('visit', 'Kunjungan'),
        ('register', 'Daftar'),
        ('onboarded', 'Buat undangan'),
        ('checkout', 'Mulai bayar'),   # Phase 3 (payments) emits these two
        ('paid', 'Lunas'),
    ]
    step = models.CharField(max_length=12, choices=STEPS)
    utm_source = models.CharField(max_length=100, blank=True)
    utm_medium = models.CharField(max_length=100, blank=True)
    utm_campaign = models.CharField(max_length=100, blank=True)
    week = models.DateField(db_index=True)   # Monday of the week it happened
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Funnel'
        verbose_name_plural = 'Funnel (per minggu)'


class ActivityEvent(models.Model):
    """One thing that happened, for the backoffice feed (backoffice.py). Like
    FunnelEvent it holds no personal data: ids, the kind, and small counts or
    theme ids in `meta`; never guest names, numbers or wish text. RSVPs, gifts
    and check-ins aren't copied here: their own tables are counted. Deleting an
    invitation or account keeps the row with the link cleared. Rows older than
    activity.KEEP_DAYS are deleted by purge_expired."""
    KINDS = [
        ('register', 'Daftar'),
        ('invitation_created', 'Buat undangan'),
        ('theme_changed', 'Ganti tema'),
        ('activation_requested', 'Minta aktivasi'),
        ('addons_requested', 'Minta tambahan'),
        ('activated', 'Aktif'),
        ('guests_imported', 'Impor tamu'),
        ('exported', 'Ekspor data'),
        ('account_deleted', 'Akun dihapus'),
        ('staff_action', 'Tindakan staf'),
    ]
    ACTORS = [('couple', 'Pasangan'), ('staff', 'Staf'), ('system', 'Sistem')]

    kind = models.CharField(max_length=24, choices=KINDS)
    actor = models.CharField(max_length=8, choices=ACTORS, default='couple')
    invitation = models.ForeignKey(Invitation, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    user = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    meta = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['kind', 'created_at'])]
        verbose_name = 'Aktivitas'
        verbose_name_plural = 'Aktivitas'

    def __str__(self):
        return f'{self.get_kind_display()} · {self.created_at:%Y-%m-%d %H:%M}'


class Payment(models.Model):
    """Money received for an invitation, recorded by staff when they confirm an
    activation (no gateway yet; Phase 3 replaces this with orders). Kept when
    the invitation or account is deleted, with the link cleared, for the books.
    Seeing amounts needs the `view_payment` permission; the Staf group can
    record payments but not see them."""
    CHANNELS = [
        ('transfer', 'Transfer bank'),
        ('qris', 'QRIS'),
        ('ewallet', 'E-wallet'),
        ('cash', 'Tunai'),
        ('other', 'Lainnya'),
    ]
    invitation = models.ForeignKey(Invitation, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    tier = models.CharField(max_length=10, choices=Invitation.TIER_CHOICES)
    amount = models.PositiveIntegerField(help_text='Rupiah, mis. 99000.')
    channel = models.CharField(max_length=10, choices=CHANNELS, default='transfer')
    coupon = models.ForeignKey(Coupon, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    addons = models.JSONField(default=list, blank=True)   # AddOn slugs paid for in this payment
    note = models.CharField(max_length=200, blank=True)
    recorded_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Pembayaran'
        verbose_name_plural = 'Pembayaran'

    def __str__(self):
        return f'Rp {self.amount:,} · {self.get_tier_display()}'.replace(',', '.')


class AbuseReport(models.Model):
    """A takedown or abuse report (RUNBOOK.md §7), logged by staff from the
    email or WhatsApp it came in on. Kept KEEP_DAYS, then deleted by
    purge_expired; the invitation link is cleared if it is deleted first."""
    KEEP_DAYS = 365
    REASONS = [
        ('impersonation', 'Mengaku orang lain'),
        ('illegal', 'Konten melanggar hukum'),
        ('spam', 'Spam atau penipuan'),
        ('copyright', 'Hak cipta (foto/lagu)'),
        ('other', 'Lainnya'),
    ]
    STATUSES = [
        ('new', 'Baru'),
        ('takedown', 'Dinonaktifkan'),
        ('no_action', 'Tidak ada tindakan'),
        ('resolved', 'Selesai'),
    ]
    invitation = models.ForeignKey(Invitation, on_delete=models.SET_NULL, null=True, blank=True, related_name='reports')
    url = models.CharField(max_length=300, help_text='Tautan yang dilaporkan, apa adanya.')
    reporter = models.CharField(max_length=200, blank=True, help_text='Siapa yang melapor dan lewat apa.')
    reason = models.CharField(max_length=16, choices=REASONS)
    details = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=STATUSES, default='new')
    decision_note = models.TextField(blank=True, help_text='Keputusan dan apa yang dikatakan ke pasangan.')
    decided_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    decided_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Laporan'
        verbose_name_plural = 'Laporan'

    def __str__(self):
        return f'{self.get_reason_display()} · {self.url}'


class Article(models.Model):
    """A blog post on /blog (blog.py): written in the backoffice in a small
    Markdown subset, shown to people by the SPA and to search engines and link
    previews as server-rendered HTML. Live once published and its published_at
    has passed (a future time schedules it)."""
    CATEGORIES = [
        ('inspirasi', 'Inspirasi'),
        ('adat', 'Adat & budaya'),
        ('persiapan', 'Persiapan pernikahan'),
        ('etiket', 'Etiket undangan'),
        ('panduan', 'Panduan Vowvella'),
    ]
    STATUSES = [('draft', 'Draf'), ('published', 'Terbit')]

    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=120, unique=True)
    category = models.CharField(max_length=12, choices=CATEGORIES, default='inspirasi')
    excerpt = models.CharField(max_length=200, blank=True, help_text='Ringkasan dan deskripsi untuk mesin pencari.')
    body = models.TextField(blank=True, help_text='Markdown sederhana (blog.py).')
    cover = SafeImageField(upload_to='blog/', validators=[validate_image_upload], null=True, blank=True)
    cover_alt = models.CharField(max_length=160, blank=True)
    theme = models.CharField(max_length=30, blank=True, help_text='Tema terkait (id di registry), opsional.')
    author_name = models.CharField(max_length=80, default='Tim Vowvella')
    seo_title = models.CharField(max_length=70, blank=True, help_text='Judul di hasil pencarian, bila beda dari judul.')
    status = models.CharField(max_length=10, choices=STATUSES, default='draft')
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    created_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # All-time readers and shares (blog_views.py); the *Day tables have them per day.
    views = models.PositiveIntegerField(default=0, editable=False)
    shares = models.PositiveIntegerField(default=0, editable=False)

    class Meta:
        ordering = ['-published_at', '-created_at']
        verbose_name = 'Artikel'
        verbose_name_plural = 'Artikel'

    def __str__(self):
        return self.title


class ArticleImage(models.Model):
    """An image placed inside an article's body (uploaded from the editor)."""
    article = models.ForeignKey(Article, on_delete=models.SET_NULL, null=True, blank=True, related_name='images')
    image = SafeImageField(upload_to='blog/', validators=[validate_image_upload])
    created_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    created_at = models.DateTimeField(auto_now_add=True)


class ArticleViewDay(models.Model):
    """Readers of an article on one day (WIB) from one kind of source. Only
    counts: no address, page or person (blog_views.py)."""
    SOURCES = [
        ('search', 'Mesin pencari'),
        ('social', 'Media sosial & chat'),
        ('internal', 'Dari situs Vowvella'),
        ('direct', 'Langsung'),
        ('other', 'Situs lain'),
    ]
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name='view_days')
    day = models.DateField()
    source = models.CharField(max_length=10, choices=SOURCES)
    views = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['article', 'day', 'source'], name='one_row_per_article_day_source')]
        indexes = [models.Index(fields=['day'])]


class ArticleShareDay(models.Model):
    """Shares of an article on one day (WIB) through one channel: a reader
    pressed that share button. Only counts (blog_views.py)."""
    CHANNELS = [
        ('whatsapp', 'WhatsApp'),
        ('facebook', 'Facebook'),
        ('x', 'X'),
        ('telegram', 'Telegram'),
        ('copy', 'Salin tautan'),
        ('native', 'Menu bagikan ponsel'),
    ]
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name='share_days')
    day = models.DateField()
    channel = models.CharField(max_length=10, choices=CHANNELS)
    shares = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['article', 'day', 'channel'], name='one_row_per_article_day_channel')]
        indexes = [models.Index(fields=['day'], name='invitations_share_day_idx')]


class BlogSettings(models.Model):
    """The blog's settings: one row (pk 1), changed by the owner in the
    backoffice."""
    public_views_threshold = models.PositiveIntegerField(
        default=20, help_text='Jumlah pembaca tampil di publik setelah mencapai angka ini.')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Pengaturan blog'
        verbose_name_plural = 'Pengaturan blog'

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]


def _forget_deleted_event(sender, instance, **kwargs):
    """A deleted event leaves the guests' picked events and the RSVPs' chosen
    ones. A guest left with none goes back to the events' own settings; an
    answer left with none comes to none of the remaining events."""
    event_id = instance.pk
    for model in (Guest, RSVP):
        for row in model.objects.filter(invitation_id=instance.invitation_id, event_ids__contains=[event_id]):
            remaining = [i for i in row.event_ids if i != event_id]
            row.event_ids = remaining or (None if model is Guest else [])
            row.save(update_fields=['event_ids'])


models.signals.post_delete.connect(_forget_deleted_event, sender=Event, dispatch_uid='forget-deleted-event')


class KameraShot(models.Model):
    """One Kamera Tamu photo (kamera.py): taken on a guest's phone, uploaded
    straight to storage (kamera_storage.py), seen only by the couple from the
    morning after the wedding. The row holds no picture, only where it is."""
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='kamera_shots')
    device = models.CharField(max_length=32, help_text="A hash of the phone's own random id: counts its roll.")
    key = models.CharField(max_length=120, unique=True, help_text='Storage key of the photo; the thumbnail adds -thumb.')
    ready = models.BooleanField(default=False, help_text='False until the phone has finished uploading.')
    test = models.BooleanField(default=False, help_text="The couple's own try-out: shown at once, not counted.")
    size = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['invitation', 'device'])]

    @property
    def thumb_key(self):
        return self.key.replace('.jpg', '-thumb.jpg')


class KameraGuest(models.Model):
    """Who holds a phone's Kamera Tamu roll (kamera.py): the name the guest gives
    before the camera opens, and their message to the couple. Seen only by the
    couple, with the photos; deleted with them."""
    invitation = models.ForeignKey(Invitation, on_delete=models.CASCADE, related_name='kamera_guests')
    device = models.CharField(max_length=32, help_text='The same hash as KameraShot.device.')
    name = models.CharField(max_length=60)
    message = models.TextField(max_length=300)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        constraints = [models.UniqueConstraint(fields=['invitation', 'device'], name='kamera_guest_one_per_phone')]


def _delete_kamera_files(sender, instance, **kwargs):
    """A shot's photo and thumbnail go with its row (also when the invitation is deleted)."""
    from . import kamera_storage
    try:
        kamera_storage.delete([instance.key, instance.thumb_key])
    except Exception:   # storage down: the purge job retries orphans later; never block the delete
        import logging
        logging.getLogger('vowvella.kamera').exception('kamera delete failed')


models.signals.post_delete.connect(_delete_kamera_files, sender=KameraShot, dispatch_uid='kamera-delete-files')
