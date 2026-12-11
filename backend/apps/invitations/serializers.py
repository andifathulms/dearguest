import re
from zoneinfo import ZoneInfo

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import serializers
from . import audience, entitlements, maps
from .models import MAX_PAX, Invitation, Couple, Event, Story, Photo, BankAccount, RSVP, Guest, MusicPreset, PaymentBadge, ProcessedImage


class MusicPresetSerializer(serializers.ModelSerializer):
    audio = serializers.SerializerMethodField()

    class Meta:
        model = MusicPreset
        fields = ['id', 'title', 'audio']

    def get_audio(self, obj):
        request = self.context.get('request')
        if obj.audio and request:
            return request.build_absolute_uri(obj.audio.url)
        return obj.audio.url if obj.audio else None


class RSVPSerializer(serializers.ModelSerializer):
    """The couple's view of an answer. `coming_event_ids`: the events this
    "hadir" is for (audience.py); needs `events` in the context."""
    guest_code = serializers.CharField(source='guest.code', default='', read_only=True)
    guest_group = serializers.CharField(source='guest.group', default='', read_only=True)
    coming_event_ids = serializers.SerializerMethodField()

    def get_coming_event_ids(self, obj):
        events = self.context.get('events')
        if events is None or not obj.attending:
            return []
        return [e.id for e in audience.visible_events(events, obj.guest) if audience.attends(obj, e)]

    class Meta:
        model = RSVP
        fields = ['id', 'guest_name', 'whatsapp', 'attending', 'pax', 'event_ids', 'coming_event_ids', 'wishes', 'wish_status',
                  'guest_code', 'guest_group', 'submitted_at', 'updated_at']
        read_only_fields = ['submitted_at', 'updated_at', 'wish_status', 'event_ids']


class RSVPCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RSVP
        fields = ['guest_name', 'whatsapp', 'attending', 'pax', 'wishes', 'event_ids']

    def validate_event_ids(self, value):
        # Checked against the guest's own events in the view (RSVPCreateView).
        if value is not None and (not isinstance(value, list) or not all(isinstance(i, int) for i in value)):
            raise serializers.ValidationError('Pilihan acara tidak valid.')
        return value

    def validate_pax(self, value):
        if value < 1 or value > MAX_PAX:
            raise serializers.ValidationError(f"Jumlah tamu harus antara 1 dan {MAX_PAX}.")
        return value


class WishSerializer(serializers.ModelSerializer):
    class Meta:
        model = RSVP
        fields = ['id', 'guest_name', 'wishes', 'submitted_at']


class OwnerWishSerializer(serializers.ModelSerializer):
    """The couple's moderation view of a wish; only the status is writable."""
    class Meta:
        model = RSVP
        fields = ['id', 'guest_name', 'wishes', 'wish_status', 'submitted_at', 'updated_at']
        read_only_fields = ['guest_name', 'wishes', 'submitted_at', 'updated_at']


