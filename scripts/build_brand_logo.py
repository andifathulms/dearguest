#!/usr/bin/env python3
"""Build the Vowvella logo, icons and social kit from the painted masters.

    pip install vtracer resvg-py   # once, besides Pillow and numpy
    python3 scripts/build_brand_logo.py

Masters (design/brand/vowvella/masters/, painted in Gemini from
prompts/brand/PROMPT-VOWVELLA-LOGO-SOCIAL.md):
  mark-jasmine-v      the chosen mark: two jasmine strings forming a V
  wordmark-lettering  "Vowvella" in ink on porcelain
  profile, banner, highlights-sheet, story-cover   the social pieces

Outputs:
  design/brand/vowvella/logo/     SVG marks, wordmarks and lockups
  design/brand/vowvella/exports/  PNG renders (the social-image script reads one)
  design/brand/vowvella/icons/    favicons and app icons (copied to frontend/public/)
  design/brand/vowvella/social/   profile picture, banners, highlight covers, story cover
  frontend/src/brand/Logo.jsx     the site header logo

The painted mark and lettering are traced to vector (vtracer). The mark is far
too fine below ~48 px, so favicons and the 26 px header use a small mark drawn
here in code: the same V, three bold buds a side and the flower at the base.
"""
import io
import math
import re
import shutil
import tempfile
from pathlib import Path

import numpy as np
import resvg_py
import vtracer
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / 'design/brand/vowvella'
MASTERS = KIT / 'masters'
PUBLIC = ROOT / 'frontend/public'
FONTS = ROOT / 'frontend/src/brand/fonts'

MALAM = '#17111A'
PORCELAIN = '#FBF9F6'
INK = '#221A1F'
ON_MALAM = '#F3ECE6'
PRADA = '#D2AE62'
PRADA_DEEP = '#8E6A2C'


# --- tracing -----------------------------------------------------------------

def trace(img, keep, **cfg):
    """Trace a posterized RGB image; return the paths whose fill is in `keep`
    (a {traced fill: role} map), each tagged with data-role instead of a fill."""
    c = vtracer.Config()
    c.hierarchical = 'cutout'  # shapes don't overlap, so dropping the background leaves no holes
    c.color_precision = 8
    c.layer_difference = 8
    for k, v in cfg.items():
        setattr(c, k, v)
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp) / 'in.png', Path(tmp) / 'out.svg'
        img.save(src)
        vtracer.convert_file(str(src), str(out), c)
        svg = out.read_text()
    paths = []
    for p in re.findall(r'<path [^>]*/>', svg):
        fill = re.search(r'fill="(#[0-9A-Fa-f]{6})"', p).group(1).upper()
        role = next((r for f, r in keep.items() if close(fill, f)), None)
        if role:
            paths.append(re.sub(r'fill="#[0-9A-Fa-f]{6}"', f'data-role="{role}"', p))
    return paths


def close(a, b, tol=40):
    return sum(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5)) <= tol


