"""Authenticated, owner-scoped editor API. A couple may own several invitations;
every endpoint is scoped to {slug} and verifies the requester owns it (or is staff).
is_active/watermark/tier remain admin-controlled (the paywall)."""
import re
from . import activity, export, funnel, vouchers
from apps.auth_api.cookies import recently_authenticated
from django.http import FileResponse
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.core.cache import cache
from django.db import transaction
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated

from .admin_access import is_admin
from .models import Invitation, Couple, Event, Story, Photo, BankAccount, CoupleProfile, MusicPreset, Plan, RSVP, AddOn
from .serializers import (
    EditorInvitationSerializer,
    InvitationListSerializer,
    InvitationSettingsSerializer,
    InvitationCreateSerializer,
    CoupleWriteSerializer,
    EventWriteSerializer,
    StoryWriteSerializer,
    PhotoWriteSerializer,
    BankAccountWriteSerializer,
    OwnerWishSerializer,
)


def _owned(request, slug):
    """The invitation with this slug if the user owns it, else None. The owner of
    Vowvella, signed in through the backoffice, may open any (admin_access); a
    change they make to a couple's invitation is recorded in the activity feed."""
    qs = Invitation.objects.filter(slug=slug)
    admin = is_admin(request)
    if not admin:
        qs = qs.filter(couple_user=request.user)
    inv = qs.first()
    if (inv and admin and inv.couple_user_id != request.user.id and request.method not in ('GET', 'HEAD', 'OPTIONS')
            and cache.add(f'admin_edit_{request.user.pk}_{inv.pk}', 1, timeout=30 * 60)):   # once per sitting, not per autosave
        activity.record('staff_action', inv, request.user, actor='staff', action='Admin mengubah undangan pasangan')
    return inv


class MyInvitationsView(APIView):
    """GET the couple's invitations; POST to create a new draft."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = CoupleProfile.objects.get_or_create(user=request.user)
        if is_admin(request):
            qs = Invitation.objects.all()
            max_invitations = max(qs.count(), 1)
        else:
            qs = Invitation.objects.filter(couple_user=request.user)
            max_invitations = profile.max_invitations
        data = InvitationListSerializer(qs.order_by('-created_at'), many=True, context={'request': request}).data
        return Response({'invitations': data, 'max_invitations': max_invitations})

    def post(self, request):
        profile, _ = CoupleProfile.objects.get_or_create(user=request.user)
        if not is_admin(request) and request.user.invitations.count() >= profile.max_invitations:
            return Response(
                {'detail': 'Batas undangan tercapai. Tambah Undangan Kedua lewat admin untuk membuat satu lagi.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = InvitationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        names = {k: serializer.validated_data.pop(k) for k in ('bride_name', 'groom_name', 'groom_first')
                 if k in serializer.validated_data}
        inv = serializer.save(couple_user=request.user, is_active=False)
        funnel.record('onboarded', funnel.clean_utm(request.data))
        activity.record('invitation_created', inv, request.user, theme=inv.theme)
        Couple.objects.get_or_create(
            invitation=inv,
            defaults={'bride_name': names.get('bride_name', '').strip(), 'bride_parents': '',
                      'groom_name': names.get('groom_name', '').strip(), 'groom_parents': '',
                      'groom_first': bool(names.get('groom_first'))},
        )
        return Response(EditorInvitationSerializer(inv, context={'request': request}).data, status=status.HTTP_201_CREATED)


class MyInvitationDetailView(APIView):
    """GET full invitation, PATCH settings, DELETE the draft."""
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(EditorInvitationSerializer(inv, context={'request': request}).data)

    def patch(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = InvitationSettingsSerializer(inv, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        old_theme = inv.theme
        serializer.save()
        if inv.theme != old_theme:
            activity.record('theme_changed', inv, request.user, old=old_theme, new=inv.theme)
        # Uploading a custom track supersedes any chosen preset.
        if 'music_file' in request.FILES:
            inv.music_preset = None
            inv.save(update_fields=['music_preset'])
        return Response(EditorInvitationSerializer(inv, context={'request': request}).data)

    def delete(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        # Live or paid-for invitations can only be removed by staff in the admin,
        # so a mis-click can't wipe RSVPs or an order the couple paid for.
        if inv.is_active or inv.tier != 'free':
            return Response(
                {'detail': 'Undangan yang sudah aktif atau dibayar tidak bisa dihapus. Hubungi admin.'},
                status=status.HTTP_409_CONFLICT,
            )
        inv.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MusicPresetSelectView(APIView):
    """Owner picks (or clears) a preset background track."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        preset_id = request.data.get('preset_id')
        if preset_id:
            preset = MusicPreset.objects.filter(pk=preset_id).first()
            if not preset:
                return Response({'detail': 'Preset tidak ditemukan.'}, status=status.HTTP_400_BAD_REQUEST)
            inv.music_preset = preset
            inv.music_file = None  # preset and upload are mutually exclusive
        else:
            inv.music_preset = None
        inv.save(update_fields=['music_preset', 'music_file'])
        return Response(EditorInvitationSerializer(inv, context={'request': request}).data)

    def delete(self, request, slug):
        """Remove all background music: the chosen preset and any uploaded track."""
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        inv.music_preset = None
        if inv.music_file:
            inv.music_file.delete(save=False)
        inv.music_file = None
        inv.save(update_fields=['music_preset', 'music_file'])
        return Response(EditorInvitationSerializer(inv, context={'request': request}).data)


