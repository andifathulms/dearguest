# Prompts for the Melayu pack art (Gemini image generation)

**Theme:** "Tepak Kuning" (id `melayu`, category *Pesona Nusantara*). A Malay wedding of Riau, Jambi, Deli and West
Kalimantan, on soft butter-ivory paper:
- the **pelaminan**: a tabir (backdrop curtain) of **royal-yellow satin** (*kuning diraja*) hung in swags and tied
  back with gold cords and tassels, under a langit-langit valance;
- panels of **deep green velvet with kain tekat**, raised gold-thread embroidery of flowers and tendrils;
- the brass **tepak sirih** with its small lidded cups, and **bunga telur** standing in a footed brass **pahar**;
- the **rumah Melayu** on stilts, its roof ridge crossed at each end by carved **selembayung**, with a *lebah
  bergantung* valance under the eaves;
- **melur** (jasmine), **kenanga** and shredded **pandan**, and a touch of maroon in a rose and a cord.

How it differs from its neighbours in *Pesona Nusantara*:
- **Limas Emas** (Palembang): gold lak on dark maroon lacquer, carved doors.
- **Gonjong Songket** (Minang): black lacquer, red songket and gonjong horns.
- **Tepak Kuning** (this pack): a **light** pack, pale yellow paper with royal-yellow satin, deep green velvet and
  gold embroidery. It is cloth and brass, not lacquer and carving.

Songket appears only as a folded cloth or a narrow runner, so it doesn't compete with Gonjong Songket. Maroon is an
accent, never a ground.

**Section and scene pieces** are in their own files, for their own chats:
- `prompts/sections/to-do/PROMPT-MELAYU-SECTIONS.md` (S1–S4);
- `prompts/scenes/to-do/PROMPT-MELAYU-SCENES.md` (C1–C4).

Both repeat Prompt 0 below and ask for the finished Prompt 1 painting as their reference. A pack ships only with
all three files done.

**Motion (suggested):** `exit: "curtain"` (the cover is the pelaminan's yellow tabir: its two halves gather to the
sides), `signature: ["shimmer", "breathe"]`. The shimmer is light running over the gold tekat and the satin; the
breathe floats the framed portrait. `sway` is left out because the closing scene replaces the closing's hanging
corner art, so it would have nothing to move. If Prompt 8 is delivered, the far kampung of rumah Melayu trails the
hero's scroll and the near kenanga sprigs move ahead of it.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something
   with objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it
   gains real depth.
4. Then do the section and scene files. If the style has drifted, open a new chat for each, attach your finished
   Prompt 1 image, and paste that file's Prompt 0.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat cobalt blue (#2340C8).** The palette is butter-ivory, royal yellow, gold, deep green and
  maroon, with no blue and no lilac. Cobalt is also the furthest colour from royal yellow, so the cut-out edges
  separate cleanly. Thin gold thread and tassel fringe must stay crisp, with no blue showing between the threads.
- **Yellow on pale yellow fades.** Every cut-out and every object must carry deep green, maroon or a strong gold
  shadow side, so it still reads when it is set on the pale page.
- **The sprite sheet and the props sheet float on plain key colour.** The wording that kept the earlier sheets flat
  stays, and it is said twice.
- **Depth layers:** the far layer touches the bottom edge with a clear roofline, and the near layer comes in from the
  sides with an empty centre.
- **The scene paintings' calm areas come back smaller than asked**, so their percentages ask a little wider than the
  page needs.
- **Shadows are painted into the full paintings only.** Cut-outs have no cast shadows: a shadow on the key colour
  turns into a grey smear.
- **No weapons:** no keris in the groom's attire, and no *kacip* (betel cutter) in the tepak sirih.
- **No script:** Jawi or Arabic calligraphy is text, so none appears, not even as an ornament.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital Malay wedding invitation theme called "Tepak Kuning". Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache with raised gold-thread detail on soft butter-ivory paper, like a refined printed invitation for a Malay wedding in Riau or Deli. Gracious and royal but airy: satin that falls in soft folds, velvet with gold embroidery that stands off the cloth, polished brass, fresh flowers. Generous calm empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, bright highlights on satin, gold thread and brass — so it looks raised off the page.

PALETTE
- Paper: soft butter-ivory, base colour #F7EDCC, with faint paper fibres.
- Royal yellow (kuning diraja) satin: #E2AE1F, with deep golden shadows #B5850F and pale sheen highlights.
- Gold thread and brass: #C2932F, with bright highlights #EED48A.
- Deep green velvet: #1F4A34.
- Maroon, as a small accent only (a rose, a cord, a narrow border): #7A1E2A.
- Flowers: white melur (jasmine), kenanga (ylang-ylang) in yellow-green #C9C46A, leaves and pandan in green #3E6B3A.
- No blue and no purple anywhere.

