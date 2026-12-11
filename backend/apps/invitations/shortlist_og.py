"""The link preview of a shared theme shortlist: /tema?pilihan=a,b,c.

The gallery's "Kirim ke pasangan" sends that link on WhatsApp. Link-preview
crawlers asking for it get this tag page (nginx routes them here, like
invitation links); people get the SPA, which restores the list. The image shows
up to three of the chosen covers, from the catalogue's preview stills
(og_assets/_previews, copied by scripts/sync_themes.py).
"""
import hashlib
import io
import re
from functools import lru_cache

from django.conf import settings
from django.http import Http404, HttpResponse
from PIL import Image, ImageDraw, ImageFont

from . import og, themes
from .share_views import _render

MAX = 3
PREVIEWS = og.ASSETS / '_previews'
TITLE = 'Pilihan tema undangan kita'
INK, GOLD, SOFT = (245, 238, 214), (201, 168, 76), (190, 180, 168)
BG = (23, 17, 26)


def chosen(raw):
    """The valid, distinct theme ids in `raw` (comma-separated), at most three."""
    out = []
    for tid in re.split(r'[,.\s]+', raw or ''):
        entry = themes.get(tid)
        if entry and entry.get('status') != 'hidden' and tid not in out and (PREVIEWS / f'{tid}.webp').is_file():
            out.append(tid)
    return out[:MAX]


def _names(ids):
    return [themes.get(t)['name'] for t in ids]


def page(request):
    ids = chosen(request.GET.get('pilihan'))
    url = f"{settings.FRONTEND_URL}/tema" + (f"?pilihan={','.join(ids)}" if ids else '')
    if not ids:
        return _render('Galeri tema · Vowvella', 'Tema undangan pernikahan berlukis, lengkap dengan nama setiap tamu.', url)
    names = _names(ids)
    desc = f"{', '.join(names[:-1])} atau {names[-1]}? Buka untuk melihat dan memilih bersama." if len(names) > 1 else f"{names[0]}: buka untuk melihat temanya."
    image = f"{settings.FRONTEND_URL}/og/pilihan/{'.'.join(ids)}.jpg"
    return _render(TITLE, desc, url, image=image)


@lru_cache(maxsize=None)
def _font(role, size):
    return ImageFont.truetype(str(og.ASSETS / '_generic' / f'{role}.woff2'), size, layout_engine=ImageFont.Layout.RAQM)


def _rounded(img, radius):
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], radius, fill=255)
    out = Image.new('RGBA', img.size)
    out.paste(img, (0, 0), mask)
    return out


@lru_cache(maxsize=64)
def render(key):
    ids = chosen(key)
    if not ids:
        raise Http404
    W, H = og.SIZE
    canvas = Image.new('RGB', (W, H), BG)
    draw = ImageDraw.Draw(canvas)
    label = _font('label', 22)
    draw.text((60, 54), TITLE.upper(), font=label, fill=GOLD)
    # The covers, side by side, the top of each (where its title sits).
    tile_w, tile_h, gap = 215, 380, 26
    total = len(ids) * tile_w + (len(ids) - 1) * gap
    x0, y0 = 450 + max(0, (W - 60 - 450 - total) // 2), 112   # centred in the right-hand area
    names = _names(ids)
    for i, tid in enumerate(ids):
        im = Image.open(PREVIEWS / f'{tid}.webp').convert('RGB')
        scale = tile_w / im.width
        im = im.resize((tile_w, round(im.height * scale)), Image.LANCZOS).crop((0, 0, tile_w, tile_h))
        x = x0 + i * (tile_w + gap)
        canvas.paste(_rounded(im, 18), (x, y0), _rounded(im, 18))
        name = _font('text', 24)
        draw.text((x + tile_w / 2, y0 + tile_h + 34), names[i], font=name, fill=INK, anchor='mm')
    # The left column: a question, and the brand.
    q = _font('names', 56 if len(ids) > 1 else 64)
    lines = ['Yang mana', 'pilihanmu?'] if len(ids) > 1 else ['Bagaimana', 'menurutmu?']
    for n, line in enumerate(lines):
        draw.text((60, 240 + n * 76), line, font=q, fill=INK)
    draw.text((60, H - 70), 'vowvella.id', font=_font('text', 24), fill=SOFT)
    out = io.BytesIO()
    canvas.save(out, 'JPEG', quality=86, optimize=True, progressive=True)
    return out.getvalue()


def image(request, key):
    data = render(key)
    resp = HttpResponse(data, content_type='image/jpeg')
    resp['Cache-Control'] = 'public, max-age=86400'
    resp['ETag'] = hashlib.sha1(data).hexdigest()[:16]
    return resp