def _requested_addons(request, inv):
    """Valid add-on slugs from the request that the invitation doesn't own yet."""
    raw = request.data.get('addons') or []
    wanted = set(raw) if isinstance(raw, list) else set()
    return [a.slug for a in AddOn.objects.filter(is_active=True) if a.slug in wanted and a.slug not in (inv.addons or [])]


def _tell_admin(request, inv, subject, lines):
    """Email the admin a request; the backoffice Aktivasi page has it too."""
    couple = getattr(inv, 'couple', None)
    names = ' & '.join(couple.ordered_names()) if couple else inv.slug
    profile = getattr(request.user, 'profile', None)
    wa = profile.whatsapp if profile else ''
    send_mail(
        f'{subject}: {inv.slug}',
        f"Undangan '{inv.slug}' ({names}).\n\n"
        f"Akun    : {request.user.username}\n"
        f"WhatsApp: {wa or '(belum diisi)'}\n"
        f"Email   : {request.user.email or '(kosong)'}\n"
        + ''.join(f"{label:<8}: {value}\n" for label, value in lines)
        + "\nCek pembayaran, lalu konfirmasi di backoffice → Aktivasi (nomor WhatsApp bisa diklik di sana).",
        settings.DEFAULT_FROM_EMAIL,
        [settings.ADMIN_EMAIL],
        fail_silently=True,
    )


def _addon_names(slugs):
    names = dict(AddOn.objects.filter(slug__in=slugs).values_list('slug', 'name'))
    return ', '.join(names.get(s, s) for s in slugs) or '-'


class SealSeenView(APIView):
    """POST: the couple has seen the going-live seal; it won't play again on another device."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if inv.is_active and not inv.sealed_at:
            inv.sealed_at = timezone.now()
            inv.save(update_fields=['sealed_at'])
        return Response({'sealed_at': inv.sealed_at})


class RequestActivationView(APIView):
    """POST {plan?, addons?}: "Saya sudah bayar" on the publish card."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if inv.is_active:
            return Response({'detail': 'Undangan sudah aktif.'}, status=status.HTTP_400_BAD_REQUEST)
        addons = _requested_addons(request, inv)
        inv.activation_requested = True
        inv.activation_requested_at = timezone.now()
        inv.requested_addons = addons
        inv.save(update_fields=['activation_requested', 'activation_requested_at', 'requested_addons'])
        use = vouchers.current(inv)
        # The plan the couple says they paid for, from the publish card.
        plan = Plan.objects.filter(slug=request.data.get('plan'), price__gt=0, is_active=True).first()
        activity.record('activation_requested', inv, request.user, tier=inv.tier,
                        **({'plan': plan.slug} if plan else {}),
                        **({'addons': addons} if addons else {}),
                        **({'voucher': use.coupon.code} if use else {}))
        _tell_admin(request, inv, '[Aktivasi] Permintaan aktivasi', [
            ('Paket', plan.name if plan else '-'),
            ('Tambahan', _addon_names(addons)),
            ('Voucher', use.coupon.code + ' (' + use.coupon.label() + ')' if use else '-'),
        ])
        return Response({'activation_requested': True, 'requested_addons': addons})


