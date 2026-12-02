# Prompts for the Peranakan pack art (Gemini image generation)

**Theme:** "Porselen Giok" (id `peranakan`, category *Pesona Nusantara*). A Chinese-Indonesian (Peranakan) wedding
house on pale celadon porcelain:
- **nyonya porcelain**: the lidded **kamcheng** jar in pastel famille-rose, pink and soft yellow with jade green,
  painted with peonies and a phoenix;
- **batik encim** from Pekalongan and Lasem: dense florals of peonies and small birds in pink, coral, yellow and
  jade on a pale ground;
- the **pintu pagar** and carved screens of a Peranakan house: pierced, **gilded** woodwork of peonies and birds on
  dark lacquer, with a little lacquer red;
- patterned **tegel** floor tiles in pastel colours, peonies, chrysanthemums and magnolia.

It sits apart from the rest of *Pesona Nusantara*: Kembang Kelapa is cream with jade woodwork and festive
paper flowers, Limas Emas and Gonjong Songket are gold on dark lacquer. This one is the only pastel heritage look:
a pale celadon glaze ground, pink and coral peonies, soft yellow, gilded carving. It is cultural, not religious:
Peranakan families are Christian, Catholic, Buddhist, Konghucu and Muslim, so the set has no altar, incense, deity,
temple, ancestor tablet, lion or dragon, and no Chinese characters (not even the double-happiness sign, which is
text).

**Section and scene pieces** for this theme are in their own files, written against the same style brief:
- `prompts/sections/to-do/PROMPT-PERANAKAN-SECTIONS.md` (S1–S4: side spray, garland, wreath, card corner);
- `prompts/scenes/to-do/PROMPT-PERANAKAN-SCENES.md` (C1–C4: the courtyard scene, the attire pair, four props, the
  evening closing).

A new theme is not finished with only its cover and hero: paint those two files too.

**Motion (suggested):** `exit: "doors"` (the cover is symmetrical and splits down the middle like the two carved,
gilded leaves of a *pintu pagar*; they swing open towards the guest), `signature: ["shimmer", "sway"]` (light runs
over the gilded carving and the porcelain glaze; the silk tassels and peony sprays move in a breeze). If Prompt 8 is
delivered, the far row of shophouses trails the hero's scroll and the near peonies move ahead of it.

**Key colour: cobalt blue (#2340C8), and the palette keeps blue out.** The palette has pink and coral peonies, so a
magenta key would eat the flowers; it has coral, soft yellow and gold, so an orange key would eat those. Cobalt is
safe only if no blue reaches the art, and nyonya ware makes that possible: famille-rose is pink, green and yellow
enamel, and blue-and-white porcelain is a different tradition. Two traps are named in the prompts:
- **no blue-and-white porcelain**, anywhere;
- **no turquoise or teal grounds** on the kamcheng (common on real nyonya ware): the blue clean-up would grey them.
  The jade in this set leans yellow-green.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something
   with objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it
   gains real depth.
4. Then paint the section pieces and the scene pieces from the two files above. You can carry on **in the same chat**
   (skip their Prompt 0, it is the same brief); if the style has drifted by then, open a new chat, attach your
   finished Prompt 1 image, paste that file's Prompt 0 and carry on.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat cobalt blue (#2340C8)**, with no blue or turquoise in the art (see above).
- **The sprite sheet and the props sheet float on plain key colour.** The wording that kept Palembang's, Betawi's and
  the scene pilot's sheets flat stays, and it is asked twice.
- **Depth:** objects are painted with volume and light from the upper left; the far layer touches the bottom edge,
  the near layer is cropped at the side edges.
- **The scene paintings' calm areas come back smaller than asked**, so the percentages ask a little wider than the
  page needs.
- **No flags, pennants or lettered objects as props:** a lone object can carry a meaning its set doesn't (the marawa
  lesson). Here that also means no characters on lanterns, jars, boxes or cloth.
- **Gilded fretwork and silk tassels must be crisp**, with no blue showing through the openwork.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital wedding invitation theme called "Porselen Giok". Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache with fine ink line and touches of gold leaf on a pale celadon porcelain-white ground, refined and gentle like a printed invitation from a Chinese-Indonesian (Peranakan) family house in Semarang or Lasem. Delicate pastel enamel colours like nyonya porcelain, crisp pierced and gilded woodwork, soft painterly shading on porcelain, silk and petals. Generous empty space. Elegant, not cluttered.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT anime.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on gold leaf, porcelain glaze and silk — so it looks raised off the page.

