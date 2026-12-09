"""Instagram-story cards (1080x1920 JPEG) drawn on each pack's portrait cover.

Two kinds, both public once the invitation is (the owner can preview a draft):
- `couple`: "Save the Date" with the names and date, for the couple's own story;
- `guest`: "Sampai jumpa di hari bahagia", offered to guests after they RSVP.

Only the names, the date and the invitation's short link are drawn: never the
venue, the time or a guest's name, since a story is seen by strangers. The
Vowvella link sits at the bottom on every card.

Layout per pack: `theme.json → story` (box, ink, accent, shadow, plate,
ornament), copied with the cover and the og fonts into og_assets/<pack>/ by
scripts/sync_themes.py. Packs without the block have no story card (404).
Renders are cached on disk by a hash of everything drawn, like og.py."""
import hashlib
import io
import json
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from PIL import Image, ImageDraw, ImageFilter, ImageOps

from . import og
from .copy import t

SIZE = (1080, 1920)
KINDS = ('couple', 'guest')
MAX_BYTES = 900 * 1024
LAYOUT_VERSION = 1

NAMES_SIZE = (200, 52)
# Script faces carry tall ascenders and swashes in their metrics: rows are
# spaced by the font size instead, and drawn centred on the row.
NAMES_ROW = 1.08
AMP_ROW = 0.8
AMP_SCALE = 0.65
LABEL_SIZE = (38, 22)
LABEL_WIDTH = 0.8
DATE_SIZE = (50, 30)
LINK_SIZE = 32
GAP = 26
# Instagram covers the top ~14% (profile bar) and the bottom ~12% (reply bar):
# the link pill sits just above the bottom one.
LINK_CENTRE_Y = 1610


# ---- assets ----------------------------------------------------------------

def _pack_dir(pack):
    d = og.ASSETS / pack if pack else None
    return d if d and (d / 'story.json').is_file() else None


def available(pack):
    return _pack_dir(pack) is not None


@lru_cache(maxsize=None)
def _layout(pack):
    return json.loads((_pack_dir(pack) / 'story.json').read_text(encoding='utf-8'))


@lru_cache(maxsize=None)
def _fingerprint(pack):
    h = hashlib.sha256()
    for name in ('story.json', 'story.jpg', 'story-ornament.webp', 'names.woff2', 'label.woff2', 'text.woff2'):
        f = _pack_dir(pack) / name
        if f.is_file():
            h.update(name.encode())
            h.update(f.read_bytes())
    return h.hexdigest()[:12]


def _background(pack):
    """The portrait cover scaled to fill 1080x1920, cropped about its centre."""
    image = Image.open(_pack_dir(pack) / 'story.jpg').convert('RGB')
    return ImageOps.fit(image, SIZE, Image.LANCZOS, centering=(0.5, 0.5))


def _ornament(pack, width):
    f = _pack_dir(pack) / 'story-ornament.webp'
    if not f.is_file():
        return None
    image = Image.open(f).convert('RGBA')
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


# ---- what the card says ----------------------------------------------------

def short_link(slug):
    host = settings.FRONTEND_URL.split('://', 1)[-1]
    return f'{host}/{slug}'


def card_data(invitation, kind):
    """Everything drawn into the card, and therefore everything the hash covers."""
    variant = invitation.copy_variant
    couple = getattr(invitation, 'couple', None)
    first, second = couple.ordered_names() if couple else ('', '')
    event = og.primary_event(invitation)
    return {
        'v': LAYOUT_VERSION,
        'kind': kind,
        'pack': invitation.theme,
        'art': _fingerprint(invitation.theme),
        'label': t(f'story.label.{kind}', variant),
        'bride': first.strip(),
        'groom': second.strip(),
        'date': og.date_text(event) if event else '',
        'link': short_link(invitation.slug),
        **({'font': font} if (font := og._pairing_font(invitation.font_choice)) else {}),
    }


def card_hash(data):
    raw = json.dumps(data, sort_keys=True, ensure_ascii=False).encode('utf-8')
    return hashlib.sha256(raw).hexdigest()[:16]


# ---- drawing ---------------------------------------------------------------

def _names_lines(pack, data, max_w, hi):
    """[(font, text)]: 'Bride' / '&' / 'Groom' stacked, the ampersand smaller.
    Both names share one size, the largest at which the longer one fits."""
    pairing = data.get('font', '')
    names = [n for n in (data['bride'], data['groom']) if n]
    if not names:
        return []
    lo = NAMES_SIZE[1]
    size = lo
    for s in range(hi, lo - 1, -4):
        font = og._font(pack, 'names', s, pairing)
        if all(og._width(font, n) <= max_w for n in names):
            size = s
            break
    font = og._font(pack, 'names', size, pairing)
    lines = [(font, og._ellipsize(font, names[0], max_w))]
    if len(names) == 2:
        lines.append((og._font(pack, 'names', round(size * AMP_SCALE), pairing), '&'))
        lines.append((font, og._ellipsize(font, names[1], max_w)))
    return lines


