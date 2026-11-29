# Prompts for the Vowvella brand art (Gemini image generation)

**What this is for:** the marketing site and the couple's app, not a theme. The landing page (`/`), the theme
gallery, login and register, and a light touch on the dashboard. Today those pages are flat colour: a plum-black
"malam" stage, porcelain reading areas and a gold that is only paint. This set gives them material.

**The look: "Malam Prada".** Night and gold leaf.
- **Prada** is the gold leaf that is pressed onto wedding cloth in many regions of Indonesia. The brand's gold is
  already named after it (`--dg-prada` in `brand/brand.css`).
- **Ronce melati** is the jasmine string, worn at weddings across the archipelago.
- Both say "Indonesian wedding, made with care" without belonging to any one region, so the brand stays neutral
  next to the 15 themes it sells.
- The paintings are deep plum-black night with real gilding and ivory jasmine. They should feel like a jewellery
  box or a hand-gilded invitation, never like a nightclub.

**Where each piece goes:**

| # | File | Where it goes |
|---|---|---|
| 1 | `hero-bg-desktop` | behind the landing hero on wide screens; the headline sits on the calm left |
| 2 | `hero-bg-portrait` | the same on phones, and the left panel of login and register |
| 3 | `stage-drape` | behind the phone in the theme picker ("Galeri tema"), like jewellery on silk |
| 4 | `closing-desktop` | behind "Hari kalian layak dirayakan dengan indah" and the footer |
| 5 | `closing-portrait` | the same on phones |
| 6 | `melati-corner` | cut-out: jasmine and gold-leaf spray in the corners of the light sections |
| 7 | `melati-garland` | cut-out: a jasmine string, the divider between sections |
| 8 | `wax-seal` | cut-out: the "Paling dipilih" badge on the price card; I set the V in code |
| 9 | `prada-tile` | optional: a seamless gold-leaf textile pattern, very faint on the dark sections |
| 10 | `gold-leaf` | optional: a sheet of real gold leaf, used inside the gold italic words and the foil edges |
| 11 | `paper` | optional: cotton paper for the porcelain sections |

What I draw in code, so it is **not** in this set: the V monogram pattern, the foil sheen, the grain on the dark
sections, the double-rule card frames and the numbered steps.

**Motion (suggested):**
- The hero painting drifts slower than the scroll, and its gilding catches a slow light sweep (`shimmer`).
- The drape breathes very slightly behind the phone.
- The closing's lamp glow flickers, barely.
- Nothing moves when the visitor asks for reduced motion.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–8 one at a time, choosing the aspect ratio each one names.
3. **Prompts 9, 10 and 11 are optional.** If Gemini refuses a plain surface or paints objects into it, skip it; I
   can generate textures in code.
4. If the style drifts, open a new chat, attach your finished Prompt 1 image, paste Prompt 0 again and carry on.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build the brand art".

