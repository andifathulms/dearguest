# Payment badges: bank and e-wallet logos for the gift cards

**What this is for.** The gift section ("Amplop digital") shows a small badge beside each account. The badge comes
from one of three places, best first:

1. **An official logo** the owner uploads in **backoffice → Pembayaran → Logo bank** (`PaymentBadge`). A card whose
   bank name matches the badge's name or one of its keywords (whole words) shows it.
2. **A drawn badge** in code (`PaymentLogo.jsx`): the brand colour with the name typed on it. It covers 17 common banks
   and wallets.
3. **A plain card icon** for any other bank.

This file covers 1 (Part A) and gives an optional painted replacement for 3 (Part B).

---

## Part A: official logos. Collect them; don't generate them

**Don't ask Gemini to draw a bank's logo.**
- It will misdraw it: wrong letterforms, a near-miss colour, an extra swoosh.
- A bank logo that looks almost right, on a page that shows an account number, reads as a scam to a careful guest.
- The bank owns the mark. Showing its real logo to say "this account is at BCA" is ordinary use; publishing an AI
  imitation of it is not.

**Where to get each one**
- The bank's own site: the press or media page ("Media", "Siaran Pers", "Brand assets"), or the logo in the site
  header (right-click → open the image; an SVG often loads this way).
- Wikimedia Commons (`commons.wikimedia.org`, search "Logo BCA"). Most Indonesian bank logos are there as SVG. Read
  the file page: it says the logo is a trademark. That is fine for identifying the bank; don't alter it.
- For QRIS, use the official mark from Bank Indonesia / ASPI's QRIS guidelines.

**How to prepare each file** (the page shows it 32 px tall and at most 120 px wide; 3× covers sharp phone screens):

| | |
|---|---|
| Format | **PNG with a transparent background** (WebP also works). SVG isn't accepted: export the SVG to PNG first. |
| Canvas | **360 × 96 px**, the logo centred, about **8 px clear space** on every side. A square mark (e.g. a wallet's icon) can use **96 × 96**. |
| Colour | The logo's own full-colour version. If it's white-on-colour only, keep its coloured tile. |
| Don't | Crop into the mark, recolour, stretch, add a shadow or a border. |

A quick way to make the PNG: open the SVG in a browser, take a screenshot at 3×, or use any "SVG to PNG" tool set
to 96 px tall. Then trim to the canvas above.

**What to fill in the backoffice** (name, then keywords: the other ways couples type it, comma-separated):

| Name | Keywords |
|---|---|
| BCA | bank central asia, klikbca, bca syariah |
| Mandiri | bank mandiri, livin |
| BRI | bank rakyat indonesia, brimo |
| BNI | bank negara indonesia, bni syariah |
| BSI | bank syariah indonesia, syariah indonesia |
| CIMB Niaga | cimb, octo |
| Permata | permatabank, bank permata |
| Danamon | bank danamon, d-bank |
| BTN | bank tabungan negara |
| Jago | bank jago |
| SeaBank | sea bank |
| blu | blu by bca, bca digital |
| Jenius | btpn, smbc indonesia |
| Bank Muamalat | muamalat |
| OCBC | ocbc nisp, nisp |
| Maybank | maybank indonesia |
| Bank DKI | dki |
| Bank BJB | bjb |
| Bank Jatim | jatim |
| GoPay | gopay, go-pay |
| OVO | ovo |
| DANA | dana |
| ShopeePay | shopee pay, shopee |
| LinkAja | link aja |
| QRIS | qris |

Order matters when two badges could match one name (e.g. "BCA Syariah"): put the more specific badge first, or
upload a separate "BCA Syariah" badge with its own logo.

---

## Part B (optional): painted badges for banks without a logo

Today an unknown bank shows a plain card outline. These four small paintings can replace it, in Vowvella's own style,
with **no bank's name or mark** on them. Wiring them in is a small code change (a fallback image per kind); tell me
when they are ready.

**How to use**
1. Open **one** Gemini chat and paste **Prompt B0** first.
2. Paste B1. It asks for all four on one sheet, so they match. If one is off, ask for that one again in the same chat.
3. Drop the image into the repo's `assets/` folder and tell me "payment badges".

**Cut-outs use flat cobalt blue #2340C8.** The palette has no blue, so the build can key it out cleanly. Keep it flat
to every edge.

### Prompt B0: style brief

```
I need a small set of icons for a premium Indonesian digital wedding invitation called Vowvella. Every image in this chat must share ONE consistent style. Remember this brief:

STYLE
- Small, refined emblems painted in gouache with real gold-leaf highlights, like the foil details on a printed wedding invitation. Clean silhouettes that read at 32 pixels tall. Gentle volume: light from the upper left, a soft shadow side.
- NOT photographic, NOT 3D render, NOT cartoon, NOT flat vector clip-art.

PALETTE
- Deep plum-black (#2A1B2E), warm gold leaf (#C9A24B, highlights #E8CF86), ivory (#F6EFE2), a touch of soft jasmine white.
- No blue anywhere in the objects.

ALWAYS
- No text, no letters, no numbers, no logos, no bank or brand marks of any kind, no currency symbols, no watermarks.
- No people, no hands, no religious symbols.

Reply "Ready" and wait for my request.
```

### Prompt B1: the sheet of four

File: **`payment-badges-sheet`** · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Square 1:1. Paint FOUR separate small emblems, one in each quarter of the image, arranged as a 2 × 2 grid. Each sits in the middle of its own quarter and fills about 60% of it. There is a wide band of empty blue between them: none touches another or the edge of the image. Each one is a simple, bold silhouette that stays readable when shrunk to a 32-pixel-tall icon: no fine detail inside it.
TOP-LEFT (bank transfer): a classic small bank building front with four columns and a triangular pediment, in ivory with gold-leaf edges. Nothing written on it.
TOP-RIGHT (e-wallet): a slim smartphone seen from the front, plum-black with a gold-leaf rim, its blank screen showing a tiny gold coin. No app icons, no text.
BOTTOM-LEFT (QR payment): a square QR-like pattern of a few large ivory blocks inside a gold-leaf frame, clearly decorative — not a real, scannable code, and no corner squares like a real QR code.
BOTTOM-RIGHT (gift envelope): a closed ivory envelope with a gold-leaf border and a small sprig of white jasmine tucked under the flap.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom emblems float on plain blue exactly like the two top ones, with no ground, no floor and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

### Checklist

- [ ] No letters, numbers, currency signs or brand marks anywhere; the QR pattern can't be scanned.
- [ ] Four emblems, well apart, each a clear shape when you shrink the image to a thumbnail.
- [ ] One flat, even **cobalt** to every edge, including the lower third.
