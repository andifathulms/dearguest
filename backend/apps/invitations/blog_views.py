"""Readers of blog articles: counted once per browser session (the SPA posts
once) and once per address and article per half hour (here), never for
crawlers or articles that aren't live. Only numbers are kept: the referring
page is reduced to a kind of source and dropped, the address is used for the
half-hour check in the cache and not stored.

The public sees an article's count once it reaches
BlogSettings.public_views_threshold; staff always see it (staff_views.py)."""
from datetime import timedelta
from urllib.parse import urlsplit

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import F, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .crawlers import is_crawler
from .models import Article, ArticleViewDay, BlogSettings
from .throttling import client_ip

REPEAT_SECONDS = 30 * 60
SEARCH = ('google.', 'bing.', 'duckduckgo.', 'yahoo.', 'yandex.', 'ecosia.', 'baidu.', 'search.brave.')
SOCIAL = ('facebook.', 'fb.', 'instagram.', 't.co', 'twitter.', 'x.com', 'tiktok.', 'whatsapp.', 'wa.me',
          'linkedin.', 'lnkd.in', 'pinterest.', 'threads.', 'line.me', 'telegram.', 't.me', 'youtube.', 'reddit.')


def source_of(referrer):
    """'search', 'social', 'internal', 'direct' or 'other' for a referring URL."""
    host = (urlsplit(str(referrer or '')).hostname or '').lower()
    if not host:
        return 'direct'
    own = {urlsplit(settings.FRONTEND_URL).hostname or ''} | {h.lstrip('.') for h in settings.ALLOWED_HOSTS}
    if host in own or host.removeprefix('www.') in own:
        return 'internal'
    bare = host.removeprefix('www.').removeprefix('m.').removeprefix('l.').removeprefix('lm.')
    if any(bare.startswith(s) or f'.{s}' in f'.{bare}' for s in SEARCH):
        return 'search'
    if any(bare == s or bare.startswith(s) or f'.{s}' in f'.{bare}' for s in SOCIAL):
        return 'social'
    return 'other'


def count(article, source, day=None):
    """One more reader for `article` today from `source`."""
    day = day or timezone.localdate()
    with transaction.atomic():
        row, _ = ArticleViewDay.objects.get_or_create(article=article, day=day, source=source)
        ArticleViewDay.objects.filter(pk=row.pk).update(views=F('views') + 1)
        # update() leaves updated_at alone: a read isn't an edit (the sitemap's lastmod).
        Article.objects.filter(pk=article.pk).update(views=F('views') + 1)


def public_views(article, threshold=None):
    """The count the public may see, or None below the threshold."""
    threshold = BlogSettings.current().public_views_threshold if threshold is None else threshold
    return article.views if article.views >= max(threshold, 1) else None


class ArticleViewView(APIView):
    """POST {referrer?}: someone is reading /blog/<slug>. Always 204."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = 'blog_view'

    def post(self, request, slug):
        from .blog import live
        article = live().filter(slug=slug).only('pk').first()
        if article and not is_crawler(request.META.get('HTTP_USER_AGENT')):
            key = f'blogview:{client_ip(request)}:{article.pk}'
            if cache.add(key, 1, REPEAT_SECONDS):
                count(article, source_of(request.data.get('referrer') if hasattr(request.data, 'get') else ''))
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---- staff analytics ----

def daily(qs, days, today=None):
    """[{day, views}] for the last `days` days, zero-filled."""
    today = today or timezone.localdate()
    start = today - timedelta(days=days - 1)
    per_day = dict(qs.filter(day__gte=start).values_list('day').annotate(n=Sum('views')))
    return [{'day': (start + timedelta(days=i)).isoformat(), 'views': per_day.get(start + timedelta(days=i), 0)}
            for i in range(days)]


def by_source(qs):
    labels = dict(ArticleViewDay.SOURCES)
    totals = dict(qs.values_list('source').annotate(n=Sum('views')))
    return [{'key': k, 'label': labels[k], 'views': totals.get(k, 0)} for k, _ in ArticleViewDay.SOURCES]


def analytics(days=30):
    """The blog's readers over `days` days: per day, per source, top articles."""
    today = timezone.localdate()
    period = ArticleViewDay.objects.filter(day__gte=today - timedelta(days=days - 1))
    top = (period.values('article', 'article__title', 'article__slug', 'article__views')
           .annotate(n=Sum('views')).order_by('-n')[:10])
    settings_row = BlogSettings.current()
    return {
        'days': days,
        'total_period': period.aggregate(n=Sum('views'))['n'] or 0,
        'total_all_time': Article.objects.aggregate(n=Sum('views'))['n'] or 0,
        'daily': daily(ArticleViewDay.objects.all(), days, today),
        'by_source': by_source(period),
        'top': [{'id': r['article'], 'title': r['article__title'], 'slug': r['article__slug'],
                 'views_period': r['n'], 'views_total': r['article__views']} for r in top],
        'public_views_threshold': settings_row.public_views_threshold,
    }


def article_stats(article, days=30):
    rows = article.view_days.all()
    series = daily(rows, days)
    return {'views': article.views, 'days': days, 'daily': series,
            'views_period': sum(d['views'] for d in series), 'by_source': by_source(rows)}
