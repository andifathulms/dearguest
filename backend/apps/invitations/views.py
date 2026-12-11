from datetime import date
from django.conf import settings
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.db.models import F, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.http import FileResponse, HttpResponse
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated, AllowAny

from rest_framework.views import APIView
from .admin_access import is_admin
from .models import MAX_PAX, Invitation, RSVP, Guest, Coupon, EventPreset, MusicPreset, find_guest, normalise_whatsapp
from .serializers import MusicPresetSerializer
from . import activity, audience, copy, csv_export, guest_import, ics, maps, moderation, payload_cache, photobooth, themes, vouchers
from .crawlers import is_crawler
from .entitlements import has_feature
from .throttling import client_ip
from .serializers import (
    InvitationPublicSerializer,
    RSVPSerializer,
    RSVPCreateSerializer,
    WishSerializer,
    GuestSerializer,
)


def _owner_or_error(request, slug):
    """Return (invitation, None) if the requester owns the invitation, else (None, error_response)."""
    try:
        invitation = Invitation.objects.get(slug=slug)
    except Invitation.DoesNotExist:
        return None, Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
    if invitation.couple_user != request.user and not is_admin(request):
        return None, Response({'detail': 'Akses ditolak.'}, status=status.HTTP_403_FORBIDDEN)
    return invitation, None


def _get_invitation_or_error(slug):
    try:
        invitation = Invitation.objects.get(slug=slug)
    except Invitation.DoesNotExist:
        return None, Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

    if not invitation.is_active:
        return None, Response({'detail': 'Undangan belum aktif.'}, status=status.HTTP_403_FORBIDDEN)

    if date.today() > invitation.expires_at:
        return None, Response({'detail': 'Undangan telah berakhir.'}, status=status.HTTP_403_FORBIDDEN)

    return invitation, None


def is_public(invitation):
    """Live and not past its expiry: guests may see it."""
    return invitation.is_active and date.today() <= invitation.expires_at


def _public_or_404(slug, request=None):
    """Invitation for guest-facing endpoints. Drafts and expired invitations
    look exactly like missing ones (404), except to their owner or the admin, so
    the editor's live preview still works."""
    invitation = Invitation.objects.filter(slug=slug).first()
    if invitation and (is_public(invitation) or (
        request is not None and request.user.is_authenticated
        and (is_admin(request) or invitation.couple_user_id == request.user.id)
    )):
        return invitation, None
    return None, Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)


class WishesPagination(PageNumberPagination):
    page_size = 20


class InvitationDetailView(generics.RetrieveAPIView):
    serializer_class = InvitationPublicSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def retrieve(self, request, slug=None, *args, **kwargs):
        invitation, error = _get_invitation_or_error(slug)
        if error:
            return error
        variant = request.query_params.get('variant')
        if not (variant and variant in copy.variants() and themes.is_demo_slug(slug)):
            variant = None
        key = payload_cache.payload_key(invitation.pk, request.get_host(), variant)
        data = cache.get(key)
        if data is None:
            data = self.get_serializer(invitation, context={'request': request}).data
            if variant:
                data = demo_in_variant(data, variant)
            cache.set(key, data, payload_cache.PAYLOAD_TTL)
        # Per guest, after the cache: a personal link (?g=<code>) sees its
        # group's events; others see the shared ones.
        guest = find_guest(invitation, request.query_params.get('g'))
        data = audience.for_guest(data, guest)
        if guest and guest.table:
            data['seat'] = guest.table
        if guest and invitation.usher_enabled:
            from .usher import window_open
            # Around the wedding days a personal link shows its QR for the ushers.
            data['checkin_qr'] = window_open(invitation)
        return Response(data)


CEREMONIES = {'akad', 'pemberkatan', 'sakramen'}


def demo_in_variant(data, variant):
    """A demo invitation shown in another copy variant, for the theme page's
    toggle. Only ever applied to demos: a couple's invitation keeps its own.
    The demo's own greeting/closing give way to the variant's defaults, and its
    ceremony events take the variant's ceremony types (akad -> pemberkatan)."""
    ceremony = next((t for t in copy.variant_meta(variant)['_defaultEvents'] if t in CEREMONIES), None)
    events = [
        {**e, 'event_type': ceremony} if ceremony and e['event_type'] in CEREMONIES else e
        for e in data['events']
    ]
    return {**data, 'copy_variant': variant, 'opening_text': '', 'closing_text': '', 'events': events}


