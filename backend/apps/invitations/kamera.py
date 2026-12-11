"""Kamera Tamu: a disposable camera for the guests (add-ons kamera-tamu-5 / -10).

Guests open /<slug>/photobooth (the QR card on the tables) and take up to a
roll of photos each on their own phone. The phone adds the film look, then
uploads the photo and a thumbnail straight to storage through signed links
(kamera_storage.py): this server only signs and counts. Only the couple ever
sees them: as they arrive (Invitation.kamera_reveal 'now', the default) or,
like film, from 07:00 the morning after the last event ('morning'). They are
deleted KEEP_DAYS after that morning (purge_expired).

- Before the camera opens, the guest gives a name and a message for the couple
  (KameraGuest, one per phone): the album shows who took each photo.

- The camera is open on the wedding day itself: from 00:00 on the day of the
  first ceremony or reception (WEDDING_TYPES, plus the event the couple marked
  as the main one) until 06:00 the morning after the last; pre-wedding events
  such as a pengajian, and a later ngunduh mantu, don't open it. In the events'
  own time zones.
- The roll is counted per phone (a random id the phone keeps; a hash of it is
  stored), the cap per wedding. Clearing the browser gives a fresh roll: the
  cap is the real limit.
- The couple (signed in) may try it at any time, bought or not: their shots are
  tests, shown at once and not counted (TEST_ROLL per phone).
- A rehearsal (gladi): staff may open the camera to guests before the real window
  (Invitation.kamera_rehearsal_from, the backoffice). Until the window opens, guests'
  shots are tests too: a full roll per phone, not counted toward the roll or the cap,
  kept out of the album. Every test shot is deleted once the real window closes.
- Demo invitations show the camera but upload nothing.
- Production without R2 configured: off (kamera_storage.available())."""
import io
import re
import uuid
from datetime import datetime, time, timedelta
from hashlib import sha256
from zoneinfo import ZoneInfo

from django.http import FileResponse, Http404, HttpResponse
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import kamera_storage as storage, themes
from .admin_access import is_admin
from .editor_views import _owned
from .entitlements import has_feature
from .models import Invitation, KameraGuest, KameraShot
from .throttling import ClientIPScopedRateThrottle

TIERS = {   # add-on slug -> photos per phone, photos per wedding
    'kamera-tamu-5': {'roll': 5, 'cap': 750},
    'kamera-tamu-10': {'roll': 10, 'cap': 1500},
    'kamera-tamu-24': {'roll': 24, 'cap': 2500},   # off sale since December 2026, honoured if bought
}
# The events that make the wedding day; any other opens the camera only if the
# couple marked it as the main event (or they have none of these).
WEDDING_TYPES = {'akad', 'pemberkatan', 'sakramen', 'resepsi'}
DEMO_ROLL = 10
TEST_ROLL = 10
KEEP_DAYS = 60
CLOSE_AT = time(6, 0)       # the morning after the last event
REVEAL_AT = time(7, 0)
PENDING_TTL = timedelta(hours=2)   # an upload never confirmed: settled by the purge
SETTLE_AFTER = timedelta(minutes=20)   # past the upload link's life: the files are there or never will be
SETTLE_BATCH = 50
MAX_PHOTO = 3 * 1024 * 1024
MAX_THUMB = 300 * 1024
PAGE = 200
DEVICE = re.compile(r'^[A-Za-z0-9-]{16,64}$')
NAME_MAX = 60
MESSAGE_MAX = 300


def tier(invitation):
    """{'roll', 'cap'} of the best Kamera Tamu add-on the couple owns, or None."""
    owned = [TIERS[a] for a in (invitation.addons or []) if a in TIERS]
    return max(owned, key=lambda t: t['roll']) if owned else None


def _wedding_events(invitation):
    events = list(invitation.events.all())
    main = [e for e in events if e.event_type in WEDDING_TYPES or e.is_primary]
    return main or events


