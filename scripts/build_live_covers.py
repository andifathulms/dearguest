#!/usr/bin/env python3
"""The landing hero's live covers: each pack's text-free cover painting
(frontend/src/themes/packs/<id>/assets/cover-bg.webp), resized to 540 px wide
for the brand pages, where the visitor's own names are set over it
(frontend/src/brand/LiveCover.jsx), plus a 96 px round-crop "dot" per cover for
the theme picker (a full painting per dot cost the landing ~300 KB). Rerun after
a pack's cover-bg changes.

    python3 scripts/build_live_covers.py [id ...]
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PACKS = ROOT / 'frontend/src/themes/packs'
OUT = ROOT / 'frontend/src/brand/art/covers'
DEFAULT = ['sage', 'javanese', 'minang', 'floral', 'navy', 'bali']   # LiveCover.jsx: LIVE

def main(ids):
    OUT.mkdir(parents=True, exist_ok=True)
    for pid in ids:
        im = Image.open(PACKS / pid / 'assets/cover-bg.webp').convert('RGB')
        im = im.resize((540, round(540 * im.height / im.width)), Image.LANCZOS)
        dest = OUT / f'{pid}.webp'
        im.save(dest, 'WEBP', quality=80, method=6)
        print(f'{dest.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {dest.stat().st_size // 1024} KB')
        # the picker's dot: a square from near the top (the CSS showed 50% 12%)
        w, h = im.size
        y = round(0.12 * (h - w))
        dot = im.crop((0, y, w, y + w)).resize((96, 96), Image.LANCZOS)
        dot_dest = OUT / f'{pid}-dot.webp'
        dot.save(dot_dest, 'WEBP', quality=78, method=6)
        print(f'{dot_dest.relative_to(ROOT)}  96x96  {dot_dest.stat().st_size // 1024} KB')

if __name__ == '__main__':
    main(sys.argv[1:] or DEFAULT)