class RequestAddonsView(APIView):
    """POST {addons}: a live invitation asks for add-ons ("Tambahan" card)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if not inv.is_active:
            return Response({'detail': 'Aktifkan undangan dulu; tambahan bisa dipilih di kartu Publikasikan.'},
                            status=status.HTTP_400_BAD_REQUEST)
        addons = _requested_addons(request, inv)
        if not addons:
            return Response({'detail': 'Pilih tambahan yang ingin dibeli.'}, status=status.HTTP_400_BAD_REQUEST)
        inv.requested_addons = addons
        inv.save(update_fields=['requested_addons'])
        activity.record('addons_requested', inv, request.user, addons=addons)
        _tell_admin(request, inv, '[Tambahan] Permintaan tambahan', [('Tambahan', _addon_names(addons))])
        return Response({'requested_addons': addons})


def voucher_state(inv):
    """The invitation's voucher and the paid plans' prices with it."""
    use = vouchers.current(inv)
    return {'voucher': vouchers.public_data(use.coupon) if use else None,
            'prices': vouchers.prices(use.coupon if use else None)}


class MyVoucherView(APIView):
    """GET the invitation's voucher; POST {code} to use one (pasted from a
    promo); DELETE to remove it. Only before the invitation is live."""
    permission_classes = [IsAuthenticated]
    throttle_scope = 'coupon'

    def get_throttles(self):
        return super().get_throttles() if self.request.method == 'POST' else []

    def _inv(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            raise NotFound('Undangan tidak ditemukan.')
        return inv

    def get(self, request, slug):
        return Response(voucher_state(self._inv(request, slug)))

    def post(self, request, slug):
        inv = self._inv(request, slug)
        if inv.is_active:
            return Response({'detail': 'Undangan sudah aktif; voucher dipakai sebelum pembayaran.'},
                            status=status.HTTP_409_CONFLICT)
        try:
            vouchers.claim(inv, request.data.get('code'), inv.couple_user)
        except vouchers.VoucherError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(voucher_state(inv))

    def delete(self, request, slug):
        inv = self._inv(request, slug)
        if not inv.is_active:
            vouchers.release_claim(inv)
        return Response(voucher_state(inv))


class ActivateView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = 'activate'

    def post(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if inv.is_active:
            return Response({'is_active': True})
        code = (request.data.get('code') or '').strip()
        if not inv.activation_code or code.upper() != inv.activation_code.strip().upper():
            return Response({'detail': 'Kode aktivasi tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)
        inv.is_active = True
        inv.save(update_fields=['is_active'])
        activity.record('activated', inv, request.user, tier=inv.tier)
        return Response({'is_active': True})


class SlugCheckView(APIView):
    """Is an address free? Public: the start wizard checks it before the account
    exists (throttled per client IP; it reveals only what /<slug> would)."""
    permission_classes = [AllowAny]
    throttle_scope = 'slug_check'

    def get(self, request):
        slug = (request.query_params.get('slug') or '').strip().lower()
        valid = bool(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug))
        from .share_views import is_reserved_slug   # the site's own first path segments
        available = valid and not is_reserved_slug(slug) and not Invitation.objects.filter(slug=slug).exists()
        return Response({'slug': slug, 'valid': valid, 'available': available})


class MyCoupleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        couple, _ = Couple.objects.get_or_create(invitation=inv)
        return Response(CoupleWriteSerializer(couple, context={'request': request}).data)

    def put(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        couple, _ = Couple.objects.get_or_create(invitation=inv)
        serializer = CoupleWriteSerializer(couple, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class _OwnInvitationOnly:
    """Answer 404 before anything else (listing, validating an upload) when
    the invitation isn't the caller's: a stranger can't tell it exists."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _owned(request, kwargs['slug']):
            raise NotFound('Undangan tidak ditemukan.')