def schedule(invitation):
    """(opens, closes, reveal, delete) as aware datetimes. With the reveal
    'now' the couple sees the photos from the moment the camera opens."""
    events = _wedding_events(invitation)
    if events:
        first = min(events, key=lambda e: e.start)
        last = max(events, key=lambda e: e.end or e.start)
        first_tz, last_tz = ZoneInfo(first.timezone), ZoneInfo(last.timezone)
        first_day = first.start.astimezone(first_tz).date()
        last_day = (last.end or last.start).astimezone(last_tz).date()
    else:
        first_tz = last_tz = ZoneInfo('Asia/Jakarta')
        first_day = last_day = invitation.wedding_date
    morning = last_day + timedelta(days=1)
    opens = datetime.combine(first_day, time(0, 0), first_tz)
    closes = datetime.combine(morning, CLOSE_AT, last_tz)
    developed = datetime.combine(morning, REVEAL_AT, last_tz)
    reveal = opens if invitation.kamera_reveal == 'now' else developed
    return opens, closes, reveal, developed + timedelta(days=KEEP_DAYS)


def zone(invitation):
    """The time zone the times are shown in: the last event's (where the reveal happens)."""
    events = _wedding_events(invitation)
    return max(events, key=lambda e: e.end or e.start).timezone if events else 'Asia/Jakarta'


def _is_owner(request, invitation):
    return request.user.is_authenticated and (invitation.couple_user_id == request.user.id or is_admin(request))


def mode(request, invitation):
    """'test' for the couple, 'demo' on a theme's demo, 'rehearsal' for guests while staff
    have it open before the real window, 'live' with the add-on, else None."""
    if _is_owner(request, invitation):
        return 'test' if storage.available() else None
    if themes.is_demo_slug(invitation.slug):
        return 'demo'
    if tier(invitation) and storage.available() and invitation.is_active:
        return 'rehearsal' if in_rehearsal(invitation) else 'live'
    return None


def in_rehearsal(invitation, now=None):
    """Staff opened the camera early and the real window hasn't opened yet."""
    start = invitation.kamera_rehearsal_from
    if not start:
        return False
    now = now or timezone.now()
    return start <= now < schedule(invitation)[0]


TESTING = ('test', 'rehearsal')


def _device(raw, invitation):
    raw = (raw or '').strip()
    if not DEVICE.match(raw):
        return None
    return sha256(f'{invitation.pk}:{raw}'.encode()).hexdigest()[:32]


def _roll(kind, invitation):
    live = (tier(invitation) or {}).get('roll', 0)
    # A rehearsal gives each phone the wedding's own roll, so it plays like the day.
    return {'live': live, 'rehearsal': live or TEST_ROLL, 'test': TEST_ROLL, 'demo': DEMO_ROLL}.get(kind, 0)


def _used(invitation, device, test):
    return KameraShot.objects.filter(invitation=invitation, device=device, test=test).count()


def status_for(request, invitation, raw_device):
    kind = mode(request, invitation)
    if not kind:
        return {'enabled': False}
    opens, closes, reveal, _ = schedule(invitation)
    now = timezone.now()
    roll = _roll(kind, invitation)
    device = _device(raw_device, invitation)
    used = _used(invitation, device, kind in TESTING) if device and kind != 'demo' else 0
    guest = KameraGuest.objects.filter(invitation=invitation, device=device).first() if device and kind != 'demo' else None
    return {
        'enabled': True, 'mode': kind, 'roll': roll, 'used': used, 'left': max(roll - used, 0),
        'rehearsal': kind == 'rehearsal',
        # The couple's try-outs and the demo work any time.
        'open': kind != 'live' or opens <= now < closes,
        'opens_at': opens, 'closes_at': closes, 'reveal_at': reveal, 'timezone': zone(invitation),
        'instant': invitation.kamera_reveal == 'now',
        # This phone's own entry, to fill the form again.
        'name': guest.name if guest else '', 'message': guest.message if guest else '',
    }


# ---- the guests' camera ------------------------------------------------------

