"""Photobooth frames (1080x1920 transparent PNGs) for guests' own photos at the event,
and the printable QR card that brings guests to them.

The guest's browser lays a frame over their photos (pages/PhotoboothPage.jsx): the
photos never reach the server. A frame is a band of the pack's paper colour round
one or more clear windows (the layouts in shared/photobooth.json: one photo, a strip
of three, a grid of four): "vowvella.id" in the top band, the pack's painted corners
reaching over the photos, and the garland, the couple's names and the date in the
bottom band.

Look per pack: `theme.json → photobooth` (corner, garland, paper, ink, accent,
line), copied with the og fonts into og_assets/<pack>/ by scripts/sync_themes.py.
Renders are cached on disk by a hash of everything drawn."""
import hashlib
import io
import json
from functools import lru_cache
from pathlib import Path

import qrcode
from django.conf import settings
from PIL import Image, ImageDraw, ImageOps

from . import og

# The layouts' windows, shared with the browser (`make sync` copies shared/photobooth.json).
_LAYOUTS = json.loads((Path(__file__).resolve().parent / 'photobooth_layouts.json').read_text(encoding='utf-8'))
SIZE = tuple(_LAYOUTS['size'])
LAYOUTS = {layout['id']: layout for layout in _LAYOUTS['layouts']}
DEFAULT_LAYOUT = 'single'
LAYOUT_VERSION = 2

BRAND_Y = 82
BRAND_SIZE = 32
CORNER_W = 330
NAMES_SIZE = (128, 60)
DATE_SIZE = (40, 26)
THUMB_SIZE = (360, 640)

# The printable card: A6 portrait at 300 dpi.
CARD_SIZE = (1240, 1748)
CARD_TITLE = 'Photobooth'
CARD_TEXT = ('Scan dan berfoto', 'dengan bingkai undangan kami')
# Kamera Tamu (kamera.py) has its own card: the plain page link, which opens the
# camera first. The Photobooth card's link (CARD_QUERY) opens the frames.
KAMERA_TITLE = 'Kamera Tamu'
KAMERA_TEXT = ('Jadi fotografer kami hari ini:', 'ambil {roll} foto dari HP Anda')
KAMERA_TEXT_TRIAL = ('Jadi fotografer kami hari ini:', 'ambil foto dari HP Anda')
CARD_KINDS = ('photobooth', 'kamera')
CARD_QUERY = '?buka=foto'
CARD_VERSION = 6


def _pack_dir(pack):
    d = og.ASSETS / pack if pack else None
    return d if d and (d / 'frame.json').is_file() else None


def available(pack):
    return _pack_dir(pack) is not None


@lru_cache(maxsize=None)
def _look(pack):
    return json.loads((_pack_dir(pack) / 'frame.json').read_text(encoding='utf-8'))


@lru_cache(maxsize=None)
def _fingerprint(pack):
    h = hashlib.sha256()
    for name in ('frame.json', 'frame-corner.webp', 'frame-garland.webp', 'names.woff2', 'label.woff2', 'text.woff2'):
        f = _pack_dir(pack) / name
        if f.is_file():
            h.update(name.encode())
            h.update(f.read_bytes())
    return h.hexdigest()[:12]


def _piece(pack, name, width, max_height=None):
    f = _pack_dir(pack) / name
    if not f.is_file():
        return None
    image = Image.open(f).convert('RGBA')
    if max_height:   # tall garlands (sprays, bouquets) would crowd the names
        width = min(width, round(image.width * max_height / image.height))
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def _luminance(hex_colour):
    r, g, b = (int(hex_colour.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b)]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def _contrast(a, b):
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def _small_ink(look):
    """The colour for the brand and the date, set small: the pack's accent where it
    reads on the paper, else its ink."""
    accent = look['accent']
    return accent if _contrast(accent, look['paper']) >= 3.5 else look['ink']


def layout_id(value):
    """A known layout id, else the default (old links and typos get one photo)."""
    return value if value in LAYOUTS else DEFAULT_LAYOUT


def _base_data(invitation):
    couple = getattr(invitation, 'couple', None)
    first, second = couple.ordered_names() if couple else ('', '')
    event = og.primary_event(invitation)
    return {
        'pack': invitation.theme,
        'art': _fingerprint(invitation.theme),
        'brand': settings.FRONTEND_URL.split('://', 1)[-1],
        'bride': first.strip(),
        'groom': second.strip(),
        'date': og.date_text(event) if event else '',
        # The couple's font pairing sets the names here too, as on the page.
        **({'font': font} if (font := og._pairing_font(invitation.font_choice)) else {}),
    }