class RSVPCreateView(generics.CreateAPIView):
    serializer_class = RSVPCreateSerializer
    permission_classes = [AllowAny]

    def create(self, request, slug=None, *args, **kwargs):
        # Guests can only post to public invitations; no owner exception here.
        invitation, error = _public_or_404(slug)
        if error:
            return error

        ip = client_ip(request)
        cache_key = f'rsvp_ip_{ip}_{slug}'
        count = cache.get(cache_key, 0)
        if count >= 5:
            return Response(
                {'detail': 'Terlalu banyak percobaan. Coba lagi dalam 1 jam.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Link to a pre-registered guest if they came via a personal link (?g=code).
        guest = None
        guest_code = (request.data.get('guest_code') or '').strip()
        if guest_code:
            guest = find_guest(invitation, guest_code)

        limit = (guest.max_pax if guest else None) or invitation.default_max_pax or MAX_PAX
        if data['attending'] and data.get('pax', 1) > limit:
            return Response({'pax': [f'Undangan ini untuk {limit} orang.']}, status=status.HTTP_400_BAD_REQUEST)
        data = {**data, **_event_choice(invitation, guest, data)}

        try:
            with transaction.atomic():
                rsvp, updated = self._upsert(invitation, guest, data)
        except IntegrityError:   # a concurrent first answer won the race; update it instead
            with transaction.atomic():
                rsvp, updated = self._upsert(invitation, guest, data)

        # add() + incr() is atomic in Redis, so concurrent posts can't both slip under the limit.
        cache.add(cache_key, 0, timeout=3600)
        cache.incr(cache_key)
        body = {**RSVPCreateSerializer(rsvp).data, 'updated': updated, 'wish_status': rsvp.wish_status}
        return Response(body, status=status.HTTP_200_OK if updated else status.HTTP_201_CREATED)

    @staticmethod
    def _upsert(invitation, guest, data):
        """One answer per guest: by guest code, else by WhatsApp number."""
        rows = RSVP.objects.select_for_update().filter(invitation=invitation)
        if guest:
            existing = rows.filter(guest=guest).first()
        else:
            norm = normalise_whatsapp(data.get('whatsapp', ''))
            existing = rows.filter(guest__isnull=True, whatsapp_norm=norm).first() if norm else None
        wishes = data.get('wishes', '')
        if existing:
            if not wishes.strip():
                # A guest re-answering (e.g. now not attending) usually leaves the
                # wish box empty; that keeps the earlier wish rather than erasing it.
                data = {k: v for k, v in data.items() if k != 'wishes'}
            elif wishes != existing.wishes:   # unchanged text keeps its moderation state
                existing.wish_status = moderation.status_for(invitation, wishes)
            for field, value in data.items():
                setattr(existing, field, value)
            existing.save()
            return existing, True
        rsvp = RSVP.objects.create(invitation=invitation, guest=guest, wish_status=moderation.status_for(invitation, wishes), **data)
        return rsvp, False


def _event_choice(invitation, guest, data):
    """The RSVP's `attending` and `event_ids` from the events the guest ticked:
    only events they see count; all of them is stored as null; none of them
    is a "tidak hadir"."""
    chosen = data.get('event_ids')
    if not data['attending'] or chosen is None:
        return {'event_ids': None}
    seen = [e.id for e in audience.visible_events(invitation.events.all(), guest)]
    picked = [i for i in seen if i in set(chosen)]
    if not picked:
        return {'attending': False, 'event_ids': None}
    return {'event_ids': None if picked == seen else picked}


GUEST_LOOKUPS_PER_SLUG_PER_HOUR = 600


class PublicGuestView(APIView):
    """What a personal link (/<slug>/<code>, legacy ?g=) needs: the guest's
    name from the couple's list and how many people the invitation is for.
    Nothing else about the guest list. Rate-limited per IP (DRF scope) and per
    invitation, so codes can't be enumerated to harvest guests' names."""
    permission_classes = [AllowAny]
    throttle_scope = 'guest_lookup'

    def get(self, request, slug, code):
        key = f'guest_lookup_{slug}'
        cache.add(key, 0, timeout=3600)
        if cache.incr(key) > GUEST_LOOKUPS_PER_SLUG_PER_HOUR:
            return Response({'detail': 'Terlalu banyak permintaan.'}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        invitation, error = _public_or_404(slug, request)
        if error:
            return error
        guest = find_guest(invitation, code)
        if not guest:
            return Response({'detail': 'Tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'code': guest.code, 'name': guest.name, 'max_pax': guest.max_pax or invitation.default_max_pax or MAX_PAX})


OPEN_REPEAT_SECONDS = 30 * 60


class GuestOpenView(APIView):
    """POST: the guest opened their personal link. Counted once per 30 minutes;
    crawlers (WhatsApp's preview fetch included) and the couple or staff are
    ignored. Always answers 204 for a valid code, so it reveals nothing."""
    permission_classes = [AllowAny]
    throttle_scope = 'guest_open'

    def post(self, request, slug, code):
        invitation, error = _public_or_404(slug)
        if error:
            return error
        guest = find_guest(invitation, code)
        if not guest:
            return Response({'detail': 'Tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        user = request.user
        own = user.is_authenticated and (is_admin(request) or invitation.couple_user_id == user.id)
        if own or is_crawler(request.META.get('HTTP_USER_AGENT')) or not has_feature(invitation, 'open_tracking'):
            return Response(status=status.HTTP_204_NO_CONTENT)
        # Keyed on the guest only (no IP): a repeat within the window is the same open.
        if cache.add(f'guest_open_{guest.pk}', 1, timeout=OPEN_REPEAT_SECONDS):
            now = timezone.now()
            Guest.objects.filter(pk=guest.pk).update(
                open_count=F('open_count') + 1, last_opened_at=now,
                first_opened_at=Coalesce('first_opened_at', Value(now)),
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class RSVPListView(generics.ListAPIView):
    serializer_class = RSVPSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return RSVP.objects.filter(invitation__slug=self.kwargs['slug']).select_related('guest')

    def list(self, request, slug=None, *args, **kwargs):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error

        queryset = self.get_queryset()
        events = list(invitation.events.all())
        serializer = RSVPSerializer(queryset, many=True, context={'request': request, 'events': events})

        attending = queryset.filter(attending=True)
        stats = {
            'total_hadir': attending.count(),
            'total_tidak_hadir': queryset.filter(attending=False).count(),
            'total_pax': sum(r.pax for r in attending),
            'wishes_pending': queryset.filter(wish_status='pending').exclude(wishes='').count(),
        }
        return Response({'rsvps': serializer.data, 'stats': stats,
                         'events': [_event_brief(e) for e in events]})


class RSVPCsvView(APIView):
    """Owner-only spreadsheet of the answers (see csv_export.py)."""
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error
        response = HttpResponse(csv_export.rsvps_csv(invitation), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="rsvp-{invitation.slug}.csv"'
        return response


class WishesListView(generics.ListAPIView):
    serializer_class = WishSerializer
    permission_classes = [AllowAny]
    pagination_class = WishesPagination

    def list(self, request, *args, **kwargs):
        self.invitation, error = _public_or_404(self.kwargs['slug'], request)
        if error:
            return error
        key = payload_cache.wishes_key(self.invitation.pk, request.query_params.get('page'))
        data = cache.get(key)
        if data is None:
            data = super().list(request, *args, **kwargs).data
            cache.set(key, data, payload_cache.WISHES_TTL)
        return Response(data)

    def get_queryset(self):
        return self.invitation.rsvps.exclude(wishes='').filter(wish_status='visible').order_by('-submitted_at', '-id')


class EventCalendarView(APIView):
    """One event as an .ics file (iPhone / Outlook "Simpan ke Kalender")."""
    permission_classes = [AllowAny]

    def get(self, request, slug, pk):
        invitation, error = _public_or_404(slug, request)
        if error:
            return error
        event = invitation.events.filter(pk=pk).first()
        user = request.user
        own = user.is_authenticated and (is_admin(request) or invitation.couple_user_id == user.id)
        if event and not own and not audience.sees(event, find_guest(invitation, request.query_params.get('g'))):
            event = None   # an event for other groups looks like a missing one
        if not event:
            return Response({'detail': 'Acara tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        body = ics.event_ics(event, invitation, host=request.get_host().split(':')[0], maps_url=maps.open_url(event))
        response = HttpResponse(body, content_type='text/calendar; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="{invitation.slug}-{event.pk}.ics"'
        return response


def _photobooth_invitation(slug, request):
    invitation, error = _public_or_404(slug, request)
    if error:
        return None, error
    if not photobooth.available(invitation.theme):
        return None, Response({'detail': 'Bingkai foto belum tersedia untuk tema ini.'},
                              status=status.HTTP_404_NOT_FOUND)
    return invitation, None


def _photobooth_access(request, invitation):
    """(frames allowed, a trial): Photobooth is an add-on (entitlements); the
    couple may always try it out, and the demos show it."""
    from .kamera import _is_owner
    owned = has_feature(invitation, 'photobooth')
    own = _is_owner(request, invitation)
    return owned or own, own and not owned


_NO_PHOTOBOOTH = {'detail': 'Photobooth tidak aktif untuk undangan ini.'}


def _private_file(path, content_type, filename=None):
    response = FileResponse(open(path, 'rb'), content_type=content_type,
                            as_attachment=bool(filename), filename=filename or '')
    response['Cache-Control'] = 'no-cache'
    response['X-Robots-Tag'] = 'noindex, nofollow'
    return response


class PhotoboothInfoView(APIView):
    """`/api/invitations/<slug>/photobooth/`: what the photobooth page needs (the
    layouts' windows, the couple's names, the theme's colours). Public once the
    invitation is; its owner can preview a draft. `photobooth` says whether the
    frames are on (the add-on, or the couple trying it: `trial`); the page also
    serves Kamera Tamu, so it answers without them."""
    permission_classes = [AllowAny]

    def get(self, request, slug):
        invitation, error = _photobooth_invitation(slug, request)
        if error:
            return error
        allowed, trial = _photobooth_access(request, invitation)
        return Response({**photobooth.page_info(invitation), 'photobooth': allowed, 'trial': trial})


class PhotoboothFrameView(APIView):
    """`/api/invitations/<slug>/photobooth.png?layout=<id>`: the transparent frame
    guests lay over their own photos in the browser (photobooth.py); `&thumb=1`
    gives a small WebP for the invitation's teaser."""
    permission_classes = [AllowAny]

    def get(self, request, slug):
        invitation, error = _photobooth_invitation(slug, request)
        if error:
            return error
        if not _photobooth_access(request, invitation)[0]:
            return Response(_NO_PHOTOBOOTH, status=status.HTTP_404_NOT_FOUND)
        data = photobooth.frame_data(invitation, request.query_params.get('layout', ''))
        digest = photobooth.data_hash(data)
        if request.query_params.get('thumb'):
            return _private_file(photobooth.ensure_thumbnail(invitation.slug, data, digest), 'image/webp')
        return _private_file(photobooth.ensure_rendered(invitation.slug, data, digest), 'image/png')


class PhotoboothCardView(APIView):
    """`/api/invitations/<slug>/photobooth-card.png?kind=photobooth|kamera`: a
    printable A6 card with a QR, for the couple to put on the tables. Each add-on
    has its own card and link (photobooth.card_url); with no kind, the old single
    card. Guests get it once the add-on is bought; the couple may always see it."""
    permission_classes = [AllowAny]

    def get(self, request, slug):
        invitation, error = _photobooth_invitation(slug, request)
        if error:
            return error
        from .kamera import _is_owner, tier
        kind = photobooth.card_kind(invitation, request.query_params.get('kind', ''))
        allowed = (_photobooth_access(request, invitation)[0] if kind == 'photobooth'
                   else tier(invitation) or _is_owner(request, invitation))
        if not allowed:
            return Response(_NO_PHOTOBOOTH, status=status.HTTP_404_NOT_FOUND)
        data = photobooth.card_data(invitation, kind)
        path = photobooth.ensure_card(invitation.slug, data, photobooth.data_hash(data))
        return _private_file(path, 'image/png', filename=f'{kind}-{invitation.slug}.png')


class MusicPresetListView(generics.ListAPIView):
    """Public list of preset background tracks for the editor."""
    serializer_class = MusicPresetSerializer
    permission_classes = [AllowAny]
    queryset = MusicPreset.objects.all()


class EventPresetListView(APIView):
    """Public: the event names the editor offers after the built-in types."""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response([p.name for p in EventPreset.objects.filter(is_active=True)])


class CouponValidateView(APIView):
    """Public: check a voucher code for the pricing page. GET ?code=. Answers
    what it takes off and the paid plans' prices with it, or the reason it
    can't be used (vouchers.py). A logged-in couple is checked as themselves
    (once per account)."""
    permission_classes = [AllowAny]
    throttle_scope = 'coupon'   # codes can't be guessed by brute force

    def get(self, request):
        try:
            coupon = vouchers.check(request.query_params.get('code'), user=request.user)
        except vouchers.VoucherError as exc:
            return Response({'valid': False, 'reason': str(exc)})
        return Response({'valid': True, **vouchers.public_data(coupon), 'prices': vouchers.prices(coupon)})


def _event_brief(event):
    """An event as the guest list shows it: for chips, filters and counts."""
    return {'id': event.id, 'event_type': event.event_type, 'title': event.title, 'start': event.start,
            'timezone': event.timezone, 'invited_only': audience.restricted(event), 'groups': event.groups}


def picked_events(invitation, ids, group, events=None):
    """Guest.event_ids for a list the couple picked (None or [] = no choice):
    this invitation's events only, None when it matches what the group gives.
    ValueError when none of the ids are this invitation's events."""
    if not ids:
        return None
    if not isinstance(ids, list) or not all(isinstance(i, int) for i in ids):
        raise ValueError('Pilihan acara tidak valid.')
    events = list(invitation.events.all()) if events is None else events
    known = {e.id for e in events}
    if not set(ids) & known:
        raise ValueError('Undang tamu ke minimal satu acara.')
    return audience.normalise_choice([i for i in ids if i in known], events, Guest(group=group))


class GuestBulkView(APIView):
    """POST {ids: [...], action, ...} on several guests at once (the guest
    list's selection bar):
    - events: {add: [event ids], remove: [event ids]}, other events unchanged.
      A guest who would be left with no event is skipped.
    - group: {group: "Keluarga"} ("" clears it).
    - delete."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error
        ids = request.data.get('ids')
        if not isinstance(ids, list) or not ids or not all(isinstance(i, int) for i in ids):
            return Response({'detail': 'Pilih tamu terlebih dahulu.'}, status=status.HTTP_400_BAD_REQUEST)
        guests = list(invitation.guests.filter(pk__in=ids))
        action = request.data.get('action')

        if action == 'delete':
            count = len(guests)
            invitation.guests.filter(pk__in=[g.pk for g in guests]).delete()
            return Response({'updated': count, 'skipped': []})

        if action == 'group':
            group = ' '.join(str(request.data.get('group') or '').split())[:100]
            invitation.guests.filter(pk__in=[g.pk for g in guests]).update(group=group)
            return Response({'updated': len(guests), 'skipped': []})

        if action == 'events':
            events = list(invitation.events.all())
            known = {e.id for e in events}
            add = {i for i in request.data.get('add') or [] if isinstance(i, int)} & known
            remove = {i for i in request.data.get('remove') or [] if isinstance(i, int)} & known
            updated, skipped = 0, []
            with transaction.atomic():
                for guest in guests:
                    seen = {e.id for e in audience.visible_events(events, guest)}
                    wanted = (seen | add) - remove
                    if not wanted:
                        skipped.append(guest.name)
                        continue
                    choice = audience.normalise_choice(wanted, events, guest)
                    if choice != guest.event_ids:
                        guest.event_ids = choice
                        guest.save(update_fields=['event_ids'])
                    updated += 1
            return Response({'updated': updated, 'skipped': skipped})

        return Response({'detail': 'Aksi tidak dikenal.'}, status=status.HTTP_400_BAD_REQUEST)


class GuestListCreateView(generics.ListCreateAPIView):
    """Owner-only guest list. Supports single create and bulk paste via `names`."""
    serializer_class = GuestSerializer
    permission_classes = [IsAuthenticated]

    def list(self, request, slug=None, *args, **kwargs):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error
        guests = invitation.guests.prefetch_related('rsvps')
        events = list(invitation.events.all())
        stats = {
            'total': guests.count(),
            'checked_in': guests.filter(checked_in=True).count(),
            'sent': guests.filter(sent_at__isnull=False).count(),
            'opened': guests.filter(first_opened_at__isnull=False).count(),
            'sent_not_opened': guests.filter(sent_at__isnull=False, first_opened_at__isnull=True).count(),
            'responded': guests.filter(rsvps__isnull=False).distinct().count(),
            # Sent the invitation but no answer yet: the reminder queue.
            'awaiting_reply': guests.filter(sent_at__isnull=False, rsvps__isnull=True).count(),
            'reminded': guests.filter(reminded_at__isnull=False).count(),
        }
        return Response({
            'guests': GuestSerializer(guests, many=True, context={'events': events}).data,
            'events': [_event_brief(e) for e in events],
            'stats': stats,
        })

    def create(self, request, slug=None, *args, **kwargs):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error

        names_raw = request.data.get('names')
        if names_raw:
            if isinstance(names_raw, str):
                names = [n.strip() for n in names_raw.splitlines() if n.strip()]
            else:
                names = [str(n).strip() for n in names_raw if str(n).strip()]
            group = ' '.join(str(request.data.get('group') or '').split())[:100]
            try:
                event_ids = picked_events(invitation, request.data.get('event_ids'), group)
            except ValueError as exc:
                return Response({'event_ids': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)
            created = [Guest.objects.create(invitation=invitation, name=n[:200], group=group, event_ids=event_ids) for n in names]
            return Response(GuestSerializer(created, many=True).data, status=status.HTTP_201_CREATED)

        serializer = self.get_serializer(data=request.data, context={**self.get_serializer_context(), 'invitation': invitation})
        serializer.is_valid(raise_exception=True)
        guest = serializer.save(invitation=invitation)
        return Response(GuestSerializer(guest).data, status=status.HTTP_201_CREATED)


class GuestImportView(APIView):
    """POST {rows: [{name, whatsapp, group, max_pax}]} from the dashboard's
    paste/CSV import. Rows that are blank, have an invalid number, or repeat a
    number or name already on the list are skipped and reported."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        invitation, error = _owner_or_error(request, slug)
        if error:
            return error
        if not has_feature(invitation, 'guest_import'):
            return Response({'detail': 'Fitur impor tamu tidak tersedia untuk paket ini.'}, status=status.HTTP_403_FORBIDDEN)
        rows = request.data.get('rows')
        if not isinstance(rows, list) or not rows:
            return Response({'detail': 'Tidak ada baris untuk diimpor.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(rows) > guest_import.MAX_ROWS:
            return Response({'detail': f'Maksimal {guest_import.MAX_ROWS} tamu sekali impor.'},
                            status=status.HTTP_400_BAD_REQUEST)
        event_ids = request.data.get('event_ids') or None
        if event_ids is not None:
            known = set(invitation.events.values_list('id', flat=True))
            if not isinstance(event_ids, list) or not {i for i in event_ids if isinstance(i, int)} & known:
                return Response({'detail': 'Undang tamu ke minimal satu acara.'}, status=status.HTTP_400_BAD_REQUEST)
            event_ids = [i for i in event_ids if isinstance(i, int) and i in known]
        created, skipped = guest_import.import_guests(invitation, rows, event_ids)
        if created:
            activity.record('guests_imported', invitation, request.user, count=len(created))
        return Response({'created': len(created), 'skipped': skipped}, status=status.HTTP_201_CREATED)


class GuestDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Owner-only guest edit / check-in toggle / delete. Non-owners get 404 via queryset scoping."""
    serializer_class = GuestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Guest.objects.filter(invitation__slug=self.kwargs['slug'])
        user = self.request.user
        if not is_admin(self.request):
            qs = qs.filter(invitation__couple_user=user)
        return qs
