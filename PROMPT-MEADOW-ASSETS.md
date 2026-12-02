# Prompts for the Meadow pack art (Gemini image generation)

**Theme:** "Padang Kosmos" (id `meadow`, category *Taman & Bunga*). A field of cosmos flowers at golden hour, painted
in soft gouache on warm cream paper:
- a **meadow of cosmos** in coral-pink, peach and white, with butter-yellow centres, rising from the bottom edge as a
  horizon band, a few tall stems reaching up the sides;
- soft **meadow grasses** and feathery cosmos leaves in fresh, soft greens, with a few white **seed heads**;
- a pale, warm **golden-hour sky** in cream and peach, with a calm centre for text;
- two or three small **butterflies** in peach and butter yellow, and seed tufts drifting on the air.

**Why it is different.** Merah Anggur, Taman Sage, Wisteria Lila and Mawar Malam all frame the cover with
bouquets in the corners; Pampas Kraft and Anggrek Bulan come in from the sides. This cover is a **landscape**: one
continuous field across the bottom, open sky above, no corner clusters at all. It is also the only warm, sunny pastel
in the category (Taman Sage is cool green, Wisteria Lila is lilac, Pampas Kraft is beige and dried). It suits any
religion and any background: there are no regional or religious elements.

The section and scene pieces for this theme are in their own files:
- **`prompts/sections/to-do/PROMPT-MEADOW-SECTIONS.md`** (S1–S4: side spray, garland, wreath, card corner);
- **`prompts/scenes/to-do/PROMPT-MEADOW-SCENES.md`** (C1 scene, C3 props, C4 evening closing; no C2 attire).

Do them in the same chat after Prompt 8 if the style is still steady, or in a new chat with the finished Prompt 1
image attached, as those files say. The pack is not finished until both are done.

**Motion (suggested):** `exit: "part"` (the cover splits along its horizon: the sky and its seed heads lift away and
the field sinks, like stepping out of tall flowers into the open), `signature: ["drift", "breathe"]` (the hero's field
and cloud bands float slowly sideways, like a breeze moving across the meadow; the framed portrait floats, barely).
`sway` is left out on purpose: it moves the closing's corner art, and with a closing scene there is none. If Prompt 8
is delivered, the far hills trail the hero's scroll and the near cosmos stems move ahead of it.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something
   with objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it
   gains real depth.
4. Then carry on with the section file (S1–S4) and the scene file (C1, C3, C4). If the style has drifted by then, open
   a new chat, attach your finished Prompt 1 image, paste that file's Prompt 0 and carry on from where you were.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat cobalt blue (#2340C8).** The palette is cream, peach, coral-pink, white, butter yellow and
  soft green, with no blue and no lilac or violet, so cobalt keys out cleanly. Magenta is out because cosmos are
  pink (a magenta key would eat the petals); orange is out because the palette is coral, peach and yellow.
- **No blue sky.** Gemini paints meadows under a blue sky by default. The sky here is warm cream and peach: the brief
  says so, and the prompts say it again. Cosmos are often painted magenta or purple, and butterflies blue: the brief
  rules both out.
- **Cosmos leaves are thread-fine.** In the cut-outs, ask for slightly fuller, solid leaves and grass blades, with no
  blue between them; hair-thin strokes break up when keyed.
- **Depth:** near, middle and far layers in the full paintings; lit, slightly raised objects in the cut-outs, with no
  cast shadows on the key colour (a shadow on cobalt turns into a grey smear).
- **The sprite sheet and the props sheet float on plain key colour.** The wording that kept the earlier sheets flat
  stays.
- **Depth layers:** the far layer touches the bottom edge, the near layer is cropped at the side edges.
- **The scene paintings' calm areas come back smaller than asked**, so the percentages ask a little wider than the
  page needs.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital wedding invitation theme called "Padang Kosmos". Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Soft hand-painted gouache on warm cream paper, like a high-end printed garden-wedding invitation: a meadow of cosmos flowers at golden hour. Velvety, slightly matte brushstrokes, soft edges in the distance and crisper ones up close, warm low sunlight from the upper left that rims the petals with light. Airy and joyful, with generous calm sky.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT heavy or dark.