def frame_data(invitation, layout=DEFAULT_LAYOUT):
    """Everything drawn into the frame, and therefore everything the hash covers.
    The couple's names and the date only: never the venue or a guest's name."""
    return {'v': LAYOUT_VERSION, 'layout': layout_id(layout), **_base_data(invitation)}


def card_kind(invitation, asked=''):
    """'photobooth' or 'kamera'. Asked for by name; unnamed (the old single card),
    Kamera Tamu when the couple has it, else Photobooth."""
    if asked in CARD_KINDS:
        return asked
    from . import kamera
    return 'kamera' if kamera.tier(invitation) else 'photobooth'


def card_url(invitation, kind):
    page = f"{settings.FRONTEND_URL.rstrip('/')}/{invitation.slug}/photobooth"
    return page if kind == 'kamera' else page + CARD_QUERY


def card_data(invitation, kind='photobooth'):
    from . import kamera
    owned = kamera.tier(invitation)
    return {'v': CARD_VERSION, 'kind': kind, 'card': card_url(invitation, kind),
            'kamera': owned['roll'] if owned else 0, **_base_data(invitation)}


def page_info(invitation):
    """What the photobooth page needs besides the frames: the layouts, the colours
    it dresses itself in, and the theme and font pairing whose fonts and art it
    loads (the pack's own chunk on the frontend)."""
    look = _look(invitation.theme)
    data = _base_data(invitation)
    return {
        'names': og.names_text(data),
        'date': data['date'],
        'paper': look['paper'],
        'ink': look['ink'],
        'accent': _small_ink(look),
        'theme': invitation.theme,
        'font_choice': invitation.font_choice or '',
        'size': list(SIZE),
        'layouts': [{'id': l['id'], 'label': l['label'], 'windows': l['windows']} for l in _LAYOUTS['layouts']],
    }


def _draw_centred(draw, cx, cy, text, font, fill, tracking=0, stroke=0):
    """Text centred on (cx, cy), with letter-spacing. `stroke` thickens hairline
    label faces (several packs' labels are light weights) for the small lines."""
    x = cx - og._width(font, text, tracking) / 2
    opts = {'font': font, 'fill': fill, 'anchor': 'lm', 'stroke_width': stroke, 'stroke_fill': fill}
    if not tracking:
        draw.text((x, cy), text, **opts)
        return
    for ch in text:
        draw.text((x, cy), ch, **opts)
        x += font.getlength(ch) + tracking


def data_hash(data):
    raw = json.dumps(data, sort_keys=True, ensure_ascii=False).encode('utf-8')
    return hashlib.sha256(raw).hexdigest()[:16]


frame_hash = data_hash


def _corners(image, pack, look, box, scale):
    """The painted corner over the box's top corners, and (smaller, flipped) its bottom ones."""
    corner = _piece(pack, 'frame-corner.webp', round(CORNER_W * scale))
    if corner is None:
        return
    x0, y0, x1, y1 = box
    inset = look.get('cornerInset', 14) - 44   # from the box (the one-photo window starts at x 44)
    left, right = x0 + inset, x1 - inset
    top = y0 - round(60 * scale)
    image.alpha_composite(corner, (left, top))
    image.alpha_composite(ImageOps.mirror(corner), (right - corner.width, top))
    low = corner.resize((round(corner.width * 0.72), round(corner.height * 0.72)), Image.LANCZOS)
    bottom = y1 + round(40 * scale) - low.height
    image.alpha_composite(ImageOps.flip(low), (left, bottom))
    image.alpha_composite(ImageOps.flip(ImageOps.mirror(low)), (right - low.width, bottom))


def _band(image, draw, data, look, top, bottom, width, extra=()):
    """The garland, the couple's names and the date, centred between top and bottom.
    `extra` rows ('text', (line, font), height) follow them."""
    pack = data['pack']
    small_ink = _small_ink(look)
    garland = _piece(pack, 'frame-garland.webp', 520, max_height=120)
    names = og.names_text(data)
    names_font, [names_line] = og._fit_line(pack, 'names', names, width - 140, NAMES_SIZE, pairing=data.get('font', '')) if names else (None, [''])
    date_font, [date_line] = og._fit_line(pack, 'label', data['date'].upper(), width - 180, DATE_SIZE, tracking=0.18) if data['date'] else (None, [''])
    rows = []
    if garland is not None:
        rows.append(('img', garland, garland.height))
    if names_font:
        rows.append(('names', names_font, round(names_font.size * 1.1)))
    if date_font:
        rows.append(('date', date_font, og._line_height(date_font)))
    rows.extend(extra)
    gap = 18
    total = sum(r[2] for r in rows) + gap * (len(rows) - 1)
    y = top + max((bottom - top - total) / 2, 0)
    for kind, obj, h in rows:
        if kind == 'img':
            image.alpha_composite(obj, (round((width - obj.width) / 2), round(y)))
        elif kind == 'names':
            _draw_centred(draw, width / 2, y + h / 2, names_line, obj, look['ink'], 0)
        elif kind == 'date':
            _draw_centred(draw, width / 2, y + h / 2, date_line, obj, small_ink, 0.18 * obj.size, stroke=1)
        else:
            line, font = obj
            _draw_centred(draw, width / 2, y + h / 2, line, font, small_ink, 0.06 * font.size)
        y += h + gap