class GuestSerializer(serializers.ModelSerializer):
    """The couple's view of a guest. `event_ids` is what the couple picked
    (null = the events' own settings); `seen_event_ids` is what the guest
    actually sees (audience.py). Pass the invitation's events in the context
    as `events` to save a query per guest."""
    responded = serializers.SerializerMethodField()
    attending = serializers.SerializerMethodField()
    rsvp_pax = serializers.SerializerMethodField()
    rsvp_event_ids = serializers.SerializerMethodField()
    seen_event_ids = serializers.SerializerMethodField()

    class Meta:
        model = Guest
        fields = ['id', 'name', 'whatsapp', 'group', 'table', 'max_pax', 'event_ids', 'seen_event_ids', 'code',
                  'checked_in', 'checked_in_at', 'arrived_pax', 'envelope_no', 'souvenir_given', 'is_walk_in',
                  'sent_at', 'reminded_at', 'first_opened_at', 'last_opened_at', 'open_count',
                  'responded', 'attending', 'rsvp_pax', 'rsvp_event_ids', 'created_at']
        read_only_fields = ['code', 'checked_in_at', 'first_opened_at', 'last_opened_at', 'open_count', 'created_at']

    def _events(self, invitation=None):
        events = self.context.get('events')
        if events is None:
            invitation = invitation or (self.instance.invitation if isinstance(self.instance, Guest) else self.context.get('invitation'))
            events = list(invitation.events.all()) if invitation else []
            self.context['events'] = events
        return events

    def _rsvp(self, obj):
        cache = self.context.setdefault('_rsvp', {})
        if obj.pk not in cache:
            cache[obj.pk] = obj.rsvps.first()  # RSVP default ordering is newest-first
        return cache[obj.pk]

    def validate_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Isi nama tamu.')
        return value

    def validate_table(self, value):
        return ' '.join(value.split())

    def validate(self, attrs):
        # Picked events: ids of this invitation's events, at least one. Stored
        # as None when they match what the guest's group already gives.
        if 'event_ids' in attrs and attrs['event_ids'] is not None:
            ids = attrs['event_ids']
            if not isinstance(ids, list) or not all(isinstance(i, int) for i in ids):
                raise serializers.ValidationError({'event_ids': 'Pilihan acara tidak valid.'})
            events = self._events()
            known = {e.id for e in events}
            if not set(ids) & known:
                raise serializers.ValidationError({'event_ids': 'Undang tamu ini ke minimal satu acara.'})
            probe = Guest(group=attrs.get('group', getattr(self.instance, 'group', '')))
            attrs['event_ids'] = audience.normalise_choice([i for i in ids if i in known], events, probe)
        return attrs

    def validate_max_pax(self, value):
        if value is not None and not 1 <= value <= MAX_PAX:
            raise serializers.ValidationError(f'Antara 1 dan {MAX_PAX} orang.')
        return value

    def get_responded(self, obj):
        return self._rsvp(obj) is not None

    def get_attending(self, obj):
        rsvp = self._rsvp(obj)
        return rsvp.attending if rsvp else None

    def get_rsvp_pax(self, obj):
        rsvp = self._rsvp(obj)
        return rsvp.pax if rsvp and rsvp.attending else None

    def get_rsvp_event_ids(self, obj):
        rsvp = self._rsvp(obj)
        return rsvp.event_ids if rsvp and rsvp.attending else None

    def get_seen_event_ids(self, obj):
        return [e.id for e in audience.visible_events(self._events(obj.invitation), obj)]

    def update(self, instance, validated_data):
        if 'checked_in' in validated_data:
            if validated_data['checked_in'] and not instance.checked_in:
                instance.checked_in_at = timezone.now()
            elif not validated_data['checked_in']:
                instance.checked_in_at = None
        return super().update(instance, validated_data)


FAMILY_FIELDS = [
    f'{person}_{key}' for person in ('bride', 'groom')
    for key in ('child_order', 'father', 'father_deceased', 'mother', 'mother_deceased', 'instagram', 'full_name')
] + ['groom_first']


def instagram_handle(value):
    """'@andini.s', 'instagram.com/andini.s/' or 'https://www.instagram.com/andini.s?igsh=…' -> 'andini.s'."""
    value = value.strip()
    match = re.match(r'^(?:https?://)?(?:www\.)?instagram\.com/([^/?#]+)', value, re.I)
    return (match.group(1) if match else value).lstrip('@').strip()


def image_meta(serializer, f):
    """{width, height, srcset, fallback} for a processed image (images.py), so
    the client can send srcset/sizes and reserve the box; None if unprocessed.
    The URL field next to it keeps its old shape."""
    if not f:
        return None
    request = serializer.context.get('request')
    known = serializer.context.get('processed_images')
    p = known.get(f.name) if known is not None else ProcessedImage.objects.filter(name=f.name).first()
    if not p:
        return None

    def url(name):
        u = f.storage.url(name)
        return request.build_absolute_uri(u) if request else u

    fallback = url(f.name)
    parts = [f'{url(n)} {w}w' for w, n in sorted(p.variants.items(), key=lambda kv: int(kv[0]))]
    parts.append(f'{fallback} {p.width}w')
    return {'width': p.width, 'height': p.height, 'srcset': ', '.join(parts), 'fallback': fallback}


