# Prompts for the Lineart pack art (Gemini image generation)

**Theme:** "Lili Tinta" (id `lineart`, category *Modern & Minimalis*, the second pack there). Painted line-art florals
on bright paper:
- tall **white lilies** (Casablanca lilies and a few calla lilies) drawn in fine graphite ink line, the petals left
  as white paper with only a faint warm-grey shadow side, and a tiny touch of ochre on the stamens;
- **eucalyptus** sprigs with round leaves in a soft grey-green wash;
- one loose **sage swatch**: a single wide brushstroke of soft sage wash laid behind the drawing, like a colour
  swatch on an editorial layout. It is the pack's signature mark;
- a great deal of bright, warm-white paper. The couple's photos do the rest.

**The section and scene pieces are in their own files:** `prompts/sections/to-do/PROMPT-LINEART-SECTIONS.md`
(S1–S4) and `prompts/scenes/to-do/PROMPT-LINEART-SCENES.md` (C1, C3, C4). Each one repeats Prompt 0, so they also
work in a fresh chat.

How it differs from the packs already live:
- **Lengkung Pasir** (the first Modern & Minimalis pack) is architecture and light: a plaster arch, sun and shadow,
  an olive branch climbing it, a terracotta vase on a step. This one has **no architecture, no olive, no terracotta,
  no vase on a step and no arch shape anywhere**. It is drawings on a page: flowers laid across the top and bottom like
  pressed stems on a layout, cool and bright where Lengkung Pasir is warm sand.
- **The florals** (Merah Anggur, Taman Sage, Wisteria Lila, Mawar Malam) frame the cover with bouquets in the
  corners. This cover has **no corner bouquets**: one long stem lies across the top band and a second across the
  bottom band, pointing in opposite directions, with the whole middle left white.
- It is ink line first and colour second: almost monochrome, where Taman Sage is full watercolour.

**Motion (suggested):** `exit: "part"` (the cover is built in two horizontal bands, a stem across the top and
a stem across the bottom, so the top and bottom halves part like a page opening), `signature: ["drift",
"breathe"]` (the two drawn stems float sideways, barely, as if laid on the paper; the framed portrait floats; nothing
else moves). If Prompt 8 is delivered, the far field of lily stems trails the hero's scroll and the near lilies move
ahead of it.

**Photo frame:** the photo sits in a tall **rectangle** drawn as a fine double ink line (Prompt 4), not an oval and
not an arch. The pack's CSS gives the photo a plain rectangle with barely rounded corners (`--dg-radius-photo`).

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something
   with objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it
   gains real depth.
4. Then, **in the same chat**, paste the section pieces S1–S4 and the scene pieces C1, C3 and C4 from the two files
   above (skip their Prompt 0: this chat already has it). If the style has drifted by then, open a new chat, attach
   your finished Prompt 1 image, paste that file's Prompt 0 and carry on from where you were.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat cobalt blue (#2340C8).** The palette is warm white, graphite, warm grey, sage,
  grey-green and a speck of ochre, with no blue and no lilac. Eucalyptus is often painted blue-green; this set asks
  for it grey-green, so the blue clean-up can't grey it further.
- **Minimal means few things, not faint things** (the Lengkung Pasir lesson). The ink line must be clear and
  continuous, and the white lily petals need a visible outline and a warm-grey shadow side, or they vanish on a white
  page once cut out. No blue between thin stems.
- **Washes stop at the ink line in the cut-outs.** A loose wash that bleeds past the outline onto the key turns into
  a grey-blue halo. The sage swatch belongs to the full paintings only (Prompts 1, 2, 3, C1, C4).
- **The sprite sheet and the props sheet float on plain key colour.** The wording that kept the earlier sheets flat
  stays, and it is asked twice.
- **Depth layers:** the far layer touches the bottom edge with a clear top outline, the near layer is cropped at the
  side edges.
- **The scene paintings' calm areas come back smaller than asked**, so the percentages ask a little wider than the
  page needs.
- **Shadows are painted into the full paintings only.** Cut-outs have no cast shadows: a shadow on the key colour
  turns into a grey smear.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital wedding invitation theme called "Lili Tinta". Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Modern, minimal botanical line art: fine, confident graphite-ink line drawings of lilies and eucalyptus on bright warm-white cotton paper, like a high-end editorial wedding invitation or a botanical sketchbook page. The line is continuous and clear, slightly varied in weight like a dip pen. Colour is used sparingly: soft washes inside a few leaves, and one loose brushstroke of sage wash laid behind the drawing like a colour swatch. Very few elements, a great deal of calm, empty white space. Quiet and fresh, never busy.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT a flat icon.
