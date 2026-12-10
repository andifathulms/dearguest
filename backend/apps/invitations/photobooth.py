"""Photobooth frame (1080x1920 transparent PNG) for guests' own photos at the event.

The guest's browser lays the frame over their photo (components/ui/Photobooth.jsx):
the photo never reaches the server. The frame is a band of the pack's paper colour
round a clear window: "vowvella.id" in the top band, the pack's painted corners
reaching over the photo, and the garland, the couple's names and the date in the
bottom band.

Layout per pack: `theme.json → photobooth` (corner, garland, paper, ink, accent,
line), copied with the og fonts into og_assets/<pack>/ by scripts/sync_themes.py.
Renders are cached on disk by a hash of everything drawn."""
import hashlib
import io
import json
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from PIL import Image, ImageDraw, ImageOps

from . import og

SIZE = (1080, 1920)
# The clear window the photo shows through (x0, y0, x1, y1). Photobooth.jsx
# draws the photo into the same box: keep the two in step.
WINDOW = (44, 160, 1036, 1490)
RADIUS = 28
LAYOUT_VERSION = 1

BRAND_Y = 82
BRAND_SIZE = 32
CORNER_W = 330
NAMES_SIZE = (128, 60)
DATE_SIZE = (40, 26)


def _pack_dir(pack):
    d = og.ASSETS / pack if pack else None
    return d if d and (d / 'frame.json').is_file() else None


def available(pack):
    return _pack_dir(pack) is not None


@lru_cache(maxsize=None)
def _layout(pack):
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


def _small_ink(layout):
    """The colour for the brand and the date, set small: the pack's accent where it
    reads on the paper, else its ink."""
    accent = layout['accent']
    return accent if _contrast(accent, layout['paper']) >= 3.5 else layout['ink']


def frame_data(invitation):
    """Everything drawn into the frame, and therefore everything the hash covers.
    The couple's names and the date only: never the venue or a guest's name."""
    couple = getattr(invitation, 'couple', None)
    first, second = couple.ordered_names() if couple else ('', '')
    event = og.primary_event(invitation)
    return {
        'v': LAYOUT_VERSION,
        'pack': invitation.theme,
        'art': _fingerprint(invitation.theme),
        'brand': settings.FRONTEND_URL.split('://', 1)[-1],
        'bride': first.strip(),
        'groom': second.strip(),
        'date': og.date_text(event) if event else '',
        # The couple's font pairing sets the names here too, as on the page.
        **({'font': font} if (font := og._pairing_font(invitation.font_choice)) else {}),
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


def frame_hash(data):
    raw = json.dumps(data, sort_keys=True, ensure_ascii=False).encode('utf-8')
    return hashlib.sha256(raw).hexdigest()[:16]


def render(data):
    """PNG bytes: the frame with a clear window (see frame_data)."""
    pack = data['pack']
    layout = _layout(pack)
    x0, y0, x1, y1 = WINDOW

    # The paper band with the window cut out.
    image = Image.new('RGBA', SIZE, layout['paper'])
    hole = Image.new('L', SIZE, 0)
    ImageDraw.Draw(hole).rounded_rectangle(WINDOW, radius=RADIUS, fill=255)
    image.putalpha(ImageOps.invert(hole))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((x0 - 10, y0 - 10, x1 + 10, y1 + 10), radius=RADIUS + 10,
                           outline=layout.get('line', layout['accent']), width=3)

    # Top band: the brand, small and tracked.
    font = og._font(pack, 'label', BRAND_SIZE)
    small_ink = _small_ink(layout)
    _draw_centred(draw, SIZE[0] / 2, BRAND_Y, data['brand'].upper(), font, small_ink, 0.28 * BRAND_SIZE, stroke=1)

    # The painted corners reach over the window's top corners, and (flipped) its bottom ones.
    corner = _piece(pack, 'frame-corner.webp', CORNER_W)
    if corner is not None:
        inset = layout.get('cornerInset', 14)
        image.alpha_composite(corner, (inset, y0 - 60))
        image.alpha_composite(ImageOps.mirror(corner), (SIZE[0] - inset - corner.width, y0 - 60))
        low = corner.resize((round(corner.width * 0.72), round(corner.height * 0.72)), Image.LANCZOS)
        image.alpha_composite(ImageOps.flip(low), (inset, y1 + 40 - low.height))
        image.alpha_composite(ImageOps.flip(ImageOps.mirror(low)), (SIZE[0] - inset - low.width, y1 + 40 - low.height))

    # Bottom band: garland, names, date.
    band_top, band_bottom = y1 + 24, SIZE[1] - 40
    garland = _piece(pack, 'frame-garland.webp', 520, max_height=120)
    names = og.names_text(data)
    names_font, [names_line] = og._fit_line(pack, 'names', names, 940, NAMES_SIZE, pairing=data.get('font', '')) if names else (None, [''])
    date_font, [date_line] = og._fit_line(pack, 'label', data['date'].upper(), 900, DATE_SIZE, tracking=0.18) if data['date'] else (None, [''])
    rows = []
    if garland is not None:
        rows.append(('img', garland, garland.height))
    if names_font:
        rows.append(('names', names_font, round(names_font.size * 1.1)))
    if date_font:
        rows.append(('date', date_font, og._line_height(date_font)))
    gap = 18
    total = sum(r[2] for r in rows) + gap * (len(rows) - 1)
    y = band_top + max((band_bottom - band_top - total) / 2, 0)
    for kind, obj, h in rows:
        if kind == 'img':
            image.alpha_composite(obj, (round((SIZE[0] - obj.width) / 2), round(y)))
        elif kind == 'names':
            _draw_centred(draw, SIZE[0] / 2, y + h / 2, names_line, obj, layout['ink'], 0)
        else:
            _draw_centred(draw, SIZE[0] / 2, y + h / 2, date_line, obj, small_ink, 0.18 * obj.size, stroke=1)
        y += h + gap

    out = io.BytesIO()
    image.save(out, 'PNG', optimize=True)
    return out.getvalue()


def ensure_rendered(slug, data, digest):
    path = Path(settings.MEDIA_ROOT) / 'photobooth' / slug / f'{digest}.png'
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        for stale in path.parent.glob('*.png'):
            stale.unlink(missing_ok=True)
        tmp = path.with_suffix('.tmp')
        tmp.write_bytes(render(data))
        tmp.replace(path)
    return path