def _bbox(windows):
    return (min(w[0] for w in windows), min(w[1] for w in windows),
            max(w[2] for w in windows), max(w[3] for w in windows))


def render(data):
    """PNG bytes: the frame with clear windows (see frame_data)."""
    pack = data['pack']
    look = _look(pack)
    layout = LAYOUTS[data['layout']]
    windows, radius, scale = layout['windows'], layout['radius'], layout['cornerScale']
    box = _bbox(windows)

    # The paper band with the windows cut out.
    image = Image.new('RGBA', SIZE, look['paper'])
    hole = Image.new('L', SIZE, 0)
    holes = ImageDraw.Draw(hole)
    for window in windows:
        holes.rounded_rectangle(window, radius=radius, fill=255)
    image.putalpha(ImageOps.invert(hole))
    draw = ImageDraw.Draw(image)
    x0, y0, x1, y1 = box
    draw.rounded_rectangle((x0 - 10, y0 - 10, x1 + 10, y1 + 10), radius=radius + 10,
                           outline=look.get('line', look['accent']), width=3)

    # Top band: the brand, small and tracked.
    font = og._font(pack, 'label', BRAND_SIZE)
    _draw_centred(draw, SIZE[0] / 2, BRAND_Y, data['brand'].upper(), font, _small_ink(look), 0.28 * BRAND_SIZE, stroke=1)

    _corners(image, pack, look, box, scale)
    _band(image, draw, data, look, y1 + 24, SIZE[1] - 40, SIZE[0])

    out = io.BytesIO()
    image.save(out, 'PNG', optimize=True)
    return out.getvalue()


def thumbnail(png):
    """A small WebP of a frame, for the invitation's photobooth teaser."""
    image = Image.open(io.BytesIO(png)).convert('RGBA').resize(THUMB_SIZE, Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, 'WEBP', quality=82)
    return out.getvalue()


QR_SCALE = 4          # drawn this much larger, then scaled down for smooth dots
QR_DOT = 1.06         # a dot's diameter, as a share of the module: neighbours just join (gaps confuse some readers)
QR_LOGO = 0.24        # the initials' disc, as a share of the code's width (H corrects ~30%)


def initials(data):
    """'A&B' from the couple's names (in their order), or '' if either is missing."""
    first, second = data['bride'][:1].upper(), data['groom'][:1].upper()
    return f'{first}&{second}' if first and second else ''


def _qr(url, ink, corner_ink, size, pack, centre='', pairing=''):
    """The QR as rounded dots, its three finder squares in `corner_ink`, and the
    couple's initials on a disc in the middle. Error correction H lets the disc
    cover modules and still scan."""
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0)
    qr.add_data(url)
    qr.make(fit=True)
    matrix = qr.get_matrix()
    n = len(matrix)
    big = size * QR_SCALE
    m = big / n
    image = Image.new('RGBA', (big, big), '#ffffff')
    draw = ImageDraw.Draw(image)

    finders = [(0, 0), (n - 7, 0), (0, n - 7)]
    in_finder = lambda r, c: any(fr <= r < fr + 7 and fc <= c < fc + 7 for fc, fr in finders)
    mid, logo_r = big / 2, big * QR_LOGO / 2
    clear_r = logo_r + m * 0.6   # no dot right against the disc
    for r, row in enumerate(matrix):
        for c, on in enumerate(row):
            if not on or in_finder(r, c):
                continue
            cx, cy = (c + 0.5) * m, (r + 0.5) * m
            if centre and (cx - mid) ** 2 + (cy - mid) ** 2 < clear_r ** 2:
                continue
            d = m * QR_DOT / 2
            draw.ellipse((cx - d, cy - d, cx + d, cy + d), fill=ink)

    for fc, fr in finders:   # a rounded ring of 7 modules round a rounded 3x3 square
        x, y = fc * m, fr * m
        draw.rounded_rectangle((x, y, x + 7 * m - 1, y + 7 * m - 1), radius=1.6 * m, fill=corner_ink)
        draw.rounded_rectangle((x + m, y + m, x + 6 * m - 1, y + 6 * m - 1), radius=1.1 * m, fill="#ffffff")
        draw.rounded_rectangle((x + 2 * m, y + 2 * m, x + 5 * m - 1, y + 5 * m - 1), radius=0.8 * m, fill=corner_ink)

    if centre:
        draw.ellipse((mid - logo_r, mid - logo_r, mid + logo_r, mid + logo_r), fill='#ffffff',
                     outline=corner_ink, width=round(m * 0.45))
        # The body face, not the script: an ornate script is unreadable this small.
        font, [text] = og._fit_line(pack, 'text', centre, logo_r * 1.4, (round(logo_r * 0.72), round(logo_r * 0.36)))
        draw.text((mid, mid), text, font=font, fill=ink, anchor='mm')
    return image.resize((size, size), Image.LANCZOS)