- DEPTH matters in this set: paint clear near, middle and far layers — big, rich, slightly soft flowers close to the viewer, crisp flowers in the middle, a pale, hazy field and low hills far away. Give objects gentle volume: light from the upper left, a soft shadow side, small highlights, so they look lifted off the paper.

PALETTE
- Paper and sky: warm cream, base colour #FBF5EC, warming to a soft peach glow (#F6DCC6) near the horizon. The sky is NEVER blue.
- Cosmos (the main element): coral-pink (#E8877A), soft peach (#F2B49A), pale blush (#F6D3CB) and white (#FFFDF8), with butter-yellow centres (#EFC75E).
- Accents: butter yellow (#F3D98A), a little warm gold (#D9A85B) for sunlit edges.
- Greenery: soft fresh green (#9DB37E), sage-green (#B7C49A) and a deeper leaf green (#6F8A5A) for the shadows; feathery cosmos leaves and slender meadow grasses.
- Seed heads: white tufts (#FFFDF8) with fine warm-grey stems (#B9AE9E).
- Butterflies, only where I ask: small, peach and butter yellow with warm brown edges.
- No blue anywhere, no lilac, no violet, no magenta or purple flowers.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no buildings, no fences, no animals and no birds (only the small butterflies where I ask), no sun with rays or a face, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted. This is a LANDSCAPE, not a frame of bouquets: one continuous field across the bottom and open sky above. No flower clusters in the top corners.
SKY (the top of the image): warm cream sky #FBF5EC, warming to a soft peach glow just above the horizon, never blue. In the TOP 14% of the height only: a few soft, wispy peach and cream clouds and two small white seed tufts drifting.
FAR (from 68% to 76% of the height): a pale, hazy line of low rolling hills and a soft distant meadow, very light and low in contrast, across the full width.
MIDDLE and NEAR (the bottom 26% of the height): a dense meadow of cosmos in coral-pink, peach, blush and white with butter-yellow centres, feathery leaves and slender grasses, crisp in the middle distance and larger, richer and slightly soft at the very bottom edge, cut by it, as if close to the viewer. A few white seed heads stand among them.
SIDES: at the LEFT and RIGHT edges, a few tall cosmos stems rise out of the field up to about 40% of the height, each group no wider than 16% of the width, cut by the edge of the image. Two small butterflies, peach and butter yellow, one near each side, no further in than 16% of the width.
The CENTRE — from 16% to 68% of the height, the middle 68% of the width — must be calm, empty warm cream sky (#FBF5EC to a faint peach) with only faint paper grain. No clouds, petals, seed tufts or butterflies in that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted. A wide panorama of the same meadow at golden hour, not a frame of bouquets.
The BOTTOM 28% of the height: the cosmos meadow across the full width, with pale distant hills just above it (between 66% and 72% of the height). At the LEFT and RIGHT edges, each about 18% of the width, taller cosmos stems and grasses rise to about 30% of the height, with a small butterfly at each side. In the top-left and top-right corners, only a few wispy peach clouds, no deeper than 10% of the height.
The CENTRE 56% of the width, from 10% to 66% of the height, is calm, empty warm cream sky with a faint peach glow near the horizon. Nothing in the centre: no clouds, no seed tufts, no butterflies.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted. Warm cream sky, never blue.
TOP BAND (top 20% only): a soft golden-hour sky across the full width with layered wispy clouds in peach, blush and cream, a warm light glow at the upper left, and three small white seed tufts drifting. Every cloud edge ends by 20% of the height.
BOTTOM BAND (bottom 22% only): the cosmos meadow across the full width — coral-pink, peach, blush and white cosmos, feathery leaves and grasses, a few seed heads — taller at the two bottom corners and lower in the middle, with one small butter-yellow butterfly on a flower at the right. Nothing rises above 78% of the height.
MIDDLE (from 20% to 78%): completely calm, empty warm cream sky #FBF5EC, full width, with at most a faint peach glow toward the bottom — a framed photo and the couple's names will be placed there.
```

## Prompt 4: oval frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an open OVAL wreath made of the meadow: a cluster of coral-pink, peach and white cosmos with feathery leaves and grasses at the bottom, with stems and grass blades growing up both sides of the oval and thinning out, nearly meeting at the top in a few small buds and one white seed head. One small peach butterfly rests on the wreath at the upper right. The oval's outer edge is about 86% of the image width; its opening is about 66% of the width and 70% of the height, centred. Give the petals gentle volume, lit from the upper left. Leaves and grass blades are slightly fuller and solid, not hair-thin, with crisp edges and no background colour between them.
The inside of the oval and everything outside the wreath must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE light corner ornament anchored in the TOP-LEFT corner: three long cosmos stems — one coral-pink flower, one white flower and one peach bud — with feathery leaves and a slender grass blade, coming in from the top-left corner and leaning diagonally toward the centre, as if bending over in a breeze, with one white seed tuft floating off their tips. It fills about the top-left 55% of the square. Leaves slightly fuller and solid, crisp edges.
The background everywhere else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a single coral-pink cosmos petal, 2) a single white cosmos petal, 3) a single peach cosmos petal, 4) a small whole cosmos flower in blush with a butter-yellow centre, 5) a white dandelion-style seed tuft on a short stem, painted solid and soft, not wispy, 6) a small feathery cosmos leaf in soft green.
Each element about 60% of its grid cell, solid colour with soft shading (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain cobalt blue #2340C8 across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, ground, grass, mist, haze, a shadow or a reflection anywhere, including the bottom third of the square, which is plain cobalt.
Check the bottom third once more before finishing: it must be the same flat cobalt blue #2340C8 as the top.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of warm cream gouache paper (#FBF5EC) with a faint natural grain, evenly lit from edge to edge, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale band of low rolling hills with a gentle line of rounded trees along their crest and a hazy meadow of tiny cosmos dots at their foot, washed out in warm light and paler than everything else in the set, filling the BOTTOM 28% of the image. They run off the bottom edge: there is NO blue key below them, and the image's bottom edge cuts through them. Their top edge is a clear outline of hilltops and treetops against the background, not mist fading into it.
Everything above, from the top edge down to 72% of the height, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no sky, no clouds.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: a few large cosmos stems very close to the viewer and slightly soft — two or three at the LEFT edge and two or three at the RIGHT edge, rising from below and cropped by the sides, each group reaching no more than 18% of the width into the picture, their flowers (coral-pink, peach and white) between 30% and 70% of the height. Leaves slightly fuller and solid. The CENTRE of the image is empty. Nothing else anywhere: no ground, no grass along the bottom.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters or watermark anywhere; no people, no birds, no buildings or fences; no sun with rays or a face.
- [ ] **No blue sky** in Prompts 1, 2 and 3: the sky is warm cream and peach. No magenta, purple or lilac cosmos; no blue butterflies.
- [ ] Prompt 1 is a landscape: a field across the bottom and open sky, with no flower clusters in the top corners.
- [ ] Prompts 1, 2, 3: the empty zones really are empty, including no seed tufts or butterflies straying into the sky's centre.
- [ ] Prompts 4, 5, 6 and 8: the background is one flat, even **cobalt blue** right to every edge, with no floor, haze, grass band or blurred patch, including the lower third of the sprite sheet.
- [ ] The leaves and grasses in the cut-outs are solid enough to survive keying, with no blue trapped between them.
- [ ] Prompt 8a: the hills touch the bottom edge and have a clear top outline. Prompt 8b: the centre is empty.
- [ ] All look like one set: same cream paper, same coral, peach and white cosmos, same golden light.

**For a reviewer.** Padang Kosmos has no regional or religious elements and is meant for Islamic, Christian, Catholic,
Hindu, Buddhist and general invitations alike. Please check:
- Does a sunny meadow with butterflies read as joyful and neutral to all groups? (In some Javanese folk belief a
  butterfly coming indoors announces a guest: a welcome sign, but tell us if it reads otherwise anywhere.)
- Does the name "Padang Kosmos" read as the flower field (*bunga kosmos*) rather than as "space / the universe"? An
  alternative is "Kosmos Senja".
- Does the cover feel like a wedding invitation and not a nature postcard? If not, which element (the photo wreath,
  the gold light) should be stronger?