def traced_mark():
    """The jasmine V as gold (stems, bud outlines) and ivory (petals) paths."""
    im = Image.open(MASTERS / 'mark-jasmine-v.webp').convert('RGB').crop((264, 232, 760, 804))
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a = np.array(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = np.abs(a - [25, 16, 28]).sum(2) > 110
    gold = ((r + g + b) / 3 < 185) | ((r - b) / np.maximum(r, 1) > 0.36)
    cls = np.zeros(fg.shape, np.uint8)
    cls[fg & gold], cls[fg & ~gold] = 1, 2
    # Gemini shades the buds with gold flecks; a mode filter folds them back into the petal.
    cls = Image.fromarray(cls * 100).filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.ModeFilter(3))
    pal = np.array([[25, 16, 28], [210, 174, 98], [243, 236, 222]], np.uint8)
    poster = Image.fromarray(pal[np.array(cls) // 100])
    return trace(poster, {'#D2AE62': 'gold', '#F3ECDE': 'ivory'}, max_colors=3, filter_speckle=20,
                 corner_threshold=70, path_precision=1, length_threshold=5)


def traced_wordmark():
    im = Image.open(MASTERS / 'wordmark-lettering.webp').convert('L').crop((300, 150, 1495, 440))
    im = im.resize((round(im.width * 1.5), round(im.height * 1.5)), Image.LANCZOS)
    ink = np.where(np.array(im) < 140, 0, 255).astype(np.uint8)
    return trace(Image.fromarray(ink).convert('RGB'), {'#000000': 'ink'}, max_colors=2, filter_speckle=18,
                 corner_threshold=80, path_precision=0, length_threshold=5)


def bbox(body, size):
    """Tight bounds of rendered paths, in user units (renders at 1 unit = 1 px)."""
    w, h = size
    a = np.array(render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>', w, h))[..., 3]
    ys, xs = np.where(a > 8)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


# --- the small mark ----------------------------------------------------------

SMALL_VB = (-4, -4, 108, 120)


def small_mark(stem, bud, petal):
    """The jasmine V for 16-48 px: two stems, three buds a side, the flower at the base.
    Buds and petals take `bud` / `petal` with a stem-coloured outline, so ivory reads as
    jasmine on dark; pass the stem colour for a solid single-colour mark."""
    out = []
    edge = f' stroke="{stem}" stroke-width="2.2"'
    base, sw = (50, 98), 5.2
    for tx, ty in ((9, 8), (91, 8)):
        out.append(f'<path d="M{base[0]} {base[1]}L{tx} {ty}" stroke="{stem}" stroke-width="{sw}" stroke-linecap="round" fill="none"/>')
        dx, dy = tx - base[0], ty - base[1]
        ln = math.hypot(dx, dy)
        ux, uy = dx / ln, dy / ln
        out.append(ellipse(tx + ux * 3, ty + uy * 3, 5.4, 8.6, math.degrees(math.atan2(uy, ux)) + 90, bud, edge))
        side = -1 if tx < 50 else 1
        for i, t in enumerate((0.34, 0.56, 0.78)):
            px, py = base[0] + dx * t, base[1] + dy * t
            s = side if i % 2 == 0 else -side  # out, in, out, like the painting
            bx, by = px - uy * s * 6.5 + ux * 5, py + ux * s * 6.5 + uy * 5  # short twigs: a string of buds, not branches
            out.append(f'<path d="M{px:.1f} {py:.1f}L{bx:.1f} {by:.1f}" stroke="{stem}" stroke-width="{sw * 0.7:.1f}" stroke-linecap="round"/>')
            out.append(ellipse(bx, by, 4.8, 7.4, math.degrees(math.atan2(by - py, bx - px)) + 90, bud, edge))
    fx, fy = 50, 103
    for k in range(5):
        a = -90 + k * 72
        cx, cy = fx + math.cos(math.radians(a)) * 6.2, fy + math.sin(math.radians(a)) * 6.2
        out.append(ellipse(cx, cy, 4.3, 6.6, a + 90, petal, f' stroke="{stem}" stroke-width="1.6"'))
    out.append(f'<circle cx="{fx}" cy="{fy}" r="2.6" fill="{stem}"/>')
    return ''.join(out)


def ellipse(cx, cy, rx, ry, rot, fill, extra=''):
    return (f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx}" ry="{ry}" '
            f'transform="rotate({rot:.1f} {cx:.1f} {cy:.1f})" fill="{fill}"{extra}/>')


# --- SVG assembly ------------------------------------------------------------

def paint(paths, colours):
    """Give each role its colour; a role set to None is dropped."""
    out = []
    for p in paths:
        role = re.search(r'data-role="(\w+)"', p).group(1)
        if colours.get(role):
            out.append(p.replace(f'data-role="{role}"', f'fill="{colours[role]}"'))
    return ''.join(out)


def svg(body, vb, title='Vowvella'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f"{v:g}" for v in vb)}" '
            f'role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')


