# Vowvella — logo & brand kit

Spelling: **Vowvella** · Tagline: **Untuk hari yang hanya satu** · Watermark: **Dibuat dengan Vowvella**

**The mark is the jasmine V.** Two strings of *ronce melati* (the jasmine worn at Indonesian weddings), on gold-leaf
threads, form a V that meets in one open flower.
- It was painted in Gemini from `prompts/brand/PROMPT-VOWVELLA-LOGO-SOCIAL.md` and traced to vector.
- The hand-lettered wordmark came from the same set.
- Everything here is rebuilt from `masters/` by `python3 scripts/build_brand_logo.py`, which also writes
  `frontend/src/brand/Logo.jsx` and the site icons. Don't edit the outputs by hand.

## logo/
All SVG, flat colour, transparent background.

| File | Use |
|---|---|
| vowvella-lockup-* | Primary: mark + wordmark |
| vowvella-wordmark-* | Wordmark only |
| vowvella-mark-* | The painted jasmine V, 48 px and up |
| vowvella-mark-small-* | The simplified V (three buds a side) below 48 px: favicons, the site header |

Colour suffixes:
- `on-malam`: full colour for dark (gold leaf + ivory petals);
- `on-porcelain`: full colour for light (deep gold + porcelain petals);
- `gold`, `ink`, `white`: single colour, where the buds become outlines. Use these for foil, emboss and print.

## icons/
- favicon.ico (16/32/48), favicon.svg, favicon-16/32.png: the small mark on a malam rounded square;
- apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-512-maskable.png: the painted mark on malam;
- profile-320.png, site.webmanifest, head-snippet.html.

The build copies the icons to `frontend/public/`.

## social/
Ready to upload. The names, bios and highlight labels are at the end of the prompt file.

| File | Where |
|---|---|
| profile-1080.png | Instagram and TikTok profile picture (they crop it to a circle) |
| banner-1500x500.jpg | X / Twitter header, link-in-bio pages |
| banner-facebook-1640x624.jpg | Facebook page cover, WhatsApp Business |
| highlight-1-tema … highlight-6-promo.png | Instagram highlight covers, in order: Tema, Cara Pesan, Harga, Demo, Testimoni, Promo |
| story-cover-1080x1920.png | Story and TikTok cover background; text and screenshots go in the calm middle |

## exports/
PNG renders. `lockup-on-porcelain-300.png` is read by `scripts/build_social_image.py` for the link-preview image.

## Rules
- Clear space: the height of the flower at the base of the V, on all sides.
- Minimum sizes: lockup 96 px wide; painted mark 48 px; below that, use the small mark.
- Gold is a thin line or small detail, never a large fill.
- Don't stretch it, recolour it outside the palette, add shadows or gradients, or respell it.
- Keep it apart from the unrelated Indian studio "Vowvella":
  - no infinity loop, no maroon;
  - pair the name with "Undangan Digital" in profiles.

## Type
- Instrument Serif: display, regular and italic.
- Plus Jakarta Sans 400/500/600: the UI.

Both are free on Google Fonts. The tokens are in palette.css.