PALETTE
- Ground: pale celadon porcelain-white, base colour #EEF1E4, with a faint paper grain and a soft glaze sheen.
- Jade: yellow-leaning jade green (#4E8466) with light jade (#A9C9A4). Never turquoise, never teal.
- Famille-rose pinks: coral (#E2837A) and soft peony pink (#F1B7B0), with deeper rose (#C2546A) in the flower hearts.
- Soft nyonya yellow (#EFD27E).
- Lacquer red (#A3242B), used sparingly, as an accent.
- Gold leaf (#C49A45) with bright highlights (#EBD18C).
- Carved wood: dark lacquered teak, almost black (#2A1B15), under the gilding.
- White: warm porcelain white (#FBF7EF) for magnolia and highlights.
- No blue anywhere: no blue-and-white porcelain, no cobalt, no turquoise, no teal, no lilac.

PERANAKAN ELEMENTS (use where each prompt says)
- Kamcheng: a round-bellied lidded porcelain jar with a small knob on its lid, in pastel famille-rose enamel — pink or soft yellow body, jade-green bands — painted with peonies and a phoenix, with a thin gold rim.
- Batik encim: Pekalongan and Lasem style batik, dense florals of peonies, chrysanthemums, small birds and butterflies in pink, coral, yellow and jade on a pale ground, with a scalloped border.
- Pintu pagar and carved screens: the pierced, gilded woodwork of a Peranakan house — openwork panels of peonies, leaves and small birds in gold leaf on dark lacquered wood, with fine fretwork borders.
- Tegel: patterned cement floor tiles in pastel colours (pink, jade, yellow, white) with a four-petal floral repeat.
- Phoenix (burung hong) and peony: as a MOTIF only — painted on porcelain, woven or drawn in batik, or carved in the gilded wood. Never a living bird.
- Silk tassels: short tassels in lacquer red and coral with a small knot and a gold bead.
- Flowers: pink and coral peonies, soft yellow chrysanthemums, white magnolia, jade-green leaves.

ALWAYS
- No text, no letters, no numbers, no Chinese characters (including the double-happiness sign), no seals, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no living animals (birds and butterflies only as motifs in cloth, porcelain or carving), no lions, no dragons, no qilin.
- No religious elements: no altars, no incense or joss sticks, no deities or statues, no temples or temple roofs, no ancestor tablets, no crosses, no lotus thrones, no red-and-gold paper charms.
- No flags or pennants.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted on the pale celadon ground. The composition must be SYMMETRICAL left to right: the image will be split down the centre and the two halves swing open like a pair of doors.
TOP (the top 20% of the height): a pierced, gilded carved transom of a Peranakan house seen from the front, running across the full width: openwork peonies and leaves in gold leaf on dark lacquered wood, with a pair of small carved phoenixes facing each other at the centre, and a short red-and-coral silk tassel hanging at each end.
LEFT and RIGHT edges, each no more than 14% of the width: one leaf of a pintu pagar at each side — a tall carved door panel in dark lacquered wood with gilded openwork peonies and a fretwork border — running from the transom down to the floor, cut by the edge of the image.
BOTTOM (the bottom 16% of the height): a floor of pastel tegel tiles across the full width, seen in gentle perspective, with a pink kamcheng jar at the bottom-left and a soft yellow kamcheng at the bottom-right, each painted with peonies, and a few pink and coral peony petals on the tiles between them.
The CENTRE — from 24% to 82% of the height, the middle 68% of the width — must be calm, empty celadon ground (#EEF1E4) with only faint grain. No petals, tassels or splashes in that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted. Symmetrical left to right.
Along the LEFT and RIGHT edges, each about 22% of the width: a leaf of a pintu pagar in dark lacquered wood with gilded openwork peonies, half open, with a kamcheng jar on a small carved stand in front of it and a spray of pink and coral peonies and white magnolia rising beside it.
Along the very top edge, a slim gilded fretwork transom runs across the full width, no deeper than 9% of the height.
The CENTRE 52% of the width, from 12% of the height to the bottom, is calm empty celadon ground for text. Nothing in the centre.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted on the pale celadon ground.
TOP BAND (top 24% only): the pierced, gilded carved transom across the full width, openwork peonies and leaves in gold on dark lacquer, and below it at the centre a short swag of coral silk with embroidered peonies, with a red silk tassel at each end. Every tip ends by 24% of the height.
BOTTOM BAND (bottom 20% only): a strip of pastel tegel tiles across the full width, with a small kamcheng jar and a spray of pink peonies, soft yellow chrysanthemums and jade leaves at each bottom corner, slightly taller at the corners. Nothing rises above 80% of the height.
MIDDLE (from 24% to 80%): completely empty celadon ground, full width — a framed photo and the couple's names will be placed there.
```

## Prompt 4: oval frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an open OVAL frame of pierced, gilded carved wood: a ring of openwork peonies and leaves in gold leaf over dark lacquer, with a pair of small carved phoenixes facing each other at the top, and at the bottom a cluster of painted pink and coral peonies, white magnolia and jade leaves with a short red silk tassel hanging from it. Fuller at the top and bottom, lighter at the sides. The oval's outer edge is about 86% of the image width; its opening is about 66% of the width and 70% of the height, centred. Crisp edges on the gold and on every opening in the fretwork.
The inside of the oval, every opening in the openwork, and everything outside the frame must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE corner ornament anchored in the TOP-LEFT corner: a pierced, gilded corner bracket of carved fretwork running along the top and left edges, with a spray of pink and coral peonies, a soft yellow chrysanthemum and jade leaves growing from the corner, and a red silk tassel hanging from the bracket, trailing diagonally toward the centre. It fills about the top-left 55% of the square and thins out toward the centre. Crisp edges.
The background everywhere else, including inside every opening of the fretwork, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a single pink peony petal, 2) a small whole coral peony flower, 3) a white magnolia petal, 4) a small soft yellow chrysanthemum, 5) a jade-green leaf, 6) a short red silk tassel with a gold bead.
Each element about 60% of its grid cell, solid colour with soft shading (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain cobalt blue #2340C8 across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, tiles, ground, mist, haze, a shadow or a reflection anywhere, including the bottom third of the square, which is plain cobalt.
Before finishing, check the bottom third again: it must be the same flat cobalt blue #2340C8 as the top, with no haze or ground band.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of pale celadon porcelain-white paper (#EEF1E4) with a faint natural grain and a barely visible glaze sheen, evenly lit from edge to edge, no crackle, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale row of old Peranakan shophouses seen from across the street — two storeys, pastel facades in pink, jade and soft yellow, tall louvred shutters, plain clay-tiled roofs — with a frangipani tree between two of them, washed out and lighter than everything else in the set, filling the BOTTOM 28% of the image. They run off the bottom edge: there is NO blue key below them, and the image's bottom edge cuts through the facades. Their top edge is a clear outline of rooftops and the tree's crown against the background, not mist fading into it. No signboards, no lanterns, no lettering, no temple roofs.
Everything above, from the top edge down to 72% of the height, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: two large sprays of pink and coral peonies with jade leaves and a few buds, very close to the viewer and slightly soft, one at the LEFT edge and one at the RIGHT edge, cropped by the sides, each reaching no more than 18% of the width into the picture, between 8% and 58% of the height. The CENTRE of the image is empty. Nothing else anywhere: no flowers lower down.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, Chinese characters or double-happiness sign anywhere, including on jars, tassels and
      silk; no seals or watermark.
- [ ] No people, no living birds or animals; no lions, dragons, altars, incense, deities, temple roofs or ancestor
      tablets.
- [ ] No blue anywhere in the art: no blue-and-white porcelain, no turquoise kamcheng.
- [ ] Prompts 1, 2, 3: the empty zones really are empty celadon. Prompt 1 is symmetrical left to right.
- [ ] Prompts 4, 5, 6 and 8: the background is one flat, even **cobalt blue** right to every edge and inside every
      fretwork opening, with no floor, haze or blurred patch, including the lower third of the sprite sheet.
- [ ] Prompt 8a: the shophouses touch the bottom edge and have no signboards. Prompt 8b: the centre is empty.
- [ ] All look like one set: same celadon ground, same pinks and jade, same gilded carving.

**For a reviewer from the Peranakan (Chinese-Indonesian) community.** These were chosen by someone outside the
culture, so please check each one before it ships:
- Do the kamcheng, batik encim, gilded pintu pagar and tegel tiles read as *Indonesian* Peranakan (Semarang, Lasem,
  Pekalongan, Tangerang) rather than Singapore or Penang? Are the pintu pagar right for an Indonesian house, or are
  tall carved timber doors more familiar?
- The phoenix-and-peony pair is used as a motif on porcelain, cloth and carving. Is that comfortable for families of
  every faith, and is any other motif missing that would be expected at a wedding?
- The double-happiness sign is left out because it is text. Will couples miss it, and is there a non-text emblem
  that does the same job?
- The cover opens like a pair of doors. Does that suit, or does it recall a particular ceremony?
- Is the name "Porselen Giok" (porcelain and jade) a good fit, and does it avoid naming the community?
