"""Build the brand art (marketing site, login, app chrome) from the Gemini masters.

Masters: design/brand/masters/ (from PROMPT-BRAND-ASSETS.md, renamed by content).
Output:  frontend/src/brand/art/

The pack pipeline's helpers (key, trim, seamless) do the work; the brand is not a pack,
so it has its own short recipe here.

    python3 scripts/build_brand_art.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

from build_pack_art import key, resize_w, save_all, seamless, trim

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'brand' / 'masters'
OUT = ROOT / 'frontend' / 'src' / 'brand' / 'art'

# Full paintings: (name, master, width). Each is plum night with its calm area kept
# plain (#17111A-ish), so the CSS lays the text straight on it.
#   hero-bg-desktop  gilded silk on the right ~40 %, calm left ~58 %
#   hero-bg-portrait silk across the bottom ~34 %, calm 14-64 %
#   stage-drape      folds with a pool of light at ~45 %, a gold hem along the bottom
#   closing-desktop  lamps, jasmine and silk along the bottom ~24 %, calm centre
PAINTINGS = [
    ('hero-bg-desktop', 'hero-bg-desktop.jpg', 1920),
    ('hero-bg-portrait', 'hero-bg-portrait.jpg', 900),
    ('stage-drape', 'stage-drape.jpg', 1600),
    ('closing-desktop', 'closing-desktop.jpg', 1920),
]

# Bands of a painting, for the phone hero, which is far taller than 9:16: the jasmine
# at the top and the silk at the bottom, each fading into the plum between them.
# (name, master, y0, y1, fade edge, fade fraction, width)
BANDS = [
    ('hero-phone-top', 'hero-bg-portrait.jpg', 0.0, 0.2, 'bottom', 0.3, 900),
    ('hero-phone-bottom', 'hero-bg-portrait.jpg', 0.5, 1.0, 'top', 0.3, 900),
]

# Cut-outs on cobalt: (name, master, key colour, width).
KEYED = [
    ('melati-corner', 'melati-corner.jpg', (35, 62, 201), 640),
    ('melati-garland', 'melati-garland.jpg', (35, 62, 201), 1100),
    ('wax-seal', 'wax-seal.jpg', (34, 61, 200), 240),
]

# Seamless tiles: (name, master, size, quality).
TILES = [
    ('prada-tile', 'prada-tile.jpg', 384, 74),
    ('gold-leaf', 'gold-leaf.jpg', 512, 74),
]   # paper.jpg came back near-blank, so the porcelain stays flat


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    written = []
    for name, master, width in PAINTINGS:
        img = resize_w(Image.open(SRC / master).convert('RGB'), width)
        written += save_all(img, OUT, name, ('webp',))
    for name, master, y0, y1, edge, fade, width in BANDS:
        img = Image.open(SRC / master).convert('RGB')
        band = resize_w(img.crop((0, round(y0 * img.height), img.width, round(y1 * img.height))), width)
        h = band.height
        ramp = np.clip(np.arange(h) / max(fade * h, 1), 0, 1)
        if edge == 'bottom':
            ramp = ramp[::-1]
        ramp = ramp * ramp * (3 - 2 * ramp)
        band.putalpha(Image.fromarray((np.repeat(ramp[:, None], band.width, 1) * 255).astype(np.uint8)))
        written += save_all(band, OUT, name, ('webp',))
    for name, master, bg, width in KEYED:
        # blue despill: the palette has no blues (plum, gold, ivory, leaf green)
        img = trim(key(Image.open(SRC / master), bg, (26, 64), 2, False, True))
        written += save_all(resize_w(img, width), OUT, name, ('webp',))
    for name, master, size, q in TILES:
        # the prada lattice is a real repeat already: keep it whole, only resized
        src = Image.open(SRC / master).convert('RGB')
        tile = src.resize((size, size), Image.LANCZOS) if name == 'prada-tile' else seamless(src, size)
        p = OUT / f'{name}.webp'
        tile.save(p, 'WEBP', quality=q, method=6)
        written.append(p)
    for p in written:
        with Image.open(p) as im:
            print(f'{p.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {p.stat().st_size // 1024} KB')


if __name__ == '__main__':
    build()