**Built in from the themes:**
- **Exact empty zones** for the headline, the buttons and the price text.
- **Cut-out pieces use flat cobalt blue (#2340C8).** The palette is plum, gold and ivory, with no blue.
- **The cut-outs must read on both dark plum and light porcelain**, because they appear on both. So each one
  asks for solid shapes with a fine warm-brown outline, not pale washes that vanish.
- **Gilding is painted as real gold leaf:** flat, slightly crackled, catching light. It is not yellow paint and
  not a shiny 3D metal.
- **Calm areas come back smaller than asked**, so the percentages ask a little wider than the page needs.
- **No cast shadows on cut-outs:** a shadow on the key colour turns into a grey smear.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for the website of a luxury digital wedding invitation brand. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache on deep, velvety dark paper, with REAL GOLD LEAF gilding: flat, thin gold leaf that is slightly crackled at its edges and catches the light, like a hand-gilded invitation or an illuminated page. The feeling is a jewellery box at night: quiet, rich, intimate, expensive. A great deal of calm, empty dark space.
- Motifs: fine gold-leaf textile ornament inspired by Indonesian prada and songket cloth — small lozenges, little four-petal flowers, scrolling tendrils and rows of slender triangles along borders. Fresh white jasmine buds and strings of jasmine. Silk with soft, heavy folds.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT shiny chrome, NOT glitter, NOT neon.

PALETTE
- Night: deep plum-black, base colour #17111A, with a lighter aubergine #251C28 where light falls and #2E2131 at its brightest. A faint paper grain throughout.
- Gold leaf: #D2AE62, with deeper old-gold #8E6A2C in the creases and pale #E8CF95 where it catches light.
- Jasmine and ivory: #F3ECE6 and warm white #FBF9F6, with soft green #6F7A55 for the few leaves and calyxes.
- A fine warm-brown outline (#3A2A1E) around flowers and leaves.
- No blue anywhere. No bright red, no pink.

ALWAYS
- No text, no letters, no numbers, no monograms, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no hands, no animals, no birds, no religious symbols or buildings, no moon, no stars, no crescents.
- Leave large calm areas exactly where I say — website text will be placed there.

Reply "Ready" and wait for my first image request.
```

---

## Prompt 1: landing hero, desktop (most important)

File: **`hero-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 1 of the set. Landscape 16:9, full-bleed, fully painted.
Composition: a deep plum night (#17111A). On the RIGHT side of the image, a length of dark aubergine silk falls in heavy, soft folds from the top edge to the bottom edge, covering the right 42% of the width. Its surface carries a gilded prada pattern in real gold leaf — small lozenges and four-petal flowers in a loose lattice, with a border of slender gold triangles along its left edge — and the gold catches a warm light coming from the upper right. A long string of white jasmine buds hangs down across the silk from the top edge, in a gentle curve, ending at about 70% of the height.
The light fades softly toward the centre, so the silk dissolves into the night with no hard edge.
The LEFT 56% of the width, top to bottom, must be calm, plain deep plum-black #17111A with only faint paper grain and, at most, a very faint warm glow — no gold, no flowers, no folds. A large headline and two buttons go there.
```

## Prompt 2: landing hero, phone

File: **`hero-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 2 of the set, same style. Portrait 9:16, full-bleed, fully painted.
Composition: the same plum night and the same gilded silk. The silk now lies across the BOTTOM 34% of the image in heavy soft folds, as if draped over a low surface, its gold-leaf lattice catching a warm light from below, with a string of white jasmine buds lying across it in a loose curve. In the TOP-RIGHT corner, only within the top 14% of the height and the right 30% of the width, a short jasmine string hangs in from the top edge.
The area from 14% to 64% of the height, across the full width, must be calm, plain deep plum-black #17111A with only faint paper grain — no gold, no flowers. A headline sits there. The silk's top edge fades softly into the night with no hard line.
```

## Prompt 3: the stage drape (theme picker)

File: **`stage-drape`** · Aspect ratio **16:9** (landscape)

```
Image 3 of the set, same style. Landscape 16:9, full-bleed, fully painted.
Composition: a softly lit backdrop of deep aubergine silk (#251C28), hanging in tall, vertical, heavy folds across the whole image, like the inside of a jewellery case or a display at a fine jeweller. A warm pool of light falls on the silk in the LEFT third of the image, centred at about 24% of the width and 50% of the height, so the folds there glow softly; a phone will stand in that light. Along the very bottom edge, below 90% of the height, a narrow band of gold-leaf triangles runs the full width like the hem of the cloth.
The RIGHT 62% of the width, from 8% to 88% of the height, is the same silk in shadow: calm, dark, with only the faint vertical folds, no gold, no flowers. Text and buttons go there.
```

## Prompt 4: the closing, desktop

File: **`closing-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 4 of the set, same style. Landscape 16:9, full-bleed, fully painted.
Composition: a low, wide view across a dark surface at night, like the end of a wedding evening. Along the BOTTOM 22% of the image: a long, low line of small brass oil lamps with tiny steady flames, scattered white jasmine buds and loose jasmine strings, and folds of gilded silk, all softly lit by the lamps. In the TOP-LEFT and TOP-RIGHT corners, each within the top 20% of the height and the outer 18% of the width, a jasmine string hangs in from the top edge, catching the lamplight.
The CENTRE, from 20% to 76% of the height and across the middle 64% of the width, must be calm, plain deep plum-black #17111A with only a faint warm glow rising from the lamps below — nothing there at all. A large headline and two buttons go there.
The top 4% of the image is plain plum-black too, so the picture can follow a dark section with no visible edge.
```

## Prompt 5: the closing, phone

File: **`closing-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 5 of the set, same style. Portrait 9:16, full-bleed, fully painted. The SAME scene as the previous image, recomposed for a phone.
The line of small brass oil lamps, jasmine and gilded silk fills the BOTTOM 20% of the height, across the full width. One jasmine string hangs in from the top edge at the left, within the top 16% of the height and the left 30% of the width.
From 16% to 78% of the height, across the full width, the image must be calm, plain deep plum-black #17111A with only the faint warm glow from below — nothing there at all.
The top 4% of the image is plain plum-black too.
```

## Prompt 6: jasmine corner

File: **`melati-corner`** · Aspect ratio **1:1** (square) · cut-out on cobalt

```
Image 6 of the set, same style. Square 1:1.
Paint ONE corner spray anchored in the TOP-LEFT corner: two short strings of white jasmine buds, one longer than the other, hanging in a gentle curve from the top-left corner, with a small cluster of open jasmine flowers and two or three green leaves where they start, and a slender sprig of gold-leaf tendrils behind them. It fills about the top-left 52% of the square. The flowers are solid ivory with a fine warm-brown outline, so they read on a dark page AND on a light page. Crisp edges.
The background everywhere else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 7: jasmine garland

File: **`melati-garland`** · Aspect ratio **16:9** (landscape) · cut-out on cobalt

```
Image 7 of the set, same style. Landscape 16:9.
Paint ONE long jasmine string lying horizontally across the CENTRE of the image in a very shallow swag: closely threaded white jasmine buds with a few open flowers, and at its centre a small knot of gold-leaf ribbon with two short tails. It runs from about 10% to 90% of the width, thinning to single buds at both ends, roughly symmetrical, and stays between 40% and 60% of the height. Solid ivory buds with a fine warm-brown outline. Crisp edges.
The background above, below and around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt 8: wax seal

File: **`wax-seal`** · Aspect ratio **1:1** (square) · cut-out on cobalt

```
Image 8 of the set, same style. Square 1:1.
Paint ONE round wax seal seen straight from above, centred, about 60% of the image width: deep plum wax (#3A2238) with soft, irregular poured edges, its pressed centre a smooth, flat, slightly sunken disc that is completely PLAIN — no letters, no symbols, no pattern in it. A thin rim of gold leaf has been pressed into the wax around the disc. Two short tails of gold-leaf ribbon come out from under the seal at the bottom, angled down to the left and right.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow under the seal, no gradient, no mist, no blur.
```

## Prompt 9: prada pattern tile (optional)

File: **`prada-tile`** · Aspect ratio **1:1** (square)

```
Square image: a SEAMLESS, repeating textile pattern — gold-leaf prada ornament on deep plum-black cloth (#17111A). A regular lattice of small gold lozenges with a tiny four-petal flower in each, joined by fine gold tendrils, evenly spaced across the whole square, flat and seen straight on, the gold slightly worn and crackled. The pattern must tile perfectly: what leaves the right edge continues at the left, what leaves the bottom continues at the top. No border, no vignette, no light falloff, no objects, no text.
```

## Prompt 10: gold leaf (optional)

File: **`gold-leaf`** · Aspect ratio **1:1** (square)

```
Square image: a close, flat, evenly lit sheet of real gold leaf, filling the whole square: soft warm gold (#D2AE62) with faint crackle lines, gentle variations between pale gold (#E8CF95) and old gold (#8E6A2C), and the slightly overlapping squares of applied leaf. Seen straight on, edge to edge, no border, no shadow, no vignette, no objects, no shiny 3D highlights, no text.
```

## Prompt 11: cotton paper (optional)

File: **`paper`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of fine handmade cotton paper in warm porcelain white (#FBF9F6), with a faint soft fibre texture, evenly lit from edge to edge, no pattern, no deckle edge, no objects, no stains, no vignette, no text.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters or monogram anywhere: look closely at the wax seal and in the silk pattern. No moon, stars
      or crescents; no people or hands.
- [ ] Prompts 1–5: the calm areas really are plain dark plum, with no gold or flowers crossing into them.
- [ ] The gold looks like gold leaf (flat, crackled, catching light), not yellow paint and not chrome.
- [ ] Prompts 6, 7, 8: the background is one flat, even **cobalt blue** to every edge, with no shadow or haze.
- [ ] The jasmine is solid ivory with a fine outline (it must read on plum and on porcelain).
- [ ] Prompt 9 tiles: put two copies side by side and check the seam.
- [ ] All look like one set: same plum night, same gold leaf, same jasmine.

**For a reviewer:** this is the brand, not a theme, so it must suit couples of every region and faith. Please check:
- whether the gold-leaf lattice reads as Indonesian wedding cloth in general, or too clearly as one region's
  songket or prada;
- whether the jasmine strings read as "wedding", and are acceptable to couples who don't use ronce melati in
  their own ceremony;
- whether the oil lamps in the closing read as festive and warm, with no religious ceremony implied.