class CoupleSerializer(serializers.ModelSerializer):
    bride_photo = serializers.SerializerMethodField()
    groom_photo = serializers.SerializerMethodField()
    bride_photo_meta = serializers.SerializerMethodField()
    groom_photo_meta = serializers.SerializerMethodField()

    class Meta:
        model = Couple
        fields = [
            'bride_name', 'bride_parents', 'bride_photo', 'bride_photo_meta', 'bride_bio',
            'groom_name', 'groom_parents', 'groom_photo', 'groom_photo_meta', 'groom_bio',
            *FAMILY_FIELDS,
        ]

    def get_bride_photo_meta(self, obj):
        return image_meta(self, obj.bride_photo)

    def get_groom_photo_meta(self, obj):
        return image_meta(self, obj.groom_photo)

    def _build_url(self, field):
        request = self.context.get('request')
        if field and request:
            return request.build_absolute_uri(field.url)
        return None

    def get_bride_photo(self, obj):
        return self._build_url(obj.bride_photo)

    def get_groom_photo(self, obj):
        return self._build_url(obj.groom_photo)


class EventSerializer(serializers.ModelSerializer):
    """Public event. start/end are UTC instants; the guest UI shows them in
    `timezone` (WIB/WITA/WIT). Map URLs are built server-side (maps.py)."""
    maps_url = serializers.SerializerMethodField()
    embed_url = serializers.SerializerMethodField()

    class Meta:
        model = Event
        # `groups` and `invited_only` are used by the view to filter per guest,
        # then removed (audience.for_guest).
        fields = ['id', 'event_type', 'title', 'start', 'end', 'timezone', 'venue_name', 'address',
                  'maps_url', 'embed_url', 'dress_code', 'is_primary', 'order', 'invited_only', 'groups']

    def get_maps_url(self, obj):
        return maps.open_url(obj)

    def get_embed_url(self, obj):
        return maps.embed_url(obj)


class StorySerializer(serializers.ModelSerializer):
    photo = serializers.SerializerMethodField()
    photo_meta = serializers.SerializerMethodField()

    class Meta:
        model = Story
        fields = ['id', 'title', 'description', 'date', 'photo', 'photo_meta', 'order']

    def get_photo(self, obj):
        if not obj.photo:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(obj.photo.url) if request else obj.photo.url

    def get_photo_meta(self, obj):
        return image_meta(self, obj.photo)


class PhotoSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    image_meta = serializers.SerializerMethodField()

    class Meta:
        model = Photo
        fields = ['id', 'image', 'image_meta', 'caption', 'order']

    def get_image_meta(self, obj):
        return image_meta(self, obj.image)

    def get_image(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None


class BankAccountSerializer(serializers.ModelSerializer):
    qris_image = serializers.SerializerMethodField()
    logo = serializers.SerializerMethodField()

    class Meta:
        model = BankAccount
        fields = ['id', 'account_type', 'bank_name', 'account_number', 'account_name', 'qris_image', 'logo', 'order']

    def get_logo(self, obj):
        """The owner's official badge for this bank (PaymentBadge), else None: the
        card draws its own."""
        badges = self.context.setdefault('payment_badges', None)
        if badges is None:
            badges = self.context['payment_badges'] = list(PaymentBadge.objects.all())
        badge = next((b for b in badges if b.matches(obj.bank_name)), None)
        request = self.context.get('request')
        if badge and badge.logo:
            return request.build_absolute_uri(badge.logo.url) if request else badge.logo.url
        return None

    def get_qris_image(self, obj):
        request = self.context.get('request')
        if obj.qris_image and request:
            return request.build_absolute_uri(obj.qris_image.url)
        return None


# Ukuran teks steps (percent), shared with the editor's list (EditorPage.jsx TEXT_SCALES).
TEXT_SCALES = (88, 94, 100, 106, 112)


class InvitationPublicSerializer(serializers.ModelSerializer):
    couple = CoupleSerializer(read_only=True)
    events = EventSerializer(many=True, read_only=True)
    stories = StorySerializer(many=True, read_only=True)
    photos = PhotoSerializer(many=True, read_only=True)
    bank_accounts = BankAccountSerializer(many=True, read_only=True)
    music_file = serializers.SerializerMethodField()
    hero_photo = serializers.SerializerMethodField()
    hero_photo_meta = serializers.SerializerMethodField()
    watermark = serializers.SerializerMethodField()
    photobooth = serializers.SerializerMethodField()

    class Meta:
        model = Invitation
        fields = [
            'slug', 'theme', 'wedding_date', 'expires_at', 'photobooth',
            'opening_text', 'closing_text', 'dress_code', 'photo_filter', 'portrait_style', 'watermark', 'music_file',
            'hero_photo', 'hero_photo_meta', 'livestream_url', 'gallery_videos', 'gallery_videos_place', 'wishlist_url', 'gift_confirm', 'default_max_pax', 'font_choice', 'text_scale',
            'copy_variant', 'scripture_mode', 'scripture_ref', 'scripture_text',
            'gift_recipient', 'gift_address', 'gift_phone',
            'couple', 'events', 'stories', 'photos', 'bank_accounts',
        ]

    def to_representation(self, obj):
        # One query for every image's renditions (nested serializers share this context).
        names = [f.name for f in (obj.hero_photo, *(p.image for p in obj.photos.all()), *(s.photo for s in obj.stories.all())) if f]
        couple = getattr(obj, 'couple', None)
        if couple:
            names += [f.name for f in (couple.bride_photo, couple.groom_photo) if f]
        self.context['processed_images'] = {p.name: p for p in ProcessedImage.objects.filter(name__in=names)}
        return super().to_representation(obj)

    def get_hero_photo(self, obj):
        request = self.context.get('request')
        if obj.hero_photo and request:
            return request.build_absolute_uri(obj.hero_photo.url)
        return None

    def get_hero_photo_meta(self, obj):
        return image_meta(self, obj.hero_photo)

    def get_photobooth(self, obj):
        # The invitation's Photobooth section shows only with the add-on.
        return entitlements.has_feature(obj, 'photobooth')

    def get_watermark(self, obj):
        # Watermark is shown only on the free tier; paid tiers remove it.
        return obj.tier == 'free'

    def get_music_file(self, obj):
        # Uploaded file wins; otherwise fall back to the chosen preset track.
        request = self.context.get('request')
        f = obj.music_file or (obj.music_preset.audio if obj.music_preset else None)
        if f and request:
            return request.build_absolute_uri(f.url)
        return None


# ===== Editor (authenticated, owner-scoped, writable) serializers =====
from django.core.exceptions import ValidationError as DjangoValidationError

from . import themes


def _theme_choice(value, current=None):
    try:
        return themes.validate_theme_choice(value, current=current)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(exc.messages)


class CoupleWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Couple
        fields = [
            'bride_name', 'bride_parents', 'bride_photo', 'bride_bio',
            'groom_name', 'groom_parents', 'groom_photo', 'groom_bio',
            *FAMILY_FIELDS,
        ]

    def to_internal_value(self, data):
        # Accept '@handle' or a profile URL; store the bare handle.
        if any(key in data for key in ('bride_instagram', 'groom_instagram')):
            # A shallow copy: QueryDict.copy() deep-copies, and a large upload (over
            # FILE_UPLOAD_MAX_MEMORY_SIZE, kept in a temporary file) can't be copied (a 500).
            data = {key: data.get(key) for key in data}
            for key in ('bride_instagram', 'groom_instagram'):
                if isinstance(data.get(key), str):
                    data[key] = instagram_handle(data[key])
        return super().to_internal_value(data)


class EventWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ['id', 'event_type', 'title', 'start', 'end', 'timezone', 'venue_name', 'address',
                  'maps_link', 'dress_code', 'is_primary', 'order', 'invited_only', 'groups']

    def validate_groups(self, value):
        if not isinstance(value, list) or not all(isinstance(g, str) for g in value):
            raise serializers.ValidationError('Daftar grup tidak valid.')
        cleaned, seen = [], set()
        for name in value:
            name = ' '.join(name.split())[:100]
            if name and name.casefold() not in seen:
                seen.add(name.casefold())
                cleaned.append(name)
        if len(cleaned) > 30:
            raise serializers.ValidationError('Maksimal 30 grup per acara.')
        return cleaned

    def validate(self, attrs):
        # Groups make an event "invited only"; an event for everyone has none.
        # (An older editor sends only `groups`.)
        if attrs.get('groups'):
            attrs['invited_only'] = True
        elif attrs.get('invited_only') is False:
            attrs['groups'] = []
        elif 'groups' in attrs and 'invited_only' not in attrs:
            attrs['invited_only'] = False
        # A time sent without an offset is wall-clock time in the event's own
        # zone, not the server's. (The editor sends offsets; this is the safety net.)
        tz = ZoneInfo(attrs.get('timezone') or getattr(self.instance, 'timezone', None) or 'Asia/Jakarta')
        for field in ('start', 'end'):
            raw = self.initial_data.get(field) if hasattr(self.initial_data, 'get') else None
            parsed = parse_datetime(raw) if isinstance(raw, str) else None
            if parsed is not None and timezone.is_naive(parsed):
                attrs[field] = timezone.make_aware(parsed, tz)
        start = attrs.get('start', getattr(self.instance, 'start', None))
        end = attrs.get('end', getattr(self.instance, 'end', None))
        if start and end and end <= start:
            raise serializers.ValidationError({'end': 'Waktu selesai harus setelah waktu mulai.'})
        # A share link or "lat, lng" -> cleaned link + coordinates (maps.py).
        if 'maps_link' in attrs:
            inst = self.instance
            if inst is not None and attrs['maps_link'] and attrs['maps_link'] == inst.maps_link and inst.lat is not None:
                attrs.pop('maps_link')   # unchanged and already located: no second lookup
                return attrs
            try:
                attrs['maps_link'], attrs['lat'], attrs['lng'] = maps.normalise_maps_input(attrs['maps_link'], resolve=True)
            except maps.MapsInputError as exc:
                raise serializers.ValidationError({'maps_link': str(exc)})
        return attrs


class StoryWriteSerializer(serializers.ModelSerializer):
    """The editor saves a story's text as JSON, then sends a picked photo as
    multipart (PATCH {photo}); {"photo": null} removes it."""
    class Meta:
        model = Story
        fields = ['id', 'title', 'description', 'date', 'photo', 'order']


class PhotoWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Photo
        fields = ['id', 'image', 'caption', 'order']


class BankAccountWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankAccount
        fields = ['id', 'account_type', 'bank_name', 'account_number', 'account_name', 'qris_image', 'order']


WA_TEMPLATE_KEYS = ('formal', 'casual', 'group', 'reminder')
WA_TEMPLATE_MAX = 2000


class InvitationSettingsSerializer(serializers.ModelSerializer):
    """Settings a couple may edit themselves. is_active and watermark stay admin-controlled (paywall)."""
    class Meta:
        model = Invitation
        fields = [
            'slug', 'theme', 'wedding_date', 'opening_text', 'closing_text', 'dress_code', 'photo_filter', 'portrait_style',
            'copy_variant', 'scripture_mode', 'scripture_ref', 'scripture_text',
            'gift_recipient', 'gift_address', 'gift_phone', 'wishes_require_approval', 'wish_blocklist',
            'music_file', 'hero_photo', 'livestream_url', 'gallery_videos', 'gallery_videos_place', 'wishlist_url', 'gift_confirm', 'default_max_pax', 'font_choice', 'text_scale', 'is_active', 'watermark', 'expires_at', 'sealed_at',
            'wa_templates',
        ]
        read_only_fields = ['slug', 'is_active', 'watermark', 'expires_at', 'sealed_at']

    def validate_font_choice(self, value):
        if value and not re.fullmatch(r'[a-z0-9-]{1,40}', value):
            raise serializers.ValidationError('Pilihan font tidak dikenal.')
        return value

    def validate_text_scale(self, value):
        if value not in TEXT_SCALES:
            raise serializers.ValidationError('Ukuran teks tidak dikenal.')
        return value

    def validate_default_max_pax(self, value):
        if not 1 <= value <= MAX_PAX:
            raise serializers.ValidationError(f'Antara 1 dan {MAX_PAX} orang.')
        return value

    def validate_theme(self, value):
        # A couple keeps a theme that has since been hidden, but can't switch to one.
        return _theme_choice(value, current=getattr(self.instance, 'theme', None))

    def validate_wa_templates(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Format template tidak valid.')
        unknown = set(value) - set(WA_TEMPLATE_KEYS) - {'active'}
        if unknown:
            raise serializers.ValidationError(f'Kunci tidak dikenal: {", ".join(sorted(unknown))}.')
        if value.get('active', 'formal') not in ('formal', 'casual'):
            raise serializers.ValidationError('Pilih template formal atau santai.')
        for key in WA_TEMPLATE_KEYS:
            text = value.get(key)
            if text is None:
                continue
            if not isinstance(text, str) or len(text) > WA_TEMPLATE_MAX:
                raise serializers.ValidationError({key: f'Maksimal {WA_TEMPLATE_MAX} karakter.'})
        # Blank means "use the default again".
        return {k: v for k, v in value.items() if v not in (None, '')}

    def validate(self, attrs):
        mode = attrs.get('scripture_mode', getattr(self.instance, 'scripture_mode', 'default'))
        ref = attrs.get('scripture_ref', getattr(self.instance, 'scripture_ref', ''))
        if mode == 'custom' and not (ref or '').strip():
            raise serializers.ValidationError({'scripture_ref': 'Isi sumber ayat (mis. "Kejadian 2:24").'})
        return attrs


class InvitationCreateSerializer(serializers.ModelSerializer):
    # The start wizard asks the names first; they go on the Couple (not the Invitation).
    bride_name = serializers.CharField(required=False, allow_blank=True, max_length=200, write_only=True)
    groom_name = serializers.CharField(required=False, allow_blank=True, max_length=200, write_only=True)
    groom_first = serializers.BooleanField(required=False, default=False, write_only=True)

    class Meta:
        model = Invitation
        fields = ['slug', 'theme', 'wedding_date', 'copy_variant', 'bride_name', 'groom_name', 'groom_first']

    def validate_theme(self, value):
        return _theme_choice(value)

    def validate(self, attrs):
        # An omitted theme falls back to the model default, which must also be pickable.
        if 'theme' not in attrs:
            attrs['theme'] = _theme_choice(themes.DEFAULT_THEME)
        return attrs

    def validate_slug(self, value):
        value = value.strip().lower()
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', value):
            raise serializers.ValidationError('Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.')
        from .share_views import is_reserved_slug   # /dashboard, /penerima/… belong to the site
        if is_reserved_slug(value) or Invitation.objects.filter(slug=value).exists():
            raise serializers.ValidationError('Slug ini sudah digunakan. Pilih yang lain.')
        return value


class InvitationListSerializer(serializers.ModelSerializer):
    """Compact summary for the couple's "My Invitations" list."""
    bride_name = serializers.SerializerMethodField()
    groom_name = serializers.SerializerMethodField()

    progress = serializers.SerializerMethodField()
    # The home's status timeline: paid and the admin issued the code, not entered yet.
    has_activation_code = serializers.SerializerMethodField()
    groom_first = serializers.SerializerMethodField()
    # The five standard counts the home shows once the invitation is live.
    guest_stats = serializers.SerializerMethodField()

    class Meta:
        model = Invitation
        fields = ['slug', 'theme', 'tier', 'wedding_date', 'is_active', 'activation_requested', 'has_activation_code',
                  'bride_name', 'groom_name', 'groom_first', 'progress', 'guest_stats',
                  'expires_at', 'deletion_date', 'addons', 'sealed_at']

    # Data & privasi on the home: when the invitation ends and when its guest data goes.
    deletion_date = serializers.SerializerMethodField()

    def get_deletion_date(self, obj):
        from .retention import deletion_date
        return deletion_date(obj).isoformat() if obj.expires_at else None

    def get_has_activation_code(self, obj):
        return bool(obj.activation_code)

    def get_groom_first(self, obj):
        c = self._couple(obj)
        return bool(c and c.groom_first)

    def get_guest_stats(self, obj):
        from django.db.models import Sum
        guests = obj.guests.all()
        return {
            'total': guests.count(),
            'sent': guests.filter(sent_at__isnull=False).count(),
            'opened': guests.filter(first_opened_at__isnull=False).count(),
            'responded': guests.filter(rsvps__isnull=False).distinct().count(),
            'attending_pax': obj.rsvps.filter(attending=True).aggregate(n=Sum('pax'))['n'] or 0,
        }

    def get_progress(self, obj):
        """The "siap" checklist on the couple's invitation card, in editing order."""
        c = self._couple(obj)
        return [
            {'key': 'couple', 'label': 'Data mempelai', 'done': bool(c and c.bride_name and c.groom_name)},
            {'key': 'events', 'label': 'Acara & lokasi', 'done': obj.events.exists()},
            {'key': 'photos', 'label': 'Foto', 'done': obj.photos.exists()},
            {'key': 'guests', 'label': 'Daftar tamu', 'done': obj.guests.exists()},
            {'key': 'active', 'label': 'Aktifkan undangan', 'done': obj.is_active},
        ]

    def _couple(self, obj):
        try:
            return obj.couple
        except Couple.DoesNotExist:
            return None

    def get_bride_name(self, obj):
        c = self._couple(obj)
        return c.bride_name if c else ''

    def get_groom_name(self, obj):
        c = self._couple(obj)
        return c.groom_name if c else ''


class EditorInvitationSerializer(serializers.ModelSerializer):
    """Full read of the owner's invitation, including all nested editable content."""
    couple = CoupleWriteSerializer(read_only=True)
    events = EventWriteSerializer(many=True, read_only=True)
    stories = StoryWriteSerializer(many=True, read_only=True)
    photos = PhotoWriteSerializer(many=True, read_only=True)
    bank_accounts = BankAccountWriteSerializer(many=True, read_only=True)
    has_activation_code = serializers.SerializerMethodField()
    features = serializers.SerializerMethodField()

    class Meta:
        model = Invitation
        fields = [
            'slug', 'theme', 'tier', 'wedding_date', 'expires_at',
            'opening_text', 'closing_text', 'dress_code', 'photo_filter', 'portrait_style', 'watermark', 'is_active',
            'copy_variant', 'scripture_mode', 'scripture_ref', 'scripture_text',
            'gift_recipient', 'gift_address', 'gift_phone', 'wishes_require_approval', 'wish_blocklist',
            'activation_requested', 'has_activation_code', 'addons', 'requested_addons',
            'music_file', 'music_preset', 'hero_photo', 'livestream_url', 'gallery_videos', 'gallery_videos_place', 'wishlist_url', 'gift_confirm', 'default_max_pax', 'font_choice', 'text_scale',
            'couple', 'events', 'stories', 'photos', 'bank_accounts', 'wa_templates', 'features',
        ]

    def get_features(self, obj):
        return entitlements.features(obj)

    def get_has_activation_code(self, obj):
        # Signal that admin issued a code (without exposing the code itself).
        return bool(obj.activation_code)
