"""/api/staff/: the backoffice's API (frontend src/backoffice/).

Staff sign in at /api/staff/login/ with password and authenticator code (the
same TOTP device as the Django admin, `manage.py enrol_totp`). That login
puts a `staff_otp` claim in the session's tokens; every other endpoint here
needs it, so a staff account signed in through the couples' login gets
nothing. Revenue and reset links are for the owner (`view_payment`, i.e. a
superuser); the Staf group sees everything else."""
from datetime import date

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.text import slugify
from django_otp import match_token
from rest_framework import status
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.auth_api.cookies import set_session

from . import backoffice, blog, blog_views, staff_actions, themes, vouchers
from .models import (
    AbuseReport, AddOn, Article, ArticleImage, BlogSettings, Coupon, EventPreset, Invitation, MusicPreset, Payment,
    PaymentBadge, PaymentMethod, Plan,
    RSVP, Testimonial,
)
from .uploads import validate_image_upload
from .views import is_public
from .throttling import client_ip

STAFF_CLAIM = 'staff_otp'
MAX_FAILURES = 5
LOCKOUT_SECONDS = 15 * 60


class IsVerifiedStaff(BasePermission):
    """An active staff account whose session came from the staff login."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active and user.is_staff):
            return False
        return bool(request.auth and request.auth.get(STAFF_CLAIM))


class IsOwner(IsVerifiedStaff):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and backoffice.can_see_revenue(request.user)


def me(user):
    return {'username': user.username, 'role': 'owner' if user.is_superuser else 'staff',
            'can_see_revenue': backoffice.can_see_revenue(user),
            'can_manage_vouchers': user.has_perm('invitations.add_coupon')}


class StaffLoginView(APIView):
    """POST {username, password, otp}. Five failures per address and username
    lock that pair out for 15 minutes, like the admin login."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'login'

    def post(self, request):
        username = str(request.data.get('username') or '').strip()[:150]
        key = f'staff_login_fail:{client_ip(request)}:{username.lower()}'
        if cache.get(key, 0) >= MAX_FAILURES:
            return Response({'detail': 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.'},
                            status=status.HTTP_429_TOO_MANY_REQUESTS)
        user = authenticate(request, username=username, password=str(request.data.get('password') or ''))
        ok = bool(user and user.is_active and user.is_staff)
        if ok and settings.ADMIN_REQUIRE_OTP:
            ok = match_token(user, str(request.data.get('otp') or '').strip()) is not None
        if not ok:
            cache.add(key, 0, LOCKOUT_SECONDS)
            cache.incr(key)
            return Response({'detail': 'Akun, kata sandi atau kode authenticator salah.'},
                            status=status.HTTP_400_BAD_REQUEST)
        cache.delete(key)
        refresh = RefreshToken.for_user(user)
        refresh[STAFF_CLAIM] = True   # copied into every access token made from it, refreshes included
        user.last_login = refresh.current_time
        user.save(update_fields=['last_login'])
        return set_session(request, Response(me(user)), refresh.access_token, refresh)


class StaffView(APIView):
    permission_classes = [IsVerifiedStaff]


class MeView(StaffView):
    def get(self, request):
        return Response(me(request.user))


class OverviewView(StaffView):
    def get(self, request):
        return Response(backoffice.overview(request.user))


class ActivityView(StaffView):
    def get(self, request):
        return Response(backoffice.activity_feed(request))


class WatchView(StaffView):
    def get(self, request):
        return Response({'days': backoffice.WATCH_DAYS, 'results': backoffice.wedding_watch(backoffice.WATCH_DAYS)})


class SystemView(StaffView):
    def get(self, request):
        return Response(backoffice.system())


class InvitationListView(StaffView):
    def get(self, request):
        return Response(backoffice.invitations(request))


class InvitationDetailView(StaffView):
    def get(self, request, pk):
        return Response(backoffice.invitation_detail(get_object_or_404(Invitation, pk=pk), request.user))


INVITATION_ACTIONS = {
    'issue_code': lambda inv, user: staff_actions.issue_code(inv, user),
    'activate': lambda inv, user: staff_actions.set_active(inv, user, True),
    'deactivate': lambda inv, user: staff_actions.set_active(inv, user, False),
    'extend': lambda inv, user: staff_actions.extend(inv, user),
    'watermark_off': lambda inv, user: staff_actions.set_watermark(inv, user, False),
    'watermark_on': lambda inv, user: staff_actions.set_watermark(inv, user, True),
    'kamera_rehearsal_on': lambda inv, user: staff_actions.set_kamera_rehearsal(inv, user, True),
    'kamera_rehearsal_off': lambda inv, user: staff_actions.set_kamera_rehearsal(inv, user, False),
}


class InvitationActionView(StaffView):
    """POST {action}: one of INVITATION_ACTIONS. Answers the updated detail."""

    def post(self, request, pk):
        inv = get_object_or_404(Invitation, pk=pk)
        action = INVITATION_ACTIONS.get(request.data.get('action'))
        if not action:
            return Response({'detail': 'Tindakan tidak dikenal.'}, status=status.HTTP_400_BAD_REQUEST)
        action(inv, request.user)
        return Response(backoffice.invitation_detail(inv, request.user))


class ActivationListView(StaffView):
    def get(self, request):
        usable = [c for c in Coupon.objects.filter(active=True).order_by('code') if vouchers.state(c) == 'active']
        return Response({'results': backoffice.activations(),
                         'coupons': [{'id': c.pk, **vouchers.public_data(c)} for c in usable]})


def _payment_fields(data, errors):
    """Amount and channel from a payment form, errors filled in."""
    try:
        amount = int(data.get('amount'))
        if amount < 0:
            raise ValueError
    except (TypeError, ValueError):
        errors['amount'] = 'Isi jumlah dalam rupiah, mis. 79000.'
        amount = None
    channel = data.get('channel') or 'transfer'
    if channel not in dict(Payment.CHANNELS):
        errors['channel'] = 'Cara bayar tidak dikenal.'
    return amount, channel


def _addons_field(data, errors):
    raw = data.get('addons') or []
    if not isinstance(raw, list) or any(not isinstance(x, str) for x in raw):
        errors['addons'] = 'Daftar tambahan tidak valid.'
        return []
    addons = staff_actions.valid_addons(raw)
    if len(addons) != len(set(raw)):
        errors['addons'] = 'Ada tambahan yang tidak dikenal.'
    return addons


class FulfillView(StaffView):
    """POST {tier, amount, channel, addons?, coupon?, note?}: the couple paid."""

    def post(self, request, pk):
        if not request.user.has_perm('invitations.add_payment'):
            return Response({'detail': 'Akun ini tidak boleh mencatat pembayaran.'}, status=status.HTTP_403_FORBIDDEN)
        inv = get_object_or_404(Invitation, pk=pk)
        data = request.data
        errors = {}
        tier = data.get('tier')
        if tier not in ('premium', 'bisnis'):
            errors['tier'] = 'Pilih paket.'
        amount, channel = _payment_fields(data, errors)
        addons = _addons_field(data, errors)
        coupon = None
        if data.get('coupon'):
            coupon = Coupon.objects.filter(pk=data.get('coupon')).first()
            if not coupon:
                errors['coupon'] = 'Voucher tidak ditemukan.'
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            staff_actions.fulfill(inv, request.user, tier, amount, channel, coupon, str(data.get('note') or '')[:200],
                                  addons=addons)
        except vouchers.VoucherError as exc:
            return Response({'coupon': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        inv.refresh_from_db()
        return Response({'activation_code': inv.activation_code, 'tier': inv.tier, 'addons': inv.addons})


class GrantAddonsView(StaffView):
    """POST {addons, amount, channel, note?}: a live invitation paid for add-ons."""

    def post(self, request, pk):
        if not request.user.has_perm('invitations.add_payment'):
            return Response({'detail': 'Akun ini tidak boleh mencatat pembayaran.'}, status=status.HTTP_403_FORBIDDEN)
        inv = get_object_or_404(Invitation, pk=pk)
        errors = {}
        amount, channel = _payment_fields(request.data, errors)
        addons = _addons_field(request.data, errors)
        if not addons and 'addons' not in errors:
            errors['addons'] = 'Pilih tambahan yang dibayar.'
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.grant_addons(inv, request.user, addons, amount, channel, str(request.data.get('note') or '')[:200])
        inv.refresh_from_db()
        return Response({'addons': inv.addons})


class CoupleListView(StaffView):
    def get(self, request):
        return Response(backoffice.couples(request, request.user))


class CoupleAllowTwoView(StaffView):
    def post(self, request, pk):
        staff_actions.allow_two(get_object_or_404(User, pk=pk, is_staff=False), request.user)
        return Response({'max_invitations': 2})


class CoupleResetLinkView(APIView):
    permission_classes = [IsOwner]

    def post(self, request, pk):
        return Response(staff_actions.reset_link(get_object_or_404(User, pk=pk, is_staff=False), request.user))


class WishListView(StaffView):
    def get(self, request):
        return Response(backoffice.wishes(request))


class WishStatusView(StaffView):
    """POST {wish_status: hidden | visible}."""

    def post(self, request, pk):
        wish_status = request.data.get('wish_status')
        if wish_status not in ('hidden', 'visible'):
            return Response({'detail': 'Status ucapan tidak dikenal.'}, status=status.HTTP_400_BAD_REQUEST)
        rsvp = get_object_or_404(RSVP.objects.exclude(wishes=''), pk=pk)
        staff_actions.set_wish(rsvp, request.user, wish_status)
        return Response({'wish_status': wish_status})


class ReportListView(StaffView):
    """GET the reports; POST {url, reason, reporter?, details?, slug?} to log one."""

    def get(self, request):
        return Response(backoffice.reports(request))

    def post(self, request):
        data = request.data
        url = str(data.get('url') or '').strip()[:300]
        reason = data.get('reason')
        if not url or reason not in dict(AbuseReport.REASONS):
            return Response({'detail': 'Isi tautan dan alasan laporan.'}, status=status.HTTP_400_BAD_REQUEST)
        slug = str(data.get('slug') or '').strip() or url.rstrip('/').split('/')[-1]
        report = AbuseReport.objects.create(
            url=url, reason=reason, reporter=str(data.get('reporter') or '')[:200],
            details=str(data.get('details') or ''), invitation=Invitation.objects.filter(slug=slug).first())
        staff_actions.record(request.user, report.invitation or report, 'Laporan dicatat')
        return Response(backoffice.report_row(report), status=status.HTTP_201_CREATED)


class ReportDecideView(StaffView):
    """POST {decision: takedown | no_action | restore, note?}."""

    def post(self, request, pk):
        decision = request.data.get('decision')
        if decision not in staff_actions.DECISIONS:
            return Response({'detail': 'Keputusan tidak dikenal.'}, status=status.HTTP_400_BAD_REQUEST)
        report = get_object_or_404(AbuseReport, pk=pk)
        staff_actions.decide_report(report, request.user, decision, str(request.data.get('note') or ''))
        report.refresh_from_db()
        return Response(backoffice.report_row(report))


class ThemesView(StaffView):
    def get(self, request):
        return Response(backoffice.theme_rows())


class GrowthView(StaffView):
    def get(self, request):
        return Response(backoffice.growth(request.user))


class RevenueView(APIView):
    permission_classes = [IsOwner]

    def get(self, request):
        return Response(backoffice.revenue())


class VoucherListView(StaffView):
    """GET every voucher (?state=, ?q=); POST to make one (owner: add_coupon).
    A blank code gets a generated one."""

    def get(self, request):
        return Response(backoffice.voucher_list(request, request.user))

    def post(self, request):
        if not request.user.has_perm('invitations.add_coupon'):
            return Response({'detail': 'Akun ini tidak boleh membuat voucher.'}, status=status.HTTP_403_FORBIDDEN)
        fields, errors = vouchers.clean(request.data)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        coupon = staff_actions.save_voucher(request.user, fields)
        return Response(backoffice.voucher_detail(coupon, request.user), status=status.HTTP_201_CREATED)


class VoucherDetailView(StaffView):
    """GET a voucher with its uses; PATCH to change it (change_coupon);
    DELETE only a voucher nobody used (delete_coupon)."""

    def get(self, request, pk):
        return Response(backoffice.voucher_detail(get_object_or_404(Coupon, pk=pk), request.user))

    def patch(self, request, pk):
        if not request.user.has_perm('invitations.change_coupon'):
            return Response({'detail': 'Akun ini tidak boleh mengubah voucher.'}, status=status.HTTP_403_FORBIDDEN)
        coupon = get_object_or_404(Coupon, pk=pk)
        fields, errors = vouchers.clean(request.data, coupon)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.save_voucher(request.user, fields, coupon)
        return Response(backoffice.voucher_detail(coupon, request.user))

    def delete(self, request, pk):
        if not request.user.has_perm('invitations.delete_coupon'):
            return Response({'detail': 'Akun ini tidak boleh menghapus voucher.'}, status=status.HTTP_403_FORBIDDEN)
        coupon = get_object_or_404(Coupon, pk=pk)
        if coupon.redemptions.exists():
            return Response({'detail': 'Voucher ini sudah pernah dipakai, jadi tidak bisa dihapus. Nonaktifkan saja.'},
                            status=status.HTTP_409_CONFLICT)
        staff_actions.delete_voucher(request.user, coupon)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VoucherCodeView(StaffView):
    """GET a fresh unused code, for the form's "buat kode" button."""

    def get(self, request):
        return Response({'code': vouchers.generate_code()})


# ---- blog articles ----

def _article(article, request):
    """An article for the editor, with the choices its form needs and its readers."""
    return {**blog.staff_detail(article, request), 'stats': blog_views.article_stats(article), 'options': {
        'categories': [{'key': k, 'label': v} for k, v in Article.CATEGORIES],
        'themes': [{'id': t, 'name': name} for t, name in themes.choices(include_hidden=False)],
        'can_delete': request.user.has_perm('invitations.delete_article'),
    }}


def _image_or_error(request, field='image'):
    """The uploaded image, checked like every other upload, or a 400."""
    f = request.FILES.get(field)
    if not f:
        return None, Response({field: 'Pilih gambar dulu.'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        validate_image_upload(f)
    except DjangoValidationError as exc:
        return None, Response({field: ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)
    return f, None


class ArticleListView(StaffView):
    """GET articles (?state=draft|scheduled|live, ?q=); POST to start one."""

    def get(self, request):
        now = timezone.now()
        rows = [blog.staff_row(a, request) for a in Article.objects.order_by('-updated_at')]
        counts = {k: sum(r['state'] == k for r in rows) for k in ('draft', 'scheduled', 'live')}
        wanted, q = request.GET.get('state', ''), request.GET.get('q', '').strip().lower()
        if wanted in counts:
            rows = [r for r in rows if r['state'] == wanted]
        if q:
            rows = [r for r in rows if q in r['title'].lower() or q in r['slug']]
        return Response({'results': rows, 'state_counts': counts, 'now': now.isoformat()})

    def post(self, request):
        if not request.user.has_perm('invitations.add_article'):
            return Response({'detail': 'Akun ini tidak boleh menulis artikel.'}, status=status.HTTP_403_FORBIDDEN)
        fields, errors = blog.clean(request.data)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        article = Article.objects.create(created_by=request.user, **fields)
        staff_actions.record(request.user, article, f'Artikel dibuat: {article.title}')
        return Response(_article(article, request), status=status.HTTP_201_CREATED)


class ArticleDetailView(StaffView):
    """GET one article to edit; PATCH to save (publishing included); DELETE
    (owner: delete_article)."""

    def get(self, request, pk):
        return Response(_article(get_object_or_404(Article, pk=pk), request))

    def patch(self, request, pk):
        if not request.user.has_perm('invitations.change_article'):
            return Response({'detail': 'Akun ini tidak boleh mengubah artikel.'}, status=status.HTTP_403_FORBIDDEN)
        article = get_object_or_404(Article, pk=pk)
        was = blog.state(article)
        fields, errors = blog.clean(request.data, article)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        for name, value in fields.items():
            setattr(article, name, value)
        article.save()
        now = blog.state(article)
        if now != was:
            labels = {'draft': 'jadi draf', 'scheduled': 'dijadwalkan', 'live': 'diterbitkan'}
            staff_actions.record(request.user, article, f'Artikel {labels[now]}: {article.title}')
        return Response(_article(article, request))

    def delete(self, request, pk):
        if not request.user.has_perm('invitations.delete_article'):
            return Response({'detail': 'Hanya pemilik yang bisa menghapus artikel.'}, status=status.HTTP_403_FORBIDDEN)
        article = get_object_or_404(Article, pk=pk)
        staff_actions.record(request.user, article, f'Artikel dihapus: {article.title}')
        article.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ArticleCoverView(StaffView):
    """POST image=<file> to set the cover; DELETE to remove it."""

    def post(self, request, pk):
        if not request.user.has_perm('invitations.change_article'):
            return Response({'detail': 'Akun ini tidak boleh mengubah artikel.'}, status=status.HTTP_403_FORBIDDEN)
        article = get_object_or_404(Article, pk=pk)
        f, error = _image_or_error(request)
        if error:
            return error
        if article.cover:
            article.cover.delete(save=False)
        article.cover = f
        article.save(update_fields=['cover', 'updated_at'])
        return Response(_article(article, request))

    def delete(self, request, pk):
        if not request.user.has_perm('invitations.change_article'):
            return Response({'detail': 'Akun ini tidak boleh mengubah artikel.'}, status=status.HTTP_403_FORBIDDEN)
        article = get_object_or_404(Article, pk=pk)
        if article.cover:
            article.cover.delete(save=False)
            article.cover = None
            article.save(update_fields=['cover', 'updated_at'])
        return Response(_article(article, request))


class ArticleImageView(StaffView):
    """POST image=<file> (article=<id> optional): an image for an article's
    body. Answers its URL and the line to paste into the text."""

    def post(self, request):
        if not request.user.has_perm('invitations.add_articleimage'):
            return Response({'detail': 'Akun ini tidak boleh mengunggah gambar.'}, status=status.HTTP_403_FORBIDDEN)
        f, error = _image_or_error(request)
        if error:
            return error
        article = Article.objects.filter(pk=request.data.get('article') or 0).first()
        image = ArticleImage.objects.create(article=article, image=f, created_by=request.user)
        url = request.build_absolute_uri(image.image.url) if not image.image.url.startswith('http') else image.image.url
        alt = str(request.data.get('alt') or '').replace(']', '').strip()
        return Response({'url': url, 'markdown': f'![{alt}]({url})'}, status=status.HTTP_201_CREATED)


class ArticlePreviewView(StaffView):
    """POST {body}: the HTML the article will show, with its sections."""

    def post(self, request):
        body = str(request.data.get('body') or '')
        return Response({'html': blog.render(body), 'toc': blog.headings(body),
                         'reading_minutes': blog.reading_minutes(body), 'words': len(blog.plain_text(body).split())})


class BlogAnalyticsView(StaffView):
    """GET ?days=7|30|90: the blog's readers per day, per source, top articles,
    and the public threshold."""

    def get(self, request):
        try:
            days = int(request.GET.get('days', 30))
        except ValueError:
            days = 30
        data = blog_views.analytics(days if days in (7, 30, 90) else 30)
        data['can_change_settings'] = request.user.has_perm('invitations.change_blogsettings')
        return Response(data)


class BlogSettingsView(StaffView):
    """PATCH {public_views_threshold}: from how many readers the public sees
    an article's count (owner: change_blogsettings)."""

    def patch(self, request):
        if not request.user.has_perm('invitations.change_blogsettings'):
            return Response({'detail': 'Hanya pemilik yang bisa mengubah pengaturan blog.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            value = int(request.data.get('public_views_threshold'))
            if not 1 <= value <= 1_000_000:
                raise ValueError
        except (TypeError, ValueError):
            return Response({'public_views_threshold': 'Isi angka 1 atau lebih.'}, status=status.HTTP_400_BAD_REQUEST)
        row = BlogSettings.current()
        before = row.public_views_threshold
        row.public_views_threshold = value
        row.save(update_fields=['public_views_threshold', 'updated_at'])
        staff_actions.record(request.user, row, f'Ambang jumlah pembaca publik: {before} → {value}')
        return Response({'public_views_threshold': value})


# ---- payment settings: where couples pay, the price, the add-ons ----
# Everyone in the backoffice can read them; changing them needs the model's
# change permission (the owner; the Staf group has none of these).

def _method(m, request):
    return {'id': m.pk, 'kind': m.kind, 'label': m.label, 'account_number': m.account_number,
            'account_name': m.account_name, 'is_active': m.is_active, 'order': m.order,
            'qris_image': request.build_absolute_uri(m.qris_image.url) if m.qris_image else None}


def _plan(p):
    return {'id': p.pk, 'slug': p.slug, 'name': p.name, 'price': p.price, 'compare_at_price': p.compare_at_price,
            'badge': p.badge, 'audience': p.audience, 'features': p.features, 'is_active': p.is_active}


def _addon(a):
    return {'id': a.pk, 'slug': a.slug, 'name': a.name, 'description': a.description, 'price': a.price,
            'is_active': a.is_active, 'order': a.order}


def _forbidden(request, perm):
    if request.user.has_perm(f'invitations.{perm}'):
        return None
    return Response({'detail': 'Hanya pemilik yang bisa mengubah pengaturan pembayaran.'}, status=status.HTTP_403_FORBIDDEN)


def _rupiah(value, field, errors, allow_none=False):
    if allow_none and value in (None, ''):
        return None
    try:
        amount = int(value)
        if amount < 0:
            raise ValueError
        return amount
    except (TypeError, ValueError):
        errors[field] = 'Isi jumlah dalam rupiah, mis. 79000.'
        return None


def _flag(value):
    return value in (True, 'true', '1', 1, 'on')


class PaymentSettingsView(StaffView):
    """GET where couples pay (Cara bayar), the paid plans and the add-ons."""

    def get(self, request):
        return Response({
            'methods': [_method(m, request) for m in PaymentMethod.objects.all()],
            'plans': [_plan(p) for p in Plan.objects.filter(is_active=True, price__gt=0)],
            'addons': [_addon(a) for a in AddOn.objects.all()],
            'can_change': request.user.has_perm('invitations.change_paymentmethod'),
        })


class PaymentMethodListView(StaffView):
    """POST a payment method (multipart, with qris_image for QRIS)."""

    def post(self, request):
        denied = _forbidden(request, 'add_paymentmethod')
        if denied:
            return denied
        return _save_method(request, PaymentMethod(order=PaymentMethod.objects.count()), status.HTTP_201_CREATED)


class PaymentMethodDetailView(StaffView):
    """PATCH (multipart or JSON) or DELETE one payment method."""

    def patch(self, request, pk):
        denied = _forbidden(request, 'change_paymentmethod')
        if denied:
            return denied
        return _save_method(request, get_object_or_404(PaymentMethod, pk=pk), status.HTTP_200_OK)

    def delete(self, request, pk):
        denied = _forbidden(request, 'delete_paymentmethod')
        if denied:
            return denied
        method = get_object_or_404(PaymentMethod, pk=pk)
        staff_actions.delete_payment_method(request.user, method)
        return Response(status=status.HTTP_204_NO_CONTENT)


def _save_method(request, method, ok_status):
    data, errors = request.data, {}
    if 'kind' in data:
        if data['kind'] not in dict(PaymentMethod.KINDS):
            errors['kind'] = 'Jenis tidak dikenal.'
        method.kind = data['kind']
    for field, size in (('label', 60), ('account_number', 40), ('account_name', 120)):
        if field in data:
            setattr(method, field, str(data[field] or '').strip()[:size])
    if 'is_active' in data:
        method.is_active = _flag(data['is_active'])
    image = None
    if request.FILES.get('qris_image'):
        image, error = _image_or_error(request, 'qris_image')
        if error:
            return error
    if not method.label:
        errors['label'] = 'Isi nama, mis. "QRIS" atau "BCA".'
    if errors:
        return Response(errors, status=status.HTTP_400_BAD_REQUEST)
    try:
        staff_actions.save_payment_method(request.user, method, image)
    except DjangoValidationError as exc:
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response(_method(method, request), status=ok_status)


class PlanPriceView(StaffView):
    """PATCH {name?, price?, compare_at_price?, badge?, audience?, features?}."""

    def patch(self, request, pk):
        denied = _forbidden(request, 'change_plan')
        if denied:
            return denied
        plan = get_object_or_404(Plan, pk=pk)
        data, errors, changes = request.data, {}, {}
        if 'price' in data:
            changes['price'] = _rupiah(data['price'], 'price', errors)
        if 'compare_at_price' in data:
            changes['compare_at_price'] = _rupiah(data['compare_at_price'], 'compare_at_price', errors, allow_none=True)
        for field, size in (('name', 60), ('badge', 40), ('audience', 140)):
            if field in data:
                changes[field] = str(data[field] or '').strip()[:size]
        if 'features' in data:
            changes['features'] = str(data['features'] or '').strip()
        if changes.get('name') == '':
            errors['name'] = 'Isi nama paket.'
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.update_priced(request.user, plan, changes)
        return Response(_plan(plan))


class AddOnListView(StaffView):
    """POST {name, price, description?, is_active?}: a new add-on (a service
    staff deliver by hand; see staff_actions.create_addon)."""

    def post(self, request):
        denied = _forbidden(request, 'add_addon')
        if denied:
            return denied
        data, errors = request.data, {}
        name = str(data.get('name') or '').strip()[:60]
        if not name:
            errors['name'] = 'Isi nama tambahan.'
        price = _rupiah(data.get('price'), 'price', errors)
        base = slugify(name)[:24] or 'tambahan'
        slug, n = base, 2
        while AddOn.objects.filter(slug=slug).exists():
            slug, n = f'{base}-{n}', n + 1
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        addon = AddOn(slug=slug, name=name, price=price, description=str(data.get('description') or '').strip()[:200],
                      is_active=_flag(data.get('is_active', True)), order=AddOn.objects.count())
        staff_actions.create_addon(request.user, addon)
        return Response(_addon(addon), status=status.HTTP_201_CREATED)


class AddOnPriceView(StaffView):
    """PATCH {name?, description?, price?, is_active?}."""

    def patch(self, request, pk):
        denied = _forbidden(request, 'change_addon')
        if denied:
            return denied
        addon = get_object_or_404(AddOn, pk=pk)
        data, errors, changes = request.data, {}, {}
        if 'price' in data:
            changes['price'] = _rupiah(data['price'], 'price', errors)
        for field, size in (('name', 60), ('description', 200)):
            if field in data:
                changes[field] = str(data[field] or '').strip()[:size]
        if 'is_active' in data:
            changes['is_active'] = _flag(data['is_active'])
        if changes.get('name') == '':
            errors['name'] = 'Isi nama tambahan.'
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.update_priced(request.user, addon, changes)
        return Response(_addon(addon))


def _event_preset(p):
    return {'id': p.pk, 'name': p.name, 'order': p.order, 'is_active': p.is_active}


def _event_preset_fields(data, preset, errors):
    if 'name' in data or preset.pk is None:
        name = ' '.join(str(data.get('name') or '').split())[:60]
        if not name:
            errors['name'] = 'Isi nama acara.'
        elif EventPreset.objects.filter(name__iexact=name).exclude(pk=preset.pk).exists():
            errors['name'] = 'Nama ini sudah ada.'
        preset.name = name
    if 'is_active' in data:
        preset.is_active = _flag(data['is_active'])
    if 'order' in data:
        try:
            preset.order = max(0, int(data['order']))
        except (TypeError, ValueError):
            errors['order'] = 'Urutan tidak valid.'


class EventPresetListView(StaffView):
    """GET the event names the editor offers after the built-in types (everyone
    in the backoffice reads them); POST {name}: a new one (the owner)."""

    def get(self, request):
        return Response({'results': [_event_preset(p) for p in EventPreset.objects.all()],
                         'can_change': request.user.has_perm('invitations.change_eventpreset')})

    def post(self, request):
        if not request.user.has_perm('invitations.add_eventpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa menambah jenis acara.'}, status=status.HTTP_403_FORBIDDEN)
        preset, errors = EventPreset(order=EventPreset.objects.count()), {}
        _event_preset_fields(request.data, preset, errors)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.save_event_preset(request.user, preset, created=True)
        return Response(_event_preset(preset), status=status.HTTP_201_CREATED)


class EventPresetDetailView(StaffView):
    """PATCH {name?, is_active?, order?} or DELETE one event name (the owner)."""

    def patch(self, request, pk):
        if not request.user.has_perm('invitations.change_eventpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa mengubah jenis acara.'}, status=status.HTTP_403_FORBIDDEN)
        preset, errors = get_object_or_404(EventPreset, pk=pk), {}
        _event_preset_fields(request.data, preset, errors)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.save_event_preset(request.user, preset, created=False)
        return Response(_event_preset(preset))

    def delete(self, request, pk):
        if not request.user.has_perm('invitations.delete_eventpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa menghapus jenis acara.'}, status=status.HTTP_403_FORBIDDEN)
        staff_actions.delete_event_preset(request.user, get_object_or_404(EventPreset, pk=pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


def _music_uses(pk=None):
    """{preset id: invitations playing it}."""
    qs = Invitation.objects.filter(music_preset__isnull=False)
    if pk is not None:
        qs = qs.filter(music_preset_id=pk)
    return dict(qs.values_list('music_preset').annotate(n=Count('id')).values_list('music_preset', 'n'))


def _music_preset(pk):
    preset = get_object_or_404(MusicPreset, pk=pk)
    preset.used_by = _music_uses(pk).get(preset.pk, 0)
    return preset


def _music(p, request):
    return {'id': p.pk, 'title': p.title, 'order': p.order,
            'audio': request.build_absolute_uri(p.audio.url) if p.audio else None,
            'used_by': p.used_by}


class MusicPresetStaffListView(StaffView):
    """GET the songs couples can pick in the editor, with how many invitations play
    each; POST (multipart) {title, audio}: a new one (the owner)."""

    def get(self, request):
        uses = _music_uses()
        presets = list(MusicPreset.objects.all())
        for p in presets:
            p.used_by = uses.get(p.pk, 0)
        return Response({'results': [_music(p, request) for p in presets],
                         'can_change': request.user.has_perm('invitations.change_musicpreset')})

    def post(self, request):
        if not request.user.has_perm('invitations.add_musicpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa menambah lagu.'}, status=status.HTTP_403_FORBIDDEN)
        title = ' '.join(str(request.data.get('title') or '').split())[:120]
        audio = request.FILES.get('audio')
        errors = {}
        if not title:
            errors['title'] = 'Isi judul lagu.'
        if not audio:
            errors['audio'] = 'Pilih file lagu (mp3, m4a, ogg).'
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        preset = MusicPreset(title=title, order=MusicPreset.objects.count())
        try:
            staff_actions.save_music_preset(request.user, preset, audio)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        preset.used_by = 0
        return Response(_music(preset, request), status=status.HTTP_201_CREATED)


class MusicPresetStaffDetailView(StaffView):
    """PATCH {title?, order?} or DELETE one song (the owner). A song that an
    invitation plays can't be deleted: that invitation would fall silent."""

    def patch(self, request, pk):
        if not request.user.has_perm('invitations.change_musicpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa mengubah lagu.'}, status=status.HTTP_403_FORBIDDEN)
        preset = _music_preset(pk)
        if 'title' in request.data:
            preset.title = ' '.join(str(request.data['title'] or '').split())[:120]
            if not preset.title:
                return Response({'title': 'Isi judul lagu.'}, status=status.HTTP_400_BAD_REQUEST)
        if 'order' in request.data:
            try:
                preset.order = max(0, int(request.data['order']))
            except (TypeError, ValueError):
                return Response({'order': 'Urutan tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)
        staff_actions.save_music_preset(request.user, preset)
        return Response(_music(preset, request))

    def delete(self, request, pk):
        if not request.user.has_perm('invitations.delete_musicpreset'):
            return Response({'detail': 'Hanya pemilik yang bisa menghapus lagu.'}, status=status.HTTP_403_FORBIDDEN)
        preset = _music_preset(pk)
        if preset.used_by:
            return Response({'detail': f'Lagu ini dipakai {preset.used_by} undangan. Undangan itu akan jadi tanpa musik.'},
                            status=status.HTTP_409_CONFLICT)
        staff_actions.delete_music_preset(request.user, preset)
        return Response(status=status.HTTP_204_NO_CONTENT)


def _badge(b, request):
    return {'id': b.pk, 'name': b.name, 'keywords': b.keywords,
            'logo': request.build_absolute_uri(b.logo.url) if b.logo else None}


def _save_badge(request, badge, ok_status):
    data, errors = request.data, {}
    if 'name' in data or badge.pk is None:
        badge.name = ' '.join(str(data.get('name') or '').split())[:60]
        if not badge.name:
            errors['name'] = 'Isi nama bank, mis. "Mandiri".'
        elif PaymentBadge.objects.filter(name__iexact=badge.name).exclude(pk=badge.pk).exists():
            errors['name'] = 'Logo untuk nama ini sudah ada.'
    if 'keywords' in data:
        badge.keywords = ', '.join(w.strip() for w in str(data['keywords'] or '').split(',') if w.strip())[:200]
    logo = None
    if request.FILES.get('logo'):
        logo, error = _image_or_error(request, 'logo')
        if error:
            return error
    elif badge.pk is None:
        errors['logo'] = 'Pilih gambar logo.'
    if errors:
        return Response(errors, status=status.HTTP_400_BAD_REQUEST)
    try:
        staff_actions.save_payment_badge(request.user, badge, logo)
    except DjangoValidationError as exc:
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response(_badge(badge, request), status=ok_status)


class PaymentBadgeListView(StaffView):
    """GET the official bank logos (everyone in the backoffice); POST (multipart)
    {name, keywords?, logo}: a new one (the owner)."""

    def get(self, request):
        return Response({'results': [_badge(b, request) for b in PaymentBadge.objects.all()],
                         'can_change': request.user.has_perm('invitations.change_paymentbadge')})

    def post(self, request):
        denied = _forbidden(request, 'add_paymentbadge')
        if denied:
            return denied
        return _save_badge(request, PaymentBadge(order=PaymentBadge.objects.count()), status.HTTP_201_CREATED)


class PaymentBadgeDetailView(StaffView):
    """PATCH (multipart or JSON) {name?, keywords?, logo?} or DELETE one logo (the owner)."""

    def patch(self, request, pk):
        denied = _forbidden(request, 'change_paymentbadge')
        if denied:
            return denied
        return _save_badge(request, get_object_or_404(PaymentBadge, pk=pk), status.HTTP_200_OK)

    def delete(self, request, pk):
        denied = _forbidden(request, 'delete_paymentbadge')
        if denied:
            return denied
        staff_actions.delete_payment_badge(request.user, get_object_or_404(PaymentBadge, pk=pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---- Testimoni: real couples on the landing page ----

def _testimonial(t, request):
    inv = t.invitation
    couple = getattr(inv, 'couple', None) if inv else None
    return {
        'id': t.pk, 'names': t.names, 'city': t.city, 'quote': t.quote, 'theme': t.theme,
        'photo': request.build_absolute_uri(t.photo.url) if t.photo else None,
        'consented_at': t.consented_at.isoformat() if t.consented_at else None, 'consent_note': t.consent_note,
        'show_invitation': t.show_invitation, 'is_published': t.is_published, 'is_sample': t.is_sample,
        'order': t.order,
        'invitation': {
            'id': inv.pk, 'slug': inv.slug, 'theme': inv.theme, 'public': is_public(inv),
            'wedding_date': inv.wedding_date.isoformat() if inv.wedding_date else None,
            'couple': f'{couple.bride_name} & {couple.groom_name}' if couple else '',
        } if inv else None,
    }


def _date_or_none(value, field, errors):
    if value in (None, ''):
        return None
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        errors[field] = 'Tanggal tidak valid.'
        return None


TESTIMONIAL_DENIED = 'Hanya pemilik yang bisa mengubah testimoni.'


def _save_testimonial(request, t, ok_status):
    data, errors = request.data, {}
    text = lambda key, n: ' '.join(str(data.get(key) or '').split())[:n]
    if 'names' in data or t.pk is None:
        t.names = text('names', 80)
        if not t.names:
            errors['names'] = 'Isi nama pasangan, mis. "Rani & Dimas".'
    if 'quote' in data or t.pk is None:
        t.quote = str(data.get('quote') or '').strip()[:400]
        if not t.quote:
            errors['quote'] = 'Isi kata-kata mereka.'
    for key, n in (('city', 60), ('consent_note', 200)):
        if key in data:
            setattr(t, key, text(key, n))
    if 'theme' in data:
        t.theme = str(data.get('theme') or '').strip()
    if 'consented_at' in data:
        t.consented_at = _date_or_none(data.get('consented_at'), 'consented_at', errors)
    if 'invitation' in data:
        pk = data.get('invitation')
        t.invitation = None
        if pk not in (None, ''):
            t.invitation = Invitation.objects.filter(pk=pk).first() if str(pk).isdigit() else None
            if t.invitation is None:
                errors['invitation'] = 'Undangan tidak ditemukan.'
    for key in ('show_invitation', 'is_published'):
        if key in data:
            setattr(t, key, _flag(data.get(key)))
    if 'order' in data:
        try:
            t.order = max(0, int(data.get('order') or 0))
        except (TypeError, ValueError):
            errors['order'] = 'Isi angka urutan.'
    photo = None
    if request.FILES.get('photo'):
        photo, error = _image_or_error(request, 'photo')
        if error:
            return error
    if errors:
        return Response(errors, status=status.HTTP_400_BAD_REQUEST)
    try:
        staff_actions.save_testimonial(request.user, t, photo, remove_photo=_flag(data.get('remove_photo')))
    except DjangoValidationError as exc:
        return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
    return Response(_testimonial(t, request), status=ok_status)


def _testimonial_denied(request, perm):
    if request.user.has_perm(f'invitations.{perm}'):
        return None
    return Response({'detail': TESTIMONIAL_DENIED}, status=status.HTTP_403_FORBIDDEN)


class TestimonialListView(StaffView):
    """GET the landing page's quotes (everyone in the backoffice); POST (multipart)
    {names, quote, invitation?, city?, theme?, photo?, consented_at?, consent_note?,
    show_invitation?, is_published?, order?}: a new one (the owner)."""

    def get(self, request):
        rows = Testimonial.objects.select_related('invitation__couple')
        return Response({'results': [_testimonial(t, request) for t in rows],
                         'can_change': request.user.has_perm('invitations.change_testimonial')})

    def post(self, request):
        denied = _testimonial_denied(request, 'add_testimonial')
        if denied:
            return denied
        return _save_testimonial(request, Testimonial(order=Testimonial.objects.count()), status.HTTP_201_CREATED)


class TestimonialDetailView(StaffView):
    """PATCH (multipart or JSON) any of the fields above, plus remove_photo; DELETE one (the owner)."""

    def patch(self, request, pk):
        denied = _testimonial_denied(request, 'change_testimonial')
        if denied:
            return denied
        return _save_testimonial(request, get_object_or_404(Testimonial, pk=pk), status.HTTP_200_OK)

    def delete(self, request, pk):
        denied = _testimonial_denied(request, 'delete_testimonial')
        if denied:
            return denied
        staff_actions.delete_testimonial(request.user, get_object_or_404(Testimonial, pk=pk))
        return Response(status=status.HTTP_204_NO_CONTENT)