def render_card(data):
    """PNG bytes: the printable A6 card, with a QR to the photobooth page."""
    pack = data['pack']
    look = _look(pack)
    w, h = CARD_SIZE
    image = Image.new('RGBA', CARD_SIZE, look['paper'])
    draw = ImageDraw.Draw(image)
    line = look.get('line', look['accent'])
    draw.rounded_rectangle((44, 44, w - 44, h - 44), radius=34, outline=line, width=3)
    _corners(image, pack, look, (64, 124, w - 64, h - 84), 1.0)

    small_ink = _small_ink(look)
    font = og._font(pack, 'label', BRAND_SIZE)
    _draw_centred(draw, w / 2, 100, data['brand'].upper(), font, small_ink, 0.28 * BRAND_SIZE, stroke=1)

    roll = data.get('kamera')
    if data.get('kind') == 'kamera':
        heading = KAMERA_TITLE
        lines = [line.format(roll=roll) for line in KAMERA_TEXT] if roll else KAMERA_TEXT_TRIAL
    else:
        heading, lines = CARD_TITLE, CARD_TEXT
    title_font, [title] = og._fit_line(pack, 'names', heading, w - 420, (150, 90), pairing=data.get('font', ''))
    _draw_centred(draw, w / 2, 300, title, title_font, look['ink'])
    for i, line_text in enumerate(lines):
        text_font, [line_text] = og._fit_line(pack, 'text', line_text, w - 360, (38, 28))
        _draw_centred(draw, w / 2, 420 + i * 54, line_text, text_font, look['ink'])

    # The QR on a white plate: scanners want dark on light, whatever the paper.
    plate = (w // 2 - 330, 520, w // 2 + 330, 1180)
    draw.rounded_rectangle(plate, radius=28, fill='#ffffff', outline=line, width=3)
    ink = look['ink'] if _contrast(look['ink'], '#ffffff') >= 7 else '#1d1d1d'
    corner_ink = look['accent'] if _contrast(look['accent'], '#ffffff') >= 4.5 else ink
    qr = _qr(data['card'], ink, corner_ink, 520, pack, initials(data), data.get('font', ''))
    image.alpha_composite(qr, (w // 2 - 260, 590))   # a quiet margin of 4+ modules on the plate

    # Between the lower painted corners (each ~240 px wide at the card's edges).
    url_font, [url_line] = og._fit_line(pack, 'label', data['card'].split('://', 1)[-1].split('?', 1)[0], w - 600, (30, 18), tracking=0.06)
    _band(image, draw, data, look, 1200, h - 70, w, extra=[('text', (url_line, url_font), og._line_height(url_font))])

    out = io.BytesIO()
    image.convert('RGB').save(out, 'PNG', optimize=True, dpi=(300, 300))
    return out.getvalue()


def _cached(slug, name, digest, ext, make):
    """MEDIA_ROOT/photobooth/<slug>/<name>-<digest>.<ext>, made once; older renders
    of the same name are removed."""
    folder = Path(settings.MEDIA_ROOT) / 'photobooth' / slug
    path = folder / f'{name}-{digest}.{ext}'
    if not path.is_file():
        folder.mkdir(parents=True, exist_ok=True)
        for stale in folder.glob(f'{name}-*.{ext}'):
            stale.unlink(missing_ok=True)
        tmp = path.with_suffix('.tmp')
        tmp.write_bytes(make())
        tmp.replace(path)
    return path


def ensure_rendered(slug, data, digest):
    return _cached(slug, data['layout'], digest, 'png', lambda: render(data))


def ensure_thumbnail(slug, data, digest):
    frame = ensure_rendered(slug, data, digest)
    return _cached(slug, f"{data['layout']}-thumb", digest, 'webp', lambda: thumbnail(frame.read_bytes()))


def ensure_card(slug, data, digest):
    return _cached(slug, f"card-{data['kind']}", digest, 'png', lambda: render_card(data))