class _OwnedChildList(_OwnInvitationOnly, generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    model = None
    related_name = None

    def _inv(self):
        return _owned(self.request, self.kwargs['slug'])

    def get_queryset(self):
        inv = self._inv()
        if not inv:
            return self.model.objects.none()
        return getattr(inv, self.related_name).all()

    def perform_create(self, serializer):
        inv = self._inv()
        if not inv:
            raise PermissionDenied('Undangan tidak ditemukan.')
        serializer.save(invitation=inv)


class _OwnedChildDetail(_OwnInvitationOnly, generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    model = None

    def get_queryset(self):
        inv = _owned(self.request, self.kwargs['slug'])
        if not inv:
            return self.model.objects.none()
        return self.model.objects.filter(invitation=inv)


class EventListCreate(_OwnedChildList):
    """Exactly one event per invitation is primary (the countdown's target):
    the first event becomes primary, and marking another demotes the old one."""
    model = Event
    related_name = 'events'
    serializer_class = EventWriteSerializer

    def perform_create(self, serializer):
        inv = self._inv()
        if not inv:
            raise PermissionDenied('Undangan tidak ditemukan.')
        with transaction.atomic():
            primary = serializer.validated_data.get('is_primary') or not inv.events.filter(is_primary=True).exists()
            if primary:
                inv.events.update(is_primary=False)
            serializer.save(invitation=inv, is_primary=primary)


class EventDetail(_OwnedChildDetail):
    model = Event
    serializer_class = EventWriteSerializer

    def perform_update(self, serializer):
        event = serializer.instance
        wants = serializer.validated_data.get('is_primary')
        with transaction.atomic():
            if wants is True:
                Event.objects.filter(invitation=event.invitation).exclude(pk=event.pk).update(is_primary=False)
            elif wants is False and event.is_primary:
                raise ValidationError({'is_primary': 'Pilih acara utama yang lain terlebih dahulu.'})
            serializer.save()

    def perform_destroy(self, instance):
        with transaction.atomic():
            inv, was_primary = instance.invitation, instance.is_primary
            instance.delete()
            if was_primary:
                successor = inv.events.order_by('order', 'start', 'id').first()
                if successor:
                    successor.is_primary = True
                    successor.save(update_fields=['is_primary'])


class StoryListCreate(_OwnedChildList):
    model = Story
    related_name = 'stories'
    serializer_class = StoryWriteSerializer


class StoryDetail(_OwnedChildDetail):
    model = Story
    serializer_class = StoryWriteSerializer


class PhotoListCreate(_OwnedChildList):
    model = Photo
    related_name = 'photos'
    serializer_class = PhotoWriteSerializer


class PhotoDetail(_OwnedChildDetail):
    model = Photo
    serializer_class = PhotoWriteSerializer


class BankAccountListCreate(_OwnedChildList):
    model = BankAccount
    related_name = 'bank_accounts'
    serializer_class = BankAccountWriteSerializer


class BankAccountDetail(_OwnedChildDetail):
    model = BankAccount
    serializer_class = BankAccountWriteSerializer


class MyWishList(_OwnInvitationOnly, generics.ListAPIView):
    """Every wish on the invitation with its moderation status (newest first)."""
    serializer_class = OwnerWishSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        inv = _owned(self.request, self.kwargs['slug'])
        if not inv:
            return RSVP.objects.none()
        return inv.rsvps.exclude(wishes='').order_by('-submitted_at', '-id')


class MyWishDetail(_OwnInvitationOnly, generics.UpdateAPIView, generics.DestroyAPIView):
    """PATCH {wish_status: visible|hidden} to approve, hide or unhide a wish.
    DELETE removes the wish text only; the guest's attendance answer stays."""
    serializer_class = OwnerWishSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete']

    def get_queryset(self):
        inv = _owned(self.request, self.kwargs['slug'])
        return inv.rsvps.exclude(wishes='') if inv else RSVP.objects.none()

    def perform_update(self, serializer):
        if serializer.validated_data.get('wish_status') not in (None, 'visible', 'hidden'):
            raise ValidationError({'wish_status': 'Pilih tampil atau sembunyikan.'})
        serializer.save()

    def perform_destroy(self, instance):
        instance.wishes = ''
        instance.wish_status = 'visible'
        instance.save(update_fields=['wishes', 'wish_status', 'updated_at'])


class ExportView(APIView):
    """GET: the invitation's data and files as a ZIP (export.py). Needs a fresh
    password confirmation (POST /api/auth/reauth/)."""
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        inv = _owned(request, slug)
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        if not recently_authenticated(request):
            return Response({'detail': 'Konfirmasi kata sandi dulu.', 'code': 'reauth_required'},
                            status=status.HTTP_403_FORBIDDEN)
        data = EditorInvitationSerializer(inv, context={'request': request}).data
        activity.record('exported', inv, request.user)
        return FileResponse(export.build(inv, data), as_attachment=True, filename=f'vowvella-{inv.slug}.zip',
                            content_type='application/zip')
