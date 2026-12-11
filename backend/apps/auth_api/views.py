from django.conf import settings
from apps.invitations import activity, funnel
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.middleware.csrf import get_token
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

import re

from apps.invitations.models import CoupleProfile

from . import google
from .cookies import REFRESH_COOKIE, clear_session, mark_recent, recently_authenticated, set_session
from .serializers import RegisterSerializer, FlexibleTokenObtainPairSerializer, _resolve_username


class ThrottledLoginView(APIView):
    """Login with abuse throttling; accepts username, email or WhatsApp number.
    The tokens go into httpOnly cookies, never into the response body."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'login'

    def post(self, request):
        serializer = FlexibleTokenObtainPairSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tokens = serializer.validated_data
        response = Response({'username': serializer.user.username})
        return set_session(request, response, tokens['access'], tokens['refresh'])


class CookieRefreshView(APIView):
    """New access token (and, with rotation, a new refresh token) from the
    dg_refresh cookie. The old refresh token is blacklisted."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = TokenRefreshSerializer(data={'refresh': request.COOKIES.get(REFRESH_COOKIE, '')})
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:   # missing, expired, blacklisted or tampered
            return clear_session(Response({'detail': 'Sesi berakhir. Silakan masuk lagi.'},
                                          status=status.HTTP_401_UNAUTHORIZED))
        data = serializer.validated_data
        return set_session(request, Response(status=status.HTTP_204_NO_CONTENT), data['access'], data.get('refresh'))