MALAY ELEMENTS (use where each prompt says)
- Pelaminan: the raised wedding dais. Its tabir is a backdrop curtain of royal-yellow satin hung in soft swags and tied back with gold cords and tassels; above it a langit-langit valance with a scalloped hem and small gold tassels.
- Kain tekat: deep green velvet embroidered in raised gold thread with flowers and flowing tendrils — awan larat (cloud-and-tendril scrolls) and bunga cengkih (a small four-petalled clove-flower motif).
- Rumah Melayu: the Malay wooden house on stilts. At each end of its roof ridge, a selembayung — two slender carved boards crossing in an X, their tips curling into leaf tendrils. Under the eaves a lebah bergantung valance of small carved hanging drops; railings of kisi-kisi with pierced flower motifs. Architecture only.
- Songket tabur: royal-yellow or deep-green cloth with small scattered gold flowers — folded or laid as a runner, never worn.
- Tepak sirih: a rectangular brass betel box with small round lidded cups (cembul) set inside it, standing on a square of yellow tekat cloth. No cutter or blade.
- Bunga telur: a bouquet of slender stems, each ending in a small paper flower in red, gold or green around a little decorated egg holder, standing upright in a pahar — a footed brass dish.
- Flowers: melur strung in strands or loose, drooping kenanga, a few deep-maroon roses, shredded pandan leaves.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no calligraphy or script of any kind, no frames or borders around the image.
- No people, no animals, no weapons (no keris, no blades), no religious symbols, no mosques or domes, no flags or pennants.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted. The composition must be close to SYMMETRICAL left to right: the image will be split down the centre and the two halves gather to the sides like a curtain.
TOP (the top 20% of the height): a langit-langit valance across the full width — royal-yellow satin gathered in three soft swags over a band of deep green velvet with raised gold tekat (awan larat tendrils), its scalloped hem finished with small gold tassels and a short strand of melur at the centre.
LEFT and RIGHT edges, each no more than 14% of the width: the royal-yellow satin tabir falling in deep folds from the valance to the bottom, tied back at about 62% of the height with a gold cord and a heavy gold tassel, with a narrow green-velvet tekat border along its inner edge.
BOTTOM (the bottom 16% of the height): the front step of the pelaminan, covered by a royal-yellow songket tabur runner with a thin maroon border. A brass tepak sirih on yellow tekat cloth stands at the centre; a footed brass pahar of bunga telur stands at each bottom corner; a few melur and kenanga flowers lie on the step.
The CENTRE — from 24% to 82% of the height, the middle 70% of the width — must be calm, empty butter-ivory paper (#F7EDCC) with only faint fibres. No tassels, petals or folds reach into that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted. Close to symmetrical left to right.
Along the LEFT and RIGHT edges, each about 22% of the width: the royal-yellow satin tabir in swags, tied back with gold cords and tassels, with its green-velvet tekat border; behind each curtain, the gable end of a rumah Melayu with its crossed selembayung and a lebah bergantung valance shows faintly in the top corner; a footed brass pahar of bunga telur and a spray of kenanga stand at the foot of each side.
Along the very top edge, a slim langit-langit valance with small gold tassels runs across the full width, no deeper than 9% of the height.
The CENTRE 54% of the width, from 12% of the height to the bottom, is calm empty butter-ivory paper for text. Nothing in the centre.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted.
TOP BAND (top 24% only): a langit-langit valance across the full width — a band of deep green velvet with raised gold tekat, and below it royal-yellow satin gathered in three short swags, each swag ending in a gold tassel, with a strand of melur at the centre. Every tassel and petal ends by 24% of the height.
BOTTOM BAND (bottom 20% only): the pelaminan step along the bottom with a royal-yellow songket tabur runner, a small brass tepak sirih at the centre, and at each bottom corner a footed brass pahar of bunga telur with kenanga and melur, slightly taller at the corners. Nothing rises above 80% of the height.
MIDDLE (from 24% to 80%): completely empty butter-ivory paper, full width — a framed photo and the couple's names will be placed there.
```

## Prompt 4: oval frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an elegant OVAL frame: a band of deep green velvet embroidered all round in raised gold tekat (awan larat tendrils and small bunga cengkih), edged with a fine gold cord. At the top, a small spray of melur and kenanga; at the bottom, a short swag of royal-yellow satin gathered by a gold tassel, with a deep-maroon rose. The oval's outer edge is about 86% of the image width; its opening is about 66% of the width and 70% of the height, centred. Crisp edges on the cord, the tassel threads and the petals.
The inside of the oval and everything outside the frame must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE corner ornament anchored in the TOP-LEFT corner: a corner of deep green velvet with raised gold tekat tendrils along the top and left edges, a swag of royal-yellow satin hanging from it and gathered by a gold cord with a heavy gold tassel, and a spray of melur strands and drooping kenanga trailing diagonally toward the centre. It fills about the top-left 55% of the square and thins out toward the centre. Crisp edges.
The background everywhere else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a white melur flower, 2) a white melur bud, 3) a single kenanga flower with its drooping yellow-green petals, 4) a short curled strip of shredded green pandan leaf, 5) a deep-maroon rose petal, 6) a small gold bunga cengkih motif in raised gold thread, like a loose embroidered sequin.
Each element about 60% of its grid cell, solid colour with soft shading (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain cobalt blue #2340C8 across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, a cloth, ground, mist, haze, a shadow or a reflection anywhere.
The bottom third of the square is the same plain flat cobalt blue #2340C8 as the top: the two lower rows of space float exactly like the top, with no band, no haze and no ground beneath them.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of soft butter-ivory paper (#F7EDCC) with faint natural fibres, evenly lit from edge to edge, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale row of rumah Melayu on stilts, their roof ridges crossed by selembayung at each end, with coconut and nipah palms between them, washed out and lighter than everything else in the set, filling the BOTTOM 28% of the image. They run off the bottom edge: there is NO blue key below them, and the image's bottom edge cuts through their stilts. Their top edge is a clear outline of rooftops, crossed selembayung and palm crowns against the background, not mist fading into it.
Everything above, from the top edge down to 72% of the height, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: a few large sprigs very close to the viewer and slightly soft — drooping kenanga with long pandan leaves and a strand of melur — one group coming in from the LEFT edge near the top and one from the RIGHT edge a little lower, cropped by the sides, each reaching no more than 18% of the width into the picture, both between 6% and 58% of the height. The CENTRE of the image is empty, and nothing is below 58% of the height. Nothing else anywhere.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, calligraphy or watermark anywhere; no people; no keris, blades or betel cutter; no mosque,
      dome or flag.
- [ ] Prompts 1, 2, 3: the empty zones really are empty paper. Prompt 1 is close to symmetrical left to right.
- [ ] Prompts 4, 5, 6 and 8: the background is one flat, even **cobalt blue** right to every edge, with no floor, haze,
      blurred patch or cast shadow, including the lower third of the sprite sheet.
- [ ] Gold thread and tassel fringe are crisp, with no blue between the threads.
- [ ] Every cut-out has deep green, maroon or a strong gold shadow, so it reads on the pale paper.
- [ ] Prompt 8a: the houses touch the bottom edge with a clear roofline. Prompt 8b: the centre and the lower part are
      empty.
- [ ] Nothing reads as Limas Emas (maroon lacquer) or Gonjong Songket (black lacquer, gonjong horns).
- [ ] All look like one set: same butter-ivory paper, same royal yellow, same green velvet and gold tekat.

**For a reviewer from the Malay community (Riau, Jambi, Deli or West Kalimantan).** These were chosen by someone
outside the culture, so please check each one before it ships:
- **Royal yellow.** *Kuning diraja* was once reserved for the sultan's household. Is it right for any couple at a
  wedding, where the couple are *raja sehari*? Or should the yellow lean softer?
- **Recognition.** Do the yellow tabir, the green tekat velvet, the tepak sirih and the bunga telur read as Malay at
  first glance, and as one shared Malay look rather than one region's?
- **Selembayung.** The crossed finials are typically Riau. Do they suit couples from Deli, Jambi or West Kalimantan,
  or should the far houses be plainer?
- **Tepak sirih.** Is a brass box with cembul cups right, or would a velvet-covered box with tekat be expected? The
  *kacip* is left out because it is a blade.
- **Bunga telur and flowers.** Is the bunga telur on a pahar shown correctly? Are melur and kenanga, with shredded
  pandan for *bunga rampai*, the right flowers?
- **Opening.** Does a tabir that gathers to the sides suit the cover?
- **Name.** The pack's name describes the look ("Tepak Kuning"), not the ethnic group.