def render(markup, w, h):
    return Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=markup, width=w, height=h)))).convert('RGBA')


def render_vb(body, vb, height):
    x, y, w, h = vb
    width = round(height * w / h)
    return render(svg(body, vb), width, height)


def lockup(mark_body, mark_vb, word_body, word_vb, gap=0.14, word_scale=0.62):
    """Mark left, wordmark right, the wordmark's height a share of the mark's."""
    mx, my, mw, mh = mark_vb
    wx, wy, ww, wh = word_vb
    s = mh * word_scale / wh
    left = mw + mh * gap
    vb = (0, 0, left + ww * s, mh)
    body = (f'<g transform="translate({-mx:g} {-my:g})">{mark_body}</g>'
            f'<g transform="translate({left:.1f} {(mh - wh * s) / 2:.1f}) scale({s:.4f}) translate({-wx:g} {-wy:g})">{word_body}</g>')
    return body, vb


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


# --- raster helpers ----------------------------------------------------------

def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def on_square(img, size, bg, fill_share, radius=0):
    """Centre `img` on a square of `bg`, scaled to `fill_share` of the side."""
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(canvas).rounded_rectangle((0, 0, size - 1, size - 1), radius, fill=hex_rgb(bg) + (255,))
    k = size * fill_share / max(img.size)
    img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    canvas.alpha_composite(img, ((size - img.width) // 2, (size - img.height) // 2))
    return canvas


def cover(img, w, h, anchor_x=0.5):
    """Scale to cover w x h, then crop; anchor_x 1.0 keeps the right edge."""
    k = max(w / img.width, h / img.height)
    img = img.resize((math.ceil(img.width * k), math.ceil(img.height * k)), Image.LANCZOS)
    x = round((img.width - w) * anchor_x)
    y = (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def font(name, size, weight=None):
    f = ImageFont.truetype(str(FONTS / name), size)
    if weight:
        f.set_variation_by_axes([weight])
    return f


def spaced(draw, xy, text, fnt, fill, tracking):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill, anchor='ls')
        x += fnt.getlength(ch) + tracking


# --- build -------------------------------------------------------------------

def main():
    mark_paths, word_paths = traced_mark(), traced_wordmark()

    raw_mark = paint(mark_paths, {'gold': '#000', 'ivory': '#000'})
    x0, y0, x1, y1 = bbox(raw_mark, (992, 1144))
    pad = 8
    mark_vb = (x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)
    raw_word = paint(word_paths, {'ink': '#000'})
    x0, y0, x1, y1 = bbox(raw_word, (1793, 435))
    word_vb = (x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8)

    marks = {  # name: colours for (gold, ivory)
        'on-malam': (PRADA, ON_MALAM),
        'on-porcelain': (PRADA_DEEP, PORCELAIN),
        'gold': (PRADA, None),  # single colour: the buds become gold outlines
        'ink': (INK, None),
        'white': ('#FFFFFF', None),
    }
    words = {'on-malam': ON_MALAM, 'on-porcelain': INK, 'gold': PRADA, 'ink': INK, 'white': '#FFFFFF'}
    small = {  # stem, buds and petals (too small for pale petals on light)
        'on-malam': (PRADA, ON_MALAM),
        'on-porcelain': (PRADA_DEEP, PRADA_DEEP),
        'gold': (PRADA, PRADA),
        'ink': (INK, INK),
        'white': ('#FFFFFF', '#FFFFFF'),
    }

    logo_dir = KIT / 'logo'
    for old in logo_dir.glob('*.svg'):
        old.unlink()  # the previous kit is in git history
    bodies = {}
    for name, (gold, ivory) in marks.items():
        mb = paint(mark_paths, {'gold': gold, 'ivory': ivory})
        wb = paint(word_paths, {'ink': words[name]})
        sb = small_mark(small[name][0], small[name][1], small[name][1])
        lb, lvb = lockup(mb, mark_vb, wb, word_vb)
        bodies[name] = (mb, wb, sb, lb, lvb)
        write(logo_dir / f'vowvella-mark-{name}.svg', svg(mb, mark_vb))
        write(logo_dir / f'vowvella-mark-small-{name}.svg', svg(sb, SMALL_VB))
        write(logo_dir / f'vowvella-wordmark-{name}.svg', svg(wb, word_vb))
        write(logo_dir / f'vowvella-lockup-{name}.svg', svg(lb, lvb))

    exports = KIT / 'exports'
    exports.mkdir(exist_ok=True)
    for old in exports.glob('*.png'):
        old.unlink()
    mb, wb, sb, lb, lvb = bodies['on-porcelain']
    render_vb(lb, lvb, 300).save(exports / 'lockup-on-porcelain-300.png')  # read by build_social_image.py
    mb, wb, sb, lb, lvb = bodies['on-malam']
    render_vb(lb, lvb, 600).save(exports / 'lockup-on-malam-600.png')
    render_vb(mb, mark_vb, 1024).save(exports / 'mark-on-malam-1024.png')

    # Icons: the small mark up to 32 px, the painted mark above.
    icons = KIT / 'icons'
    for old in icons.glob('*'):
        if old.suffix in ('.png', '.ico', '.svg'):
            old.unlink()
    small_img = render_vb(bodies['on-malam'][2], SMALL_VB, 512)
    big_img = render_vb(bodies['on-malam'][0], mark_vb, 1024)
    out = {
        'favicon-16.png': on_square(small_img, 16, MALAM, 0.86, 3),
        'favicon-32.png': on_square(small_img, 32, MALAM, 0.84, 6),
        'apple-touch-icon.png': on_square(big_img, 180, MALAM, 0.70),
        'icon-192.png': on_square(big_img, 192, MALAM, 0.70),
        'icon-512.png': on_square(big_img, 512, MALAM, 0.70),
        'icon-512-maskable.png': on_square(big_img, 512, MALAM, 0.56),  # inside the 80% safe circle
    }
    for name, img in out.items():
        img.save(icons / name)
    on_square(small_img, 48, MALAM, 0.84, 9).save(
        icons / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    write(icons / 'favicon.svg', svg(
        f'<rect x="-4" y="-10" width="108" height="132" rx="22" fill="{MALAM}"/>'
        f'<g transform="translate(50 56) scale(.82) translate(-50 -56)">{bodies["on-malam"][2]}</g>', (-14, -10, 128, 132)))
    for name in list(out) + ['favicon.ico', 'favicon.svg']:
        shutil.copy(icons / name, PUBLIC / name)

    build_social(bodies)
    write_logo_jsx(word_paths, word_vb)
    print('built logo, icons, social kit and Logo.jsx')


def build_social(bodies):
    social = KIT / 'social'
    social.mkdir(exist_ok=True)

    profile = Image.open(MASTERS / 'profile.webp').convert('RGB')
    profile.resize((1080, 1080), Image.LANCZOS).save(social / 'profile-1080.png')
    profile.resize((320, 320), Image.LANCZOS).save(KIT / 'icons/profile-320.png')

    story = Image.open(MASTERS / 'story-cover.webp').convert('RGB')
    cover(story, 1080, 1920).save(social / 'story-cover-1080x1920.png')

    # Highlight covers: one per cell of the 3 x 2 sheet, centred on its gold ring.
    sheet = Image.open(MASTERS / 'highlights-sheet.webp').convert('RGB')
    a = np.array(sheet).astype(int)
    gold = (a[..., 0] - a[..., 2] > 60) & (a[..., 0] > 120)
    labels = ['tema', 'cara-pesan', 'harga', 'demo', 'testimoni', 'promo']
    cw, ch = sheet.width / 3, sheet.height / 2
    for i, label in enumerate(labels):
        cx0, cy0 = round(i % 3 * cw), round(i // 3 * ch)
        ys, xs = np.where(gold[cy0:cy0 + round(ch), cx0:cx0 + round(cw)])
        mx, my = cx0 + (xs.min() + xs.max()) / 2, cy0 + (ys.min() + ys.max()) / 2
        r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2 / 0.86  # the ring fills 86%
        tile = sheet.crop((round(mx - r), round(my - r), round(mx + r), round(my + r)))
        tile.resize((1080, 1080), Image.LANCZOS).save(social / f'highlight-{i + 1}-{label}.png')

    # Banners: the painted jasmine on the right, the lockup and address on the calm left.
    banner = Image.open(MASTERS / 'banner.webp').convert('RGB')
    lb, lvb = bodies['on-malam'][3], bodies['on-malam'][4]
    for name, (w, h), anchor in (('banner-1500x500', (1500, 500), 0.5), ('banner-facebook-1640x624', (1640, 624), 1.0)):
        img = cover(banner, w, h, anchor).convert('RGBA')
        lock = render_vb(lb, lvb, round(h * 0.24))
        x = round(w * 0.075)
        y = round(h * 0.5 - lock.height * 0.85)
        img.alpha_composite(lock, (x, y))
        draw = ImageDraw.Draw(img)
        label = font('plus-jakarta-sans-var.woff2', round(h * 0.036), 600)
        spaced(draw, (x + 4, y + lock.height + h * 0.11), 'UNDANGAN PERNIKAHAN DIGITAL', label, hex_rgb(PRADA), h * 0.008)
        url = font('instrument-serif-400-italic.woff2', round(h * 0.072))
        draw.text((x + 2, y + lock.height + h * 0.22), 'vowvella.id', font=url, fill=hex_rgb(ON_MALAM), anchor='ls')
        img.convert('RGB').save(social / f'{name}.jpg', quality=90)


def write_logo_jsx(word_paths, word_vb):
    """The header logo: the small mark (gold via --dg-logo-accent) beside the
    wordmark (currentColor), so each page tints it from its own palette."""
    # CSS variables don't work in SVG attributes: the gold arrives as `color`
    # (used through currentColor), the petal fill as a style.
    mark = small_mark('currentColor', 'PETAL', 'PETAL').replace(
        'fill="PETAL"', "style={{ fill: 'var(--dg-logo-petal, #F3ECE6)' }}")
    mark = f"<g style={{{{ color: 'var(--dg-logo-accent, #D2AE62)' }}}}>{mark}</g>"
    word = ''.join(re.sub(r' ?data-role="ink"', '', p) for p in word_paths)
    body, vb = lockup('MARK', SMALL_VB, 'WORD', word_vb, gap=0.16, word_scale=0.58)
    body = body.replace('MARK', mark).replace('WORD', word)
    body = re.sub(r'stroke-width="([^"]+)"', r'strokeWidth="\1"', body)
    body = re.sub(r'stroke-linecap="([^"]+)"', r'strokeLinecap="\1"', body)
    vb_text = ' '.join(f'{v:g}' for v in vb)
    write(ROOT / 'frontend/src/brand/Logo.jsx', f"""// Generated by scripts/build_brand_logo.py from the brand masters; don't edit by hand.
// The jasmine-V mark takes --dg-logo-accent (gold leaf on dark, deep gold on
// light) and --dg-logo-petal; the wordmark is currentColor.
export default function Logo({{ title = 'Vowvella', className = '' }}) {{
  return (
    <svg className={{`dg-logo ${{className}}`}} viewBox="{vb_text}" role="img" aria-label={{title}} fill="currentColor">
      {body}
    </svg>
  )
}}
""")


if __name__ == '__main__':
    main()
