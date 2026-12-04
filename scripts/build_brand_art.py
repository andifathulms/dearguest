"""Build the brand art (marketing site, login, app chrome) from the Gemini masters.

Masters: design/brand/masters/ (from PROMPT-BRAND-ASSETS.md, "Malam Prada", and
PROMPT-BRAND-BOUTIQUE.md, "Butik Gading": the ivory salon of the light sections;
renamed by content).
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
    # Butik Gading: an ivory wall of gold-edged panels, window light from the upper
    # right, a plinth with plum silk at ~64-94 %; the heading takes the left, over a
    # cream wash in CSS (the panels cross it).
    ('salon-desktop', 'salon-desktop.jpg', 1920),
    ('salon-portrait', 'salon-portrait.jpg', 900),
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
    # Butik Gading (keyed at ~(33, 67, 186)): the oval frame's lozenge band is the key
    # between two gold rules, so it comes out open, gold lozenges floating
    ('plinth', 'plinth.jpg', (34, 66, 186), 900),
    ('frame-corner', 'frame-corner.jpg', (33, 69, 188), 420),
    ('portrait-frame', 'portrait-frame.jpg', (33, 67, 185), 520),
    ('ribbon-seal', 'ribbon-seal.jpg', (32, 67, 184), 1100),
]

# Pressed wallpaper for the light sections: (name, master, page colour, crop, size,
# strength). Both masters repeat already (the damask two medallions across, the
# lattice eight flowers across), so a crop of whole repeats is resized, never blended.
# The relief is re-laid on the exact page colour, so a band and its wallpaper meet
# with no step: out = page + strength * (luma - median luma).
RELIEFS = [
    ('damask-paper', 'damask-tile.jpg', (0xF2, 0xED, 0xE6), 1.0, 440, 0.6),
    ('lattice-porcelain', 'damask-tile-plain.jpg', (0xFB, 0xF9, 0xF6), 0.5, 192, 1.2),
]

# Seamless tiles: (name, master, size, quality).
TILES = [
    ('prada-tile', 'prada-tile.jpg', 384, 74),
    ('gold-leaf', 'gold-leaf.jpg', 512, 74),
]   # paper.jpg came back near-blank, so the porcelain stays flat


# Real editor screenshots for "Kenapa Vowvella" (frontend/scripts/capture-landing.mjs
# writes them to design/brand/shots/, at 2x): (name, shot, crop box in CSS px or None, width).
SHOTS_SRC = ROOT / 'design' / 'brand' / 'shots'
SHOTS_OUT = ROOT / 'frontend' / 'src' / 'brand' / 'shots'
SHOTS = [
    ('editor-live', 'editor-desktop.png', None, 1600),
    ('editor-themes', 'editor-themes.png', None, 1600),
    ('phone-edit', 'editor-phone.png', None, 560),
    ('phone-preview', 'editor-phone-preview.png', None, 560),
    # the product behind the features and the steps: the top of each phone screen (CSS px)
    ('product-cover', 'product-cover.png', (0, 60, 390, 660), 520),
    ('product-gift', 'product-gift.png', (0, 0, 390, 600), 520),
    ('product-guests', 'product-guests.png', (0, 0, 390, 600), 520),
    ('product-usher', 'product-usher.png', (0, 0, 390, 600), 520),
    ('product-send', 'product-send.png', (0, 0, 390, 600), 520),
    ('product-edit', 'editor-phone.png', (0, 282, 390, 842), 520),
]


def build_shots():
    SHOTS_OUT.mkdir(parents=True, exist_ok=True)
    written = []
    for name, shot, box, width in SHOTS:
        img = Image.open(SHOTS_SRC / shot).convert('RGB')
        if box:
            img = img.crop(tuple(v * 2 for v in box))
        written += save_all(resize_w(img, width), SHOTS_OUT, name, ('webp',), {'webp': 84})
    return written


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
    for name, master, page, crop, size, strength in RELIEFS:
        src = Image.open(SRC / master).convert('RGB')
        side = round(src.width * crop)
        luma = np.asarray(src.crop((0, 0, side, side)).resize((size, size), Image.LANCZOS).convert('L'), np.float32)
        delta = (luma - np.median(luma)) * strength
        tile = np.clip(np.array(page, np.float32)[None, None, :] + delta[..., None], 0, 255).astype(np.uint8)
        p = OUT / f'{name}.webp'
        Image.fromarray(tile).save(p, 'WEBP', quality=80, method=6)
        written.append(p)
    for name, master, size, q in TILES:
        # the prada lattice is a real repeat already: keep it whole, only resized
        src = Image.open(SRC / master).convert('RGB')
        tile = src.resize((size, size), Image.LANCZOS) if name == 'prada-tile' else seamless(src, size)
        p = OUT / f'{name}.webp'
        tile.save(p, 'WEBP', quality=q, method=6)
        written.append(p)
    if SHOTS_SRC.exists():
        written += build_shots()
    for p in written:
        with Image.open(p) as im:
            print(f'{p.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {p.stat().st_size // 1024} KB')


if __name__ == '__main__':
    build()
