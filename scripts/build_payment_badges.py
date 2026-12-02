#!/usr/bin/env python3
"""Cut the painted fallback payment badges (prompts/brand/PROMPT-PAYMENT-BADGES.md,
Part B) from their 2x2 sheet on cobalt into frontend/public/payment/<kind>.webp.

PaymentLogo.jsx shows them when an account has no official logo and no drawn
brand badge: bank -> building, ewallet -> phone, qris -> QR; the gift-address
card -> envelope. Master: design/brand/payment/payment-badges-sheet.webp (local).

Usage: python3 scripts/build_payment_badges.py
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_pack_art import key, trim  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
MASTER = ROOT / 'design' / 'brand' / 'payment' / 'payment-badges-sheet.webp'
OUT = ROOT / 'frontend' / 'public' / 'payment'
NAMES = ('bank', 'ewallet', 'qris', 'envelope')   # top-left, top-right, bottom-left, bottom-right
HEIGHT = 96   # shown 32 px tall: 3x for sharp phone screens


def main():
    sheet = Image.open(MASTER).convert('RGB')
    a = np.asarray(sheet)
    corners = np.concatenate([a[:24, :24].reshape(-1, 3), a[:24, -24:].reshape(-1, 3),
                              a[-24:, :24].reshape(-1, 3), a[-24:, -24:].reshape(-1, 3)])
    bg = tuple(int(v) for v in np.median(corners, 0))
    cut = key(sheet, bg, (26, 64), 2, despill=True)   # no blue in the palette
    w, h = cut.size
    OUT.mkdir(parents=True, exist_ok=True)
    for i, name in enumerate(NAMES):
        x, y = (i % 2) * w // 2, (i // 2) * h // 2
        piece = trim(cut.crop((x, y, x + w // 2, y + h // 2)), pad=4)
        piece = piece.resize((round(piece.width * HEIGHT / piece.height), HEIGHT), Image.LANCZOS)
        piece.save(OUT / f'{name}.webp', 'WEBP', quality=90, method=6)
        print(f'{name}: {piece.size}, key {bg}')


if __name__ == '__main__':
    main()