class KameraThrottle(ClientIPScopedRateThrottle):
    """Guests share one IP on the venue's Wi-Fi, and on mobile data behind the
    carrier's NAT: generous enough that a whole wedding's roll fits through one
    address (a photo costs two calls; the biggest cap is 2,500). The roll per
    phone and the cap per wedding are the real limits."""
    scope = 'kamera'

    def get_rate(self):
        return '6000/hour'


def _invitation(slug, request):
    inv = Invitation.objects.filter(slug=slug).first()
    if not inv or not mode(request, inv):
        return None
    return inv


class KameraStatusView(APIView):
    """GET /api/invitations/<slug>/kamera/?device=<id>: what this phone may do."""
    permission_classes = [AllowAny]

    def get(self, request, slug):
        inv = Invitation.objects.filter(slug=slug).first()
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(status_for(request, inv, request.query_params.get('device')))


class KameraGuestView(APIView):
    """POST /api/invitations/<slug>/kamera/guest/ {device, name, message}: the
    photographer behind this phone. Required before its first photo; may be
    changed any time."""
    permission_classes = [AllowAny]
    throttle_classes = [KameraThrottle]

    def post(self, request, slug):
        inv = _invitation(slug, request)
        if not inv:
            return Response({'detail': 'Kamera Tamu tidak aktif.'}, status=status.HTTP_404_NOT_FOUND)
        if mode(request, inv) == 'demo':
            return Response({'detail': 'Ini undangan contoh: tidak disimpan.'}, status=status.HTTP_403_FORBIDDEN)
        device = _device(request.data.get('device'), inv)
        name = ' '.join(str(request.data.get('name') or '').split())
        message = str(request.data.get('message') or '').strip()
        if not device:
            return Response({'detail': 'HP tidak dikenali.'}, status=status.HTTP_400_BAD_REQUEST)
        if not name or len(name) > NAME_MAX:
            return Response({'detail': f'Isi nama Anda (maksimal {NAME_MAX} huruf).', 'field': 'name'},
                            status=status.HTTP_400_BAD_REQUEST)
        if not message or len(message) > MESSAGE_MAX:
            return Response({'detail': f'Tulis ucapan untuk mempelai (maksimal {MESSAGE_MAX} huruf).', 'field': 'message'},
                            status=status.HTTP_400_BAD_REQUEST)
        KameraGuest.objects.update_or_create(invitation=inv, device=device, defaults={'name': name, 'message': message})
        return Response({'name': name, 'message': message})


