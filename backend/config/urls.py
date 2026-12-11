import re

from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static

from apps.invitations import blog
from apps.invitations.share_views import crawler_view, og_image_view, share_view
from apps.invitations.health import health_view
from config.admin_site import VowvellaAdminSite
from apps.invitations import shortlist_og

# TOTP, lockout and its own path for the default admin site (admin_site.py).
admin.site.__class__ = VowvellaAdminSite
ADMIN_SEGMENT = settings.ADMIN_URL.split('/')[0]

# A slug that isn't one of the backend's own prefixes (so /admin still gets its
# trailing-slash redirect).
INVITATION = rf'(?!(?:admin|{re.escape(ADMIN_SEGMENT)}|api|media|share|og|static|blog|tema)(?:/|$))(?P<slug>[-\w]+)'

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path('api/health/', health_view),
    path('api/staff/', include('apps.invitations.staff_urls')),   # the backoffice (staff_views.py)
    path('api/', include('apps.invitations.urls')),
    path('api/auth/', include('apps.auth_api.urls')),
    path('share/<slug:slug>/', share_view),
    # A shared theme shortlist's link preview (crawlers only; nginx routes them).
    re_path(r'^tema/?$', shortlist_og.page),
    re_path(r'^og/pilihan/(?P<key>[a-z0-9.-]+)\.jpg$', shortlist_og.image),
    # The blog as plain HTML for crawlers (nginx routes them here), its sitemap and feed.
    re_path(r'^blog/?$', blog.index_page),
    path('blog/rss.xml', blog.rss),
    re_path(r'^blog/(?P<slug>[-a-z0-9]+)/?$', blog.article_page),
    path('sitemap-blog.xml', blog.sitemap),
    re_path(r'^og/(?P<slug>[-\w]+)/(?P<digest>[0-9a-f]{16})\.jpg$', og_image_view),
    re_path(r'^og/(?P<slug>[-\w]+)/(?P<code>[A-Za-z0-9]{4,12})/(?P<digest>[0-9a-f]{16})\.jpg$', og_image_view),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT) + [
    # Invitation links as crawlers see them (nginx / Vite route only crawler
    # user-agents here). Last, so nothing above is shadowed.
    re_path(rf'^{INVITATION}/?$', crawler_view),
    re_path(rf'^{INVITATION}/(?P<code>[A-Za-z0-9]{{4,12}})/?$', crawler_view),
]