def _blocks(pack, data, max_w, names_hi, ornament):
    """Top to bottom: ('text', font, text, colour, tracking, row height) or
    ('image', img, height)."""
    out = []
    # The label is the widest line in tracked capitals; it keeps clear of art
    # that frames the box's top corners (garlands, vines).
    font, [label] = og._fit_line(pack, 'label', data['label'].upper(), round(max_w * LABEL_WIDTH), LABEL_SIZE, tracking=0.2)
    out.append(('text', font, label, 'accent', 0.2, og._line_height(font)))
    for font, text in _names_lines(pack, data, max_w, names_hi):
        row = font.size * (AMP_ROW if text == '&' else NAMES_ROW)
        out.append(('text', font, text, 'ink', 0, round(row)))
    if ornament is not None:
        out.append(('image', ornament, ornament.height))
    if data['date']:
        font, [date] = og._fit_line(pack, 'text', data['date'], max_w, DATE_SIZE)
        out.append(('text', font, date, 'ink', 0, og._line_height(font)))
    return out


def _draw_centred(draw, cx, cy, text, font, fill, tracking):
    """Text centred on (cx, cy), with letter-spacing."""
    w = og._width(font, text, tracking)
    x = cx - w / 2
    if not tracking:
        draw.text((x, cy), text, font=font, fill=fill, anchor='lm')
        return
    for ch in text:
        draw.text((x, cy), ch, font=font, fill=fill, anchor='lm')
        x += font.getlength(ch) + tracking


def _glow(layer, radius, strength):
    alpha = layer.getchannel('A').filter(ImageFilter.GaussianBlur(radius))
    shadow = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    shadow.putalpha(alpha.point(lambda a: int(a * strength)))
    return shadow


def _link_pill(pack, layout, text):
    """A rounded plate in the page colour with the short link: readable over
    any art at the bottom of the cover."""
    layer = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    font = og._font(pack, 'label', LINK_SIZE)
    tracking = 0.06 * LINK_SIZE
    w = og._width(font, text, tracking)
    h = og._line_height(font)
    pad_x, pad_y = 40, 18
    x0 = (SIZE[0] - w) / 2 - pad_x
    y0 = LINK_CENTRE_Y - h / 2 - pad_y
    box = (x0, y0, SIZE[0] - x0, LINK_CENTRE_Y + h / 2 + pad_y)
    plate = layout.get('plate')
    if plate:
        draw.rounded_rectangle(box, radius=(box[3] - box[1]) / 2, fill=plate)
    _draw_centred(draw, SIZE[0] / 2, LINK_CENTRE_Y, text, font, layout.get('link', layout['ink']), tracking)
    return layer


def render(data):
    """JPEG bytes for the card described by `data` (see card_data)."""
    pack = data['pack']
    layout = _layout(pack)
    x0, y0, x1, y1 = layout['box']
    max_w = x1 - x0
    ornament = _ornament(pack, round(max_w * layout.get('ornamentWidth', 0.5))) if layout.get('ornament') else None
    for names_hi in range(NAMES_SIZE[0], NAMES_SIZE[1] - 1, -8):
        blocks = _blocks(pack, data, max_w, names_hi, ornament)
        heights = [b[-1] for b in blocks]
        total = sum(heights) + GAP * (len(blocks) - 1)
        if total <= y1 - y0:
            break
    y = y0 + max((y1 - y0 - total) // 2, 0)

    text_layer = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(text_layer)
    images = []
    for block, h in zip(blocks, heights):
        if block[0] == 'image':
            images.append((block[1], (round(x0 + (max_w - block[1].width) / 2), round(y))))
        else:
            _, font, text, colour, tracking, _ = block
            _draw_centred(draw, x0 + max_w / 2, y + h / 2, text, font, layout[colour], tracking * font.size)
        y += h + GAP

    image = _background(pack).convert('RGBA')
    for ornament_img, xy in images:
        image.alpha_composite(ornament_img, xy)
    if layout.get('shadow'):
        image = Image.alpha_composite(image, _glow(text_layer, 9, 0.6))
    image = Image.alpha_composite(image, text_layer)
    image = Image.alpha_composite(image, _link_pill(pack, layout, data['link'])).convert('RGB')

    for quality in (90, 86, 80, 74):
        out = io.BytesIO()
        image.save(out, 'JPEG', quality=quality, optimize=True, progressive=True)
        if out.tell() <= MAX_BYTES:
            break
    return out.getvalue()


# ---- storage ---------------------------------------------------------------

def ensure_rendered(slug, data, digest):
    """The file for this card, rendered on first request; older renders of the
    same card are removed."""
    path = Path(settings.MEDIA_ROOT) / 'story' / slug / data['kind'] / f'{digest}.jpg'
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        for stale in path.parent.glob('*.jpg'):
            stale.unlink(missing_ok=True)
        tmp = path.with_suffix('.tmp')
        tmp.write_bytes(render(data))
        tmp.replace(path)
    return path