- DEPTH matters in this set: even in line art, give the flowers and objects gentle volume — light from the upper left, a faint warm-grey shadow side, slightly heavier line on the shadow side — so they look lifted off the paper.

PALETTE
- Paper: bright warm white, base colour #FAF8F3, with a faint cotton-paper grain.
- Ink line: graphite charcoal (#2A2C2B), never pure black.
- Lily petals: the white of the paper, shaded with warm grey (#C9C3B8) on their shadow side; stamens a tiny touch of muted ochre (#B8925A) — the only warm colour in the set.
- Leaves and stems: eucalyptus grey-green (#8E9C8C) with paler leaves (#B9C4B5); never blue-green.
- The swatch: soft sage wash (#C5CEBF), deepening to (#A3B09D) where it pools.
- Warm grey (#D8D3CA) for faint shadows.
- No blue, no lilac or violet, no pink, no gold, no terracotta.

ELEMENTS (use where each prompt says)
- Lilies: tall Casablanca lilies, open flowers with six curving petals and long stamens, plus closed buds, on long straight stems with narrow leaves. A few calla lilies where a prompt asks.
- Eucalyptus: silver-dollar eucalyptus, slim stems with round leaves, in grey-green wash.
- The sage swatch: one wide, loose horizontal brushstroke of sage wash with soft dry-brush ends, sitting BEHIND a stem like a colour block on a page layout. Only where a prompt asks for it.
- NOT in this set: no arches or architecture, no olive branches, no vases on steps, no terracotta, no corner bouquets.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no animals, no birds, no butterflies, no religious symbols, no moon or stars.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted on the warm-white paper #FAF8F3. The composition is built in two horizontal bands with an empty page between them: the image will be split across the middle and the top and bottom halves will part.
TOP BAND (from the top edge to 22% of the height): ONE long Casablanca lily stem lying almost horizontally across the image, entering from the RIGHT edge (cut by it) and reaching to about 12% of the width, with two open lilies near the right and three closed buds toward its tip at the left, and a few narrow leaves. Behind its middle, a single wide loose brushstroke of sage wash (the swatch), about 50% of the width long and no deeper than 8% of the height, with soft dry-brush ends. Every petal and leaf tip ends by 22% of the height.
BOTTOM BAND (from 80% of the height to the bottom edge): ONE eucalyptus stem with round grey-green leaves lying almost horizontally, entering from the LEFT edge (cut by it) and reaching to about 80% of the width, with a single calla lily laid across it near the left and two fallen white lily petals near the right. Nothing rises above 80% of the height.
The two stems point in opposite directions, so the page feels balanced on a diagonal. There is NOTHING in the four corners except the cut ends of the stems: no bouquets, no clusters.
The CENTRE — from 24% to 78% of the height, the middle 76% of the width — must be calm, empty warm-white paper (#FAF8F3) with only faint grain. No petals, no wash, no line, no swatch edge in that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted on the warm-white paper.
At the LEFT edge, about 20% of the width: ONE tall Casablanca lily stem standing upright, rising from the bottom edge (cut by it) to about 10% of the height, with two open lilies and two buds near its top and narrow leaves along the stem, and behind it a single tall loose brushstroke of sage wash (the swatch), slightly tilted.
At the RIGHT edge, about 16% of the width: ONE eucalyptus stem with round grey-green leaves hanging down from the top edge (cut by it) to about 60% of the height, with one white lily bud tucked into it.
The CENTRE 56% of the width, from the top to the bottom, is calm, empty warm-white paper for text. Nothing in the centre: no petals, no wash.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted on the warm-white paper.
TOP BAND (top 22% only): a long lily stem lying across the full width, entering from the LEFT edge this time, with one open Casablanca lily near the centre and buds toward the right, and a single loose brushstroke of sage wash (the swatch) behind it at the left, no deeper than 8% of the height. Every petal and leaf tip ends by 22% of the height.
BOTTOM BAND (bottom 18% only): a eucalyptus sprig with round grey-green leaves lying across the bottom from the RIGHT edge to about 30% of the width, with one fallen white lily petal near its tip and one open lily lying at the right edge. Nothing rises above 82% of the height.
MIDDLE (from 22% to 82%): completely calm, empty warm-white paper, full width — a framed photo and the couple's names will be placed there.
```

## Prompt 4: rectangular frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an open RECTANGULAR frame drawn as two fine parallel graphite-ink lines, a tall portrait rectangle with very slightly rounded corners — NOT an oval, NOT an arch. One Casablanca lily stem crosses over the frame's BOTTOM-LEFT corner and climbs up its left side to about half its height, with one open lily at the corner and two buds above; a short eucalyptus sprig with round grey-green leaves crosses the TOP-RIGHT corner. The frame's outer edge is about 84% of the image width and 90% of the height; its opening is about 66% of the width and 74% of the height, centred, with straight sides and square-cut corners inside. The lily petals have a clear ink outline and a warm-grey shadow side. Crisp lines, washes kept strictly inside their outlines, and no background colour between the thin stems.
The inside of the rectangle and everything outside the frame must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE light corner ornament anchored in the TOP-LEFT corner: a single lily stem entering from the top-left corner and trailing diagonally toward the centre, with one open Casablanca lily and one bud, and a short eucalyptus sprig with three round leaves crossing it near the corner. It fills about the top-left 50% of the square. Clear ink outlines, washes kept inside them. Crisp lines.
The background everywhere else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a single white lily petal, curved, 2) a second white lily petal, curled at its tip, 3) a closed white lily bud on a short stem, 4) a single round eucalyptus leaf in grey-green, 5) a single paler round eucalyptus leaf, 6) a tiny eucalyptus twig with two round leaves.
Each element about 60% of its grid cell, with a clear graphite ink outline, the white ones shaded with warm grey on their shadow side so they read on a white page (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain cobalt blue #2340C8 across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, ground, mist, haze, a shadow or a reflection anywhere.
Check the lower third once more before finishing: the bottom row floats on the same flat cobalt blue #2340C8 as the top row, with no ground band, no haze and no darker strip along the bottom edge.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of bright warm-white cotton paper (#FAF8F3) with a faint natural grain, evenly lit from edge to edge, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale field of tall lily stems and slim grasses seen from a distance, a few lily heads and buds standing above the rest, drawn in faint graphite line with a pale sage wash, washed out and lighter than everything else in the set, filling the BOTTOM 26% of the image. They run off the bottom edge: there is NO blue key below them, and the image's bottom edge cuts through them. Their top edge is a clear outline of stem tips, buds and flower heads against the background, not mist fading into it.
Everything above, from the top edge down to 74% of the height, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: two large lily stems very close to the viewer and slightly soft, drawn in ink line with clear outlines, one with an open Casablanca lily coming in from the LEFT edge near the top and one with eucalyptus and a bud from the RIGHT edge lower down, cropped by the sides, each reaching no more than 18% of the width into the picture, both between 8% and 60% of the height. The CENTRE of the image is empty. Nothing else anywhere.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Section and scene pieces

Paste them in this chat after Prompt 8, from:
- `prompts/sections/to-do/PROMPT-LINEART-SECTIONS.md`: S1 `section-edge`, S2 `section-garland`, S3
  `monogram-wreath`, S4 `card-corner`;
- `prompts/scenes/to-do/PROMPT-LINEART-SCENES.md`: C1 `scene-interlude`, C3 `props-sheet`, C4 `closing-scene`.
  There is no C2 (attire): the theme isn't tied to one culture's wedding dress.

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no birds or butterflies; no moon or stars.
- [ ] No arch, no olive branch, no terracotta, no vase on a step; no bouquets in the corners of the cover.
- [ ] Prompts 1, 2, 3: the empty zones really are empty, with no edge of the sage swatch crossing the text area.
  Prompt 1: one stem across the top from the right, one across the bottom from the left.
- [ ] Prompt 4: a rectangle with straight sides, not an oval or an arch.
- [ ] Prompts 4, 5, 6, 8: the background is one flat, even **cobalt blue** right to every edge, with no floor, haze,
  blurred patch or cast shadow, including the lower third of the sprite sheet.
- [ ] The ink lines are clear and continuous; the white petals have an outline and a grey shadow side; the washes stop
  at the outline in every cut-out; the eucalyptus is grey-green, not blue.
- [ ] Prompt 8a: the field touches the bottom edge with a clear top outline. Prompt 8b: the centre is empty.
- [ ] All look like one set: same graphite line, same sage swatch, same bright white paper.

**For a reviewer:** this theme has no regional or religious elements and is meant for couples of every faith. Please check:
- Do white lilies read as a wedding flower here, or too strongly as a funeral flower (*karangan bunga duka*)
  or as a Christian symbol (the Annunciation and Easter lily) for Muslim couples? If so, would calla lilies alone be
  safer, or a different white flower (*sedap malam*, tuberose)?
- Does a nearly monochrome page feel elegant rather than cold or unfinished for an Indonesian wedding?
- Does a white-on-dark evening closing (C4) feel warm rather than sombre?
