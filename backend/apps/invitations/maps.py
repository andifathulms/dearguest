"""Map links for events: validating what the couple pastes, an "open in Maps"
URL and an embeddable map URL.

No user-supplied URL is ever placed in an iframe: the embed is always built
here from the event's coordinates or its venue + address."""
import re
import urllib.error
import urllib.request
from decimal import ROUND_HALF_UP, Decimal
from urllib.parse import parse_qs, quote_plus, urlparse

from django.conf import settings

EMBED_CODE_ERROR = 'Tempel link Google Maps, bukan kode embed.'
INVALID_ERROR = 'Tempel link dari Google Maps (Bagikan → Salin link) atau koordinat seperti -7.80, 110.36.'

COORDS = re.compile(r'^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$')
PLACE_PIN = re.compile(r'!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)')   # the place itself
VIEWPORT = re.compile(r'@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)')        # where the map was looking
SHORT_HOSTS = {'maps.app.goo.gl', 'goo.gl', 'g.co'}
SEARCH_COORDS = re.compile(r'/maps/search/(-?\d+(?:\.\d+)?),\+?\s*(-?\d+(?:\.\d+)?)')  # a dropped pin
URL_IN_TEXT = re.compile(r'(?:https?://)?(?:maps\.app\.goo\.gl|goo\.gl|g\.co|(?:www\.|maps\.)?google\.(?:com|co\.id))/\S*', re.I)
GOOGLE_HOST = re.compile(r'^(?:www\.|maps\.)?google\.(?:com|co\.id)$')
SIX_PLACES = Decimal('0.000001')


class MapsInputError(ValueError):
    pass


def _coords(lat, lng):
    lat, lng = Decimal(lat), Decimal(lng)
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    return lat.quantize(SIX_PLACES, ROUND_HALF_UP), lng.quantize(SIX_PLACES, ROUND_HALF_UP)


def _coords_from_url(url):
    for pattern in (PLACE_PIN, SEARCH_COORDS, VIEWPORT):
        m = pattern.search(url)
        if m and (c := _coords(*m.groups())):
            return c
    params = parse_qs(urlparse(url).query)
    for key in ('q', 'query', 'll', 'destination'):
        for value in params.get(key, []):
            m = COORDS.match(value)
            if m and (c := _coords(*m.groups())):
                return c
    return None


def _pin_only(url):
    """A link that carries nothing but a pin: `maps?q=lat,lng` (also query=, ll=)
    or `maps/search/lat,lng`. Opened as is, the Maps app treats it as a search
    and may show the nearest named place instead of the pin, while its
    directions go to the pin. A place link (/place/, !3d…!4d…) names the place."""
    if '/place/' in url or PLACE_PIN.search(url):
        return False
    if SEARCH_COORDS.search(url):
        return True
    params = parse_qs(urlparse(url).query)
    return any(COORDS.match(v) for key in ('q', 'query', 'll') for v in params.get(key, []))


def _is_maps_url(parsed):
    host = (parsed.hostname or '').lower()
    if host in ('maps.app.goo.gl', 'maps.google.com', 'maps.google.co.id'):
        return True
    if host in ('goo.gl', 'g.co'):
        return parsed.path.startswith(('/maps', '/kgs'))
    return bool(GOOGLE_HOST.match(host)) and parsed.path.startswith('/maps')


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def _resolve_short(url):
    """Where a maps.app.goo.gl link points, for its coordinates. One request to
    that fixed host, redirects not followed (the Location header is only read),
    a short timeout; any failure just means no coordinates."""
    parsed = urlparse(url)
    if (parsed.hostname or '').lower() != 'maps.app.goo.gl' or not re.fullmatch(r'/[A-Za-z0-9_-]{4,40}', parsed.path):
        return None
    opener = urllib.request.build_opener(_NoRedirect)
    req = urllib.request.Request(f'https://maps.app.goo.gl{parsed.path}', method='HEAD',
                                 headers={'User-Agent': 'Mozilla/5.0 (compatible; Vowvella)'})
    try:
        opener.open(req, timeout=3)
        return None   # not a redirect
    except urllib.error.HTTPError as exc:
        location = exc.headers.get('Location', '') if 300 <= exc.code < 400 else ''
    except Exception:  # noqa: BLE001 -- offline, timeout, TLS: no coordinates
        return None
    target = urlparse(location)
    if not _is_maps_url(target) or (target.hostname or '').lower() in SHORT_HOSTS:
        return None
    return _coords_from_url(location)


def normalise_maps_input(text, resolve=False):
    """What the couple pasted -> (link, lat, lng).

    Accepts a Google Maps share/place/search link (https:// optional), with or
    without the place name Maps puts around it when sharing, or "lat, lng".
    Coordinates are pulled from the link when it carries them; a short
    maps.app.goo.gl link is looked up once when `resolve` (saving an event),
    so the small map shows the exact pin. Raises MapsInputError with a message
    for the editor otherwise, including for pasted <iframe> code."""
    text = (text or '').strip()
    if not text:
        return '', None, None
    if '<' in text or 'iframe' in text.lower():
        raise MapsInputError(EMBED_CODE_ERROR)
    if re.search(r'\s', text) and not COORDS.match(text):
        found = URL_IN_TEXT.search(text)
        if found:
            text = found.group(0).rstrip('.,;)')
    m = COORDS.match(text)
    if m:
        c = _coords(*m.groups())
        if not c:
            raise MapsInputError(INVALID_ERROR)
        return '', c[0], c[1]
    url = text if re.match(r'^https?://', text, re.I) else f'https://{text}'
    parsed = urlparse(url)
    if ' ' in url or not _is_maps_url(parsed):
        raise MapsInputError(INVALID_ERROR)
    url = parsed._replace(scheme='https', fragment='').geturl()
    coords = _coords_from_url(url)
    if not coords and resolve and getattr(settings, 'MAPS_RESOLVE_SHORT_LINKS', True):
        coords = _resolve_short(url)
    lat, lng = coords or (None, None)
    return url, lat, lng


def _valid_link(event):
    try:
        return normalise_maps_input(event.maps_link)[0]
    except MapsInputError:   # rows saved before validation existed
        return ''


def open_url(event):
    """Link for the "Buka Peta" button: the couple's own Maps link (it opens
    the place card), else the coordinates, else a search for the venue. A link
    that is only a pin opens as the coordinates (Google's documented form, which
    drops the pin there) so the guest sees the pin, not a nearby place."""
    link = _valid_link(event)
    has_pin = event.lat is not None and event.lng is not None
    if link and not (has_pin and _pin_only(link)):
        return link
    if has_pin:
        return f'https://www.google.com/maps/search/?api=1&query={event.lat},{event.lng}'
    query = ', '.join(p for p in (event.venue_name, event.address) if p)
    return f'https://www.google.com/maps/search/?api=1&query={quote_plus(query)}' if query else ''


def embed_url(event):
    """Keyless Google Maps embed for the optional "Lihat Peta" iframe."""
    if event.lat is not None and event.lng is not None:
        q = f'{event.lat},{event.lng}'
    else:
        q = ', '.join(p for p in (event.venue_name, event.address) if p)
    return f'https://www.google.com/maps?q={quote_plus(q)}&z=16&output=embed' if q else ''
