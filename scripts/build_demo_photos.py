#!/usr/bin/env python3
"""Each theme's demo photos (prompts/photos): crop the eight masters to the demo's
slots and write them where seed_demos picks them up.

  design/packs/<id>/photos/{bride,groom,hero,gallery-1..5}.jpg   (git-ignored masters)
  design/photos/set-<mood>/...                                    (a shared set, e.g. set-garden)
    -> backend/apps/invitations/seed_assets/themes/<id>/*.jpg     (committed)
Which themes use which shared set: seed_demos.PHOTO_SETS.

Usage: python3 scripts/build_demo_photos.py [<id> ...]   (default: every pack with photos)
Then deploy: deploy.sh runs seed_demos, which swaps a demo's photos when they changed.
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'packs'
OUT = ROOT / 'backend' / 'apps' / 'invitations' / 'seed_assets' / 'themes'

# name: (width, height, vertical anchor of the crop: 0 keeps the top, 0.5 the middle).
# Portraits keep the faces near the top; the hero's faces sit at 25-45 % of its height.
SLOTS = {
    'bride': (720, 900, 0.3),
    'groom': (720, 900, 0.3),
    'hero': (820, 1400, 0.35),
    **{f'gallery-{n}': (900, 650, 0.5) for n in range(1, 6)},
}


def fit(img, w, h, anchor):
    """Crop to w:h (centred across, `anchor` down), then scale to fit, never up."""
    ratio = w / h
    if img.width / img.height > ratio:   # too wide: trim the sides
        cw = round(img.height * ratio)
        img = img.crop(((img.width - cw) // 2, 0, (img.width - cw) // 2 + cw, img.height))
    else:                                 # too tall: trim top and bottom around the anchor
        ch = round(img.width / ratio)
        top = round((img.height - ch) * anchor)
        img = img.crop((0, top, img.width, top + ch))
    if img.width > w:
        img = img.resize((w, h), Image.LANCZOS)
    return img


def source(pack):
    return ROOT / 'design' / 'photos' / pack if pack.startswith('set-') else SRC / pack / 'photos'


def build(pack):
    src = source(pack)
    missing = [n for n in SLOTS if not (src / f'{n}.jpg').exists()]
    if missing:
        raise SystemExit(f'{pack}: missing {", ".join(missing)} in {src}')
    out = OUT / pack
    out.mkdir(parents=True, exist_ok=True)
    for name, (w, h, anchor) in SLOTS.items():
        img = ImageOps.exif_transpose(Image.open(src / f'{name}.jpg')).convert('RGB')
        img = fit(img, w, h, anchor)
        # no metadata carried over; progressive, like the uploads the app makes
        img.save(out / f'{name}.jpg', 'JPEG', quality=84, optimize=True, progressive=True)
        print(f'{(out / name).relative_to(ROOT)}.jpg  {img.width}x{img.height}  {(out / f"{name}.jpg").stat().st_size // 1024} KB')


if __name__ == '__main__':
    packs = sys.argv[1:] or sorted([p.parent.name for p in SRC.glob('*/photos') if p.is_dir()]
                                   + [p.name for p in (ROOT / 'design' / 'photos').glob('set-*') if p.is_dir()])
    for pack in packs:
        build(pack)