class KameraShotCreateView(APIView):
    """POST /api/invitations/<slug>/kamera/shots/ {device, size, thumb_size}:
    claims a frame of this phone's roll and returns where to upload it."""
    permission_classes = [AllowAny]
    throttle_classes = [KameraThrottle]

    def post(self, request, slug):
        inv = _invitation(slug, request)
        if not inv:
            return Response({'detail': 'Kamera Tamu tidak aktif.'}, status=status.HTTP_404_NOT_FOUND)
        kind = mode(request, inv)
        if kind == 'demo':
            return Response({'detail': 'Ini undangan contoh: foto tidak dikirim.'}, status=status.HTTP_403_FORBIDDEN)
        device = _device(request.data.get('device'), inv)
        try:
            size, thumb_size = int(request.data.get('size')), int(request.data.get('thumb_size'))
        except (TypeError, ValueError):
            size = thumb_size = 0
        if not device or not (1024 <= size <= MAX_PHOTO) or not (256 <= thumb_size <= MAX_THUMB):
            return Response({'detail': 'Foto tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)
        state = status_for(request, inv, request.data.get('device'))
        if not state['open']:
            return Response({'detail': 'Kamera Tamu sedang tutup.', 'code': 'closed'}, status=status.HTTP_403_FORBIDDEN)
        if not KameraGuest.objects.filter(invitation=inv, device=device).exists():
            return Response({'detail': 'Isi nama dan ucapan dulu.', 'code': 'name'}, status=status.HTTP_403_FORBIDDEN)
        if state['left'] <= 0:
            return Response({'detail': 'Jatah foto di HP ini sudah habis.', 'code': 'roll'}, status=status.HTTP_403_FORBIDDEN)
        if kind == 'live' and KameraShot.objects.filter(invitation=inv, test=False).count() >= tier(inv)['cap']:
            return Response({'detail': 'Album sudah penuh.', 'code': 'full'}, status=status.HTTP_403_FORBIDDEN)
        shot = KameraShot.objects.create(invitation=inv, device=device, test=kind in TESTING, size=size,
                                         key=f'kamera/{inv.pk}/{uuid.uuid4().hex}.jpg')
        return Response({
            'id': shot.pk,
            'photo': storage.upload_link(shot.key, size),
            'thumb': storage.upload_link(shot.thumb_key, thumb_size),
            'left': state['left'] - 1,
        }, status=status.HTTP_201_CREATED)


def _looks_like_jpeg(data):
    try:
        with Image.open(io.BytesIO(data)) as im:
            im.verify()
            return im.format == 'JPEG'
    except Exception:
        return False


class KameraShotDoneView(APIView):
    """POST /api/invitations/<slug>/kamera/shots/<id>/done/ {device}: the phone
    has uploaded both files; checked and kept."""
    permission_classes = [AllowAny]
    throttle_classes = [KameraThrottle]

    def post(self, request, slug, shot_id):
        inv = _invitation(slug, request)
        device = _device(request.data.get('device'), inv) if inv else None
        shot = KameraShot.objects.filter(pk=shot_id, invitation=inv, device=device).first() if device else None
        if not shot:
            return Response({'detail': 'Foto tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if not shot.ready:
            if not _arrived(shot):
                shot.delete()
                return Response({'detail': 'Foto gagal terkirim. Coba lagi.'}, status=status.HTTP_400_BAD_REQUEST)
            shot.ready = True
            shot.save(update_fields=['ready'])
        return Response({'ok': True})


# ---- local storage stand-in (development and tests only) ---------------------

class KameraLocalFileView(APIView):
    """/api/kamera-local/<token>/: PUT and GET for kamera_storage's local mode.
    The token is signed and names one key and one operation."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def _payload(self, token, op, max_age):
        if storage.r2_configured() or not storage.available():
            raise Http404
        try:
            payload = storage.read_local_token(token, max_age)
        except Exception:
            raise Http404
        if payload.get('op') != op:
            raise Http404
        return payload

    def put(self, request, token):
        payload = self._payload(token, 'put', storage.UPLOAD_TTL)
        data = request.body
        if len(data) != payload['len'] or request.content_type != payload['ct']:
            return HttpResponse(status=400)
        storage.write_local(payload['k'], data)
        return HttpResponse(status=200)

    def get(self, request, token):
        payload = self._payload(token, 'get', storage.VIEW_TTL)
        path = storage._local_path(payload['k'])
        if not path.is_file():
            raise Http404
        return FileResponse(open(path, 'rb'), content_type='image/jpeg')


# ---- the couple's album ------------------------------------------------------

def _photo(shot, people):
    """One photo for the couple's album, with who took it and their message
    (`people`: device → KameraGuest)."""
    guest = people.get(shot.device)
    return {'id': shot.pk, 'thumb': storage.view_link(shot.thumb_key), 'photo': storage.view_link(shot.key),
            'taken_at': shot.created_at, 'test': shot.test,
            'by': guest.name if guest else '', 'message': guest.message if guest else ''}


class KameraAlbumView(APIView):
    """GET /api/my/invitations/<slug>/kamera/?offset=: the couple's album. Guests'
    photos and messages only from the reveal on; the couple's own tests at once.
    PATCH {reveal: 'now' | 'morning'}: when the guests' photos show."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        reveal = request.data.get('reveal')
        if reveal not in dict(Invitation.KAMERA_REVEAL_CHOICES):
            return Response({'detail': 'Pilihan tidak dikenal.'}, status=status.HTTP_400_BAD_REQUEST)
        inv.kamera_reveal = reveal
        inv.save(update_fields=['kamera_reveal'])
        return self.get(request, slug)

    def get(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        opens, closes, reveal, delete_at = schedule(inv)
        now = timezone.now()
        # Photos whose phone lost its signal before confirming: shown without waiting for the nightly purge.
        settle(inv.kamera_shots.filter(ready=False, created_at__lt=now - SETTLE_AFTER)[:SETTLE_BATCH])
        ready = KameraShot.objects.filter(invitation=inv, ready=True)
        guests = ready.filter(test=False)
        revealed = now >= reveal
        try:
            offset = max(int(request.query_params.get('offset', 0)), 0)
        except ValueError:
            offset = 0
        page = list(guests[offset:offset + PAGE]) if revealed else []
        owned = tier(inv)
        people = list(inv.kamera_guests.all())
        by_device = {g.device: g for g in people}
        counts = {}
        for device in guests.values_list('device', flat=True):
            counts[device] = counts.get(device, 0) + 1
        # The guests' messages, with the photos (a test phone's is the couple's own).
        shown = [g for g in people if counts.get(g.device)] if revealed else []
        return Response({
            'available': storage.available(),
            'tier': owned,
            'photobooth': has_feature(inv, 'photobooth'),
            'requested': any(a in TIERS for a in (inv.requested_addons or [])),
            'opens_at': opens, 'closes_at': closes, 'reveal_at': reveal, 'delete_at': delete_at, 'timezone': zone(inv),
            'open': opens <= now < closes, 'revealed': revealed,
            'count': guests.count(), 'phones': guests.values('device').distinct().count(),
            'reveal': inv.kamera_reveal,
            'photos': [_photo(s, by_device) for s in page],
            'next_offset': offset + PAGE if revealed and guests.count() > offset + PAGE else None,
            'tests': [_photo(s, by_device) for s in ready.filter(test=True)],
            'guests': [{'name': g.name, 'message': g.message, 'photos': counts[g.device]} for g in shown],
        })


class KameraAlbumShotView(APIView):
    """DELETE /api/my/invitations/<slug>/kamera/<id>/: the couple removes a photo."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, slug, shot_id):
        inv = _owned(request, slug)
        shot = KameraShot.objects.filter(pk=shot_id, invitation=inv).first() if inv else None
        if not shot:
            return Response({'detail': 'Foto tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        shot.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---- retention (purge_expired) -----------------------------------------------

def _arrived(shot):
    """Both files are in storage, whole: the phone uploaded them, whatever
    happened to its confirmation."""
    if storage.size(shot.key) != shot.size:
        return False
    thumb = storage.read(shot.thumb_key, MAX_THUMB)
    return bool(thumb) and _looks_like_jpeg(thumb)


def settle(shots):
    """Uploads never confirmed: kept if their files arrived (the phone lost its
    signal after uploading), else dropped. Returns (rescued, dropped)."""
    rescued = dropped = 0
    for shot in shots:
        if _arrived(shot):
            shot.ready = True
            shot.save(update_fields=['ready'])
            rescued += 1
        else:
            shot.delete()
            dropped += 1
    return rescued, dropped


def purge(now=None):
    """Settle uploads never confirmed, and delete albums KEEP_DAYS after the
    morning after the wedding. Returns counts."""
    now = now or timezone.now()
    rescued, unfinished = settle(KameraShot.objects.filter(ready=False, created_at__lt=now - PENDING_TTL).iterator())
    expired = 0
    with_data = Invitation.objects.filter(kamera_shots__isnull=False) | Invitation.objects.filter(kamera_guests__isnull=False)
    tests = 0
    for inv in with_data.distinct().prefetch_related('events'):
        opens, closes, _, delete_at = schedule(inv)
        if now >= closes and now < delete_at:
            # The day is over: the couple's and the rehearsal's test shots go.
            for shot in inv.kamera_shots.filter(test=True).iterator():
                shot.delete()
                tests += 1
        if now >= delete_at:
            for shot in inv.kamera_shots.all().iterator():
                shot.delete()
                expired += 1
            inv.kamera_guests.all().delete()   # the names and messages go with the photos
    return {'kamera_unfinished': unfinished, 'kamera_rescued': rescued, 'kamera_expired': expired, 'kamera_tests': tests}