class LogoutView(APIView):
    """Blacklist the refresh token and clear the cookies."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw = request.COOKIES.get(REFRESH_COOKIE)
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        return clear_session(Response(status=status.HTTP_204_NO_CONTENT))


def revoke_sessions(user):
    """Blacklist every refresh token the user holds (password reset, account
    changes). Access tokens still run out within their 15 minutes."""
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


class RegisterView(generics.CreateAPIView):
    """Public self-registration. Returns JWT tokens so the user is logged in immediately."""
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer
    throttle_scope = 'register'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        funnel.record('register', funnel.clean_utm(request.data))
        activity.record('register', user=user, source=funnel.clean_utm(request.data).get('utm_source', ''))
        refresh = RefreshToken.for_user(user)
        response = Response({'username': user.username}, status=status.HTTP_201_CREATED)
        return set_session(request, response, refresh.access_token, refresh)


class GoogleLoginView(APIView):
    """"Masuk dengan Google". GET tells the client whether it is on (and the
    client id for the button); POST {credential} takes the ID token from Google
    Identity Services and logs in, creating the account the first time.

    An email that already belongs to a password account is not linked
    automatically: whoever registered it first may not own the address, and
    linking would hand them the Google user's invitations (pre-hijacking)."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'login'

    def get(self, request):
        return Response({'client_id': settings.GOOGLE_CLIENT_ID or None})

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response({'detail': 'Masuk dengan Google belum tersedia.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            claims = google.verify(request.data.get('credential'))
        except google.GoogleTokenError:
            return Response({'detail': 'Masuk dengan Google gagal. Coba lagi.'}, status=status.HTTP_400_BAD_REQUEST)
        profile = CoupleProfile.objects.select_related('user').filter(google_sub=claims['sub']).first()
        created = False
        if profile:
            user = profile.user
            if not user.is_active:
                return Response({'detail': 'Akun ini dinonaktifkan.'}, status=status.HTTP_403_FORBIDDEN)
        else:
            email = claims['email'].strip().lower()
            if User.objects.filter(email__iexact=email).exists():
                return Response({'detail': 'Email ini sudah terdaftar. Masuk dengan username dan kata sandi kamu.',
                                 'code': 'email_taken'}, status=status.HTTP_409_CONFLICT)
            user = User.objects.create_user(username=_username_from(email), email=email)
            user.set_unusable_password()
            user.save(update_fields=['password'])
            CoupleProfile.objects.update_or_create(user=user, defaults={'google_sub': claims['sub']})
            funnel.record('register', funnel.clean_utm(request.data))
            activity.record('register', user=user, source=funnel.clean_utm(request.data).get('utm_source', '') or 'google')
            created = True
        refresh = RefreshToken.for_user(user)
        response = Response({'username': user.username, 'created': created},
                            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
        return set_session(request, response, refresh.access_token, refresh)


def _username_from(email):
    """dinda.raka@gmail.com -> dinda.raka (or dinda.raka2, 3, ... when taken)."""
    base = re.sub(r'[^a-z0-9._]', '', email.split('@')[0].lower())[:24] or 'pengguna'
    name, n = base, 1
    while User.objects.filter(username__iexact=name).exists():
        n += 1
        name = f'{base}{n}'
    return name


class MeView(APIView):
    """Current user + their invitation slug (used to route into the dashboard/editor)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        invitations = list(user.invitations.order_by('-created_at').values('slug', 'is_active'))
        get_token(request)   # make sure the client has a CSRF cookie
        profile = getattr(user, 'profile', None)
        return Response({
            'username': user.username,
            'email': user.email,
            'is_staff': user.is_staff,
            # Accounts made with Google have no password and no WhatsApp yet;
            # the onboarding asks for the number, reauth uses Google instead.
            'has_password': user.has_usable_password(),
            'needs_whatsapp': not (profile and profile.whatsapp),
            # The couple's own number: "Kirim contoh ke saya dulu" sends the message there.
            'whatsapp': (profile.whatsapp if profile else '') or '',
            'invitations': invitations,
            # First slug for convenience / backward compatibility.
            'invitation_slug': invitations[0]['slug'] if invitations else None,
        })

    def patch(self, request):
        """Set the WhatsApp number (Google accounts are created without one)."""
        raw = request.data.get('whatsapp')
        if raw is None:
            return Response({'detail': 'Tidak ada yang diubah.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            number = RegisterSerializer().validate_whatsapp(raw)
        except Exception as exc:   # serializers.ValidationError
            detail = getattr(exc, 'detail', None)
            return Response({'whatsapp': detail if isinstance(detail, list) else [str(exc)]},
                            status=status.HTTP_400_BAD_REQUEST)
        CoupleProfile.objects.update_or_create(user=request.user, defaults={'whatsapp': number})
        return Response({'whatsapp': number})


class PasswordResetView(APIView):
    """Send a password-reset link by email. Always 200 (don't leak account existence)."""
    permission_classes = [AllowAny]
    throttle_scope = 'password_reset'

    def post(self, request):
        ident = (request.data.get('username_or_email') or '').strip()
        user = None
        if ident:
            # The same identifiers as login: username, email or WhatsApp number (accounts
            # made by the try-first wizard have a generated username nobody remembers).
            user = User.objects.filter(username__iexact=_resolve_username(ident)).first()
        if user and user.email:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
            send_mail(
                'Reset Kata Sandi — Vowvella',
                f"Halo {user.username},\n\nKlik tautan berikut untuk mengatur ulang kata sandi kamu:\n{link}\n\n"
                f"Jika kamu tidak meminta ini, abaikan saja email ini.",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
        return Response({'detail': 'Jika akun dengan email tersebut ada, tautan reset telah dikirim.'})


class PasswordResetConfirmView(APIView):
    """Set a new password given a valid uid+token."""
    permission_classes = [AllowAny]
    throttle_scope = 'password_reset'

    def post(self, request):
        uid = request.data.get('uid')
        token = request.data.get('token')
        password = request.data.get('password') or ''
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)))
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if not user or not default_token_generator.check_token(user, token):
            return Response({'detail': 'Tautan reset tidak valid atau sudah kedaluwarsa.'}, status=status.HTTP_400_BAD_REQUEST)
        # Same validators as registration (length, common, numeric, similarity).
        try:
            validate_password(password, user)
        except DjangoValidationError as exc:
            return Response({'detail': ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)
        user.save()
        revoke_sessions(user)
        return Response({'detail': 'Kata sandi berhasil diperbarui. Silakan masuk.'})


class ReauthView(APIView):
    """POST {password} (or {credential} for an account made with Google):
    confirm again before export or account deletion. Sets the short-lived
    dg_recent cookie."""
    permission_classes = [IsAuthenticated]
    throttle_scope = 'login'

    def post(self, request):
        user = request.user
        if not user.has_usable_password() and request.data.get('credential'):
            # A Google account confirms with Google instead: a fresh ID token
            # for the same Google account.
            profile = getattr(user, 'profile', None)
            try:
                claims = google.verify(request.data['credential'])
            except google.GoogleTokenError:
                claims = None
            if not (claims and profile and profile.google_sub and claims['sub'] == profile.google_sub):
                return Response({'detail': 'Konfirmasi Google gagal.'}, status=status.HTTP_403_FORBIDDEN)
            return mark_recent(Response(status=status.HTTP_204_NO_CONTENT), user)
        if not user.check_password(request.data.get('password') or ''):
            return Response({'detail': 'Kata sandi salah.'}, status=status.HTTP_403_FORBIDDEN)
        return mark_recent(Response(status=status.HTTP_204_NO_CONTENT), user)


class DeleteAccountView(APIView):
    """POST: delete the account, every invitation and all their data and files
    (right to erasure, UU PDP). Needs a fresh password confirmation.
    Phase 3: keep invoices, anonymised, for bookkeeping before deleting."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not recently_authenticated(request):
            return Response({'detail': 'Konfirmasi kata sandi dulu.', 'code': 'reauth_required'},
                            status=status.HTTP_403_FORBIDDEN)
        from apps.invitations.retention import delete_invitation
        user = request.user
        for inv in list(user.invitations.all()):
            delete_invitation(inv)
        revoke_sessions(user)
        user.delete()
        activity.record('account_deleted')
        return clear_session(Response(status=status.HTTP_204_NO_CONTENT))
