from pathlib import Path
import sys
from decouple import config
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SECRET_KEY = config('SECRET_KEY', default='django-insecure-changeme')

DEBUG = config('DEBUG', default=False, cast=bool)

ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1').split(',')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'django_otp',
    'django_otp.plugins.otp_totp',
    'corsheaders',
    'apps.invitations',
    'apps.auth_api',
]

MIDDLEWARE = [
    'config.logging.RequestIdMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django_otp.middleware.OTPMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

# Saving an event looks up a pasted maps.app.goo.gl link once for its pin (maps.py).
MAPS_RESOLVE_SHORT_LINKS = config('MAPS_RESOLVE_SHORT_LINKS', default=True, cast=bool)

# Django admin (config/admin_site.py): its own path and a TOTP second factor.
ADMIN_URL = config('ADMIN_URL', default='admin/').strip('/') + '/'
ADMIN_REQUIRE_OTP = config('ADMIN_REQUIRE_OTP', default=not DEBUG, cast=bool)

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'id-id'
TIME_ZONE = 'Asia/Jakarta'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# User uploads can be served from their own origin (e.g. https://media.example.com)
# so an uploaded file can never run script on the app's origin. Unset = same origin.
MEDIA_URL_ORIGIN = config('MEDIA_URL_ORIGIN', default='').rstrip('/')
MEDIA_URL = f'{MEDIA_URL_ORIGIN}/media/'
MEDIA_ROOT = config('MEDIA_ROOT', default=str(BASE_DIR / 'media'))

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.auth_api.authentication.CookieJWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    # Scoped throttling: only views that set `throttle_scope` are limited.
    'DEFAULT_THROTTLE_CLASSES': [
        'apps.invitations.throttling.ClientIPScopedRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'register': '10/hour',
        'slug_check': '120/hour',
        'login': '20/hour',
        'password_reset': '5/hour',
        'activate': '10/hour',
        'guest_lookup': '60/hour',
        'guest_open': '120/hour',
        'funnel': '30/hour',
        'coupon': '30/hour',
        'blog_view': '120/hour',
        'csp': '120/hour',
    },
}

# Tokens live in httpOnly cookies (apps/auth_api/cookies.py). Short access
# tokens; refresh tokens rotate and the used one is blacklisted, so a stolen
# refresh token stops working after one use by either party.
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=14),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,   # the backoffice shows when a couple last signed in
}
AUTH_COOKIE_SECURE = config('AUTH_COOKIE_SECURE', default=not DEBUG, cast=bool)

# Shared cache: rate limits must be counted across all gunicorn workers, which a
# per-process LocMemCache can't do. Unset REDIS_URL only for running manage.py
# outside docker (throttles are then per-process).
REDIS_URL = config('REDIS_URL', default='')
CACHES = {
    'default': {'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL}
    if REDIS_URL else
    {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}
}

# Only behind our own nginx may the client IP come from a header (X-Real-IP).
# See apps.invitations.throttling.client_ip.
TRUST_PROXY_HEADERS = config('TRUST_PROXY_HEADERS', default=False, cast=bool)

# Email (console backend in dev; configure SMTP via env in production).
EMAIL_BACKEND = config('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = config('EMAIL_HOST', default='')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
DEFAULT_FROM_EMAIL = config('DEFAULT_FROM_EMAIL', default='Undangan Digital <noreply@undangan.local>')
ADMIN_EMAIL = config('ADMIN_EMAIL', default='admin@undangan.local')

# Personal data retention (UU PDP): guest lists, RSVPs, wishes, photos, music
# and bank details are deleted this many days after an invitation expires
# (manage.py purge_expired, run daily by the scheduler).
RETENTION_DAYS = config('RETENTION_DAYS', default=90, cast=int)
RETENTION_NOTICE_DAYS = 7

# Ops (Phase 5): the git SHA of this build, and the token for the deep health
# check (/api/health/?deep=1) that uptime monitoring calls.
RELEASE = config('RELEASE', default='dev')
HEALTH_TOKEN = config('HEALTH_TOKEN', default='')
# Alerts from scheduled jobs (ops_report): a Telegram bot and chat.
TELEGRAM_BOT_TOKEN = config('TELEGRAM_BOT_TOKEN', default='')
TELEGRAM_CHAT_ID = config('TELEGRAM_CHAT_ID', default='')

# Public URLs used in emails, share pages, and redirects.
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:5173').rstrip('/')

# Kamera Tamu (kamera.py): guests' photos go straight from their phones to this
# Cloudflare R2 bucket through signed links; the server never carries them. All
# four set = R2. Unset: development and tests keep the photos in MEDIA_ROOT, and
# production leaves Kamera Tamu off.
TESTING = len(sys.argv) > 1 and sys.argv[1] == 'test'
KAMERA_R2_ENDPOINT = config('KAMERA_R2_ENDPOINT', default='')   # https://<account-id>.r2.cloudflarestorage.com
KAMERA_R2_ACCESS_KEY_ID = config('KAMERA_R2_ACCESS_KEY_ID', default='')
KAMERA_R2_SECRET_ACCESS_KEY = config('KAMERA_R2_SECRET_ACCESS_KEY', default='')
KAMERA_R2_BUCKET = config('KAMERA_R2_BUCKET', default='')

# "Masuk dengan Google": the OAuth client id from Google Cloud (a Web client
# whose authorised JavaScript origin is FRONTEND_URL). Empty = no Google button.
GOOGLE_CLIENT_ID = config('GOOGLE_CLIENT_ID', default='')
ADMIN_WHATSAPP_NUMBER = config('ADMIN_WHATSAPP_NUMBER', default='6285111044573')

# Structured JSON logs with request ids (config/logging.py); plain in development.
from config.logging import config as _logging_config  # noqa: E402
LOGGING = _logging_config(DEBUG)

# Error tracking (config/sentry.py): off unless SENTRY_DSN is set.
SENTRY_DSN = config('SENTRY_DSN', default='')
if SENTRY_DSN:
    from config import sentry as _sentry  # noqa: E402
    _sentry.init(SENTRY_DSN, RELEASE, config('SENTRY_ENVIRONMENT', default='production'))
