# Section art prompts: Tepak Kuning (`melayu`)

**What these are for.** Four pieces that give the invitation's sections depth, so the page is no longer flat paper
between the cover and the closing. They are painted in the same style as the theme's cover art
(`PROMPT-MELAYU-ASSETS.md`).

| Piece | File | Where it goes |
|---|---|---|
| S1 side spray | `section-edge` | grows in from the side edges of the sections (left, then mirrored on the right, alternating), behind the cards, and moves at its own speed as you scroll; large on desktop, where the sides are empty |
| S2 garland | `section-garland` | the painted divider between sections, in place of the thin drawn line |
| S3 wreath | `monogram-wreath` | around the couple's initials ("A & B") at the closing and between the two profiles |
| S4 card corner | `card-corner` | on the corners of the event cards, the gift cards and the RSVP form (top-left, mirrored at the bottom-right) |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/melayu/masters/cover-bg-portrait.jpg`**
   (the finished Prompt 1 image), then paste **Prompt 0** with it.
2. Paste Prompts S1–S4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder. If the cover set is already built,
   tell me "section art for Tepak Kuning"; if it arrives together with the cover set, "build it" covers both.

**Cut-outs use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat right to
every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out. The page is pale yellow,
so each piece must carry deep green, maroon or a strong gold shadow side: yellow alone disappears on it.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital Malay wedding invitation theme called "Tepak Kuning". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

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

## Prompt S1: side spray

File: **`section-edge`** · Aspect ratio **9:16** (portrait)

```
Image S1 of the set, same style as the attached painting. Portrait 9:16.
Paint ONE tall spray anchored to the LEFT edge of the image and cut by it: a length of royal-yellow satin tabir falling in soft folds along the left edge with its narrow green-velvet tekat border, gathered at the middle by a gold cord with a heavy gold tassel, and over it a long spray of drooping kenanga, pandan leaves and two hanging strands of melur. The art stays in the LEFT 42% of the width and between 8% and 92% of the height, fullest around the middle, with fine leaf tips and melur buds reaching to the right and thinning out. Crisp edges on the tassel threads and petals.
Everything else — the right 58% of the width, the top 8% and the bottom 8% — must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no pool of cloth.
```

## Prompt S2: garland divider

File: **`section-garland`** · Aspect ratio **16:9** (landscape)

```
Image S2 of the set, same style. Landscape 16:9.
Paint ONE long, slender horizontal garland lying across the CENTRE of the image: a strand of melur with small kenanga flowers and green pandan leaves along it, a deep-maroon rose with a small gold bunga cengkih motif at the centre, and one short gold tassel hanging below the middle. It runs from about 6% to 94% of the width, fullest in the middle and tapering to single melur buds at both ends, roughly symmetrical, and stays between 38% and 62% of the height. Crisp edges.
The background above, below and around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S3: wreath for the couple's initials

File: **`monogram-wreath`** · Aspect ratio **1:1** (square)

```
Image S3 of the set, same style. Square 1:1.
Paint ONE perfectly round wreath, centred: a ring of deep green velvet embroidered in raised gold tekat (awan larat tendrils), edged with a fine gold cord, wound with melur and kenanga, with two deep-maroon roses and a short swag of royal-yellow satin with a gold tassel at the bottom. Its outer edge is about 90% of the image width. The opening in the middle is a clean circle about 56% of the width, completely empty — two initials will be set there in type. Fuller at the bottom, lighter at the top, and nothing reaching into the opening. Crisp edges.
The inside of the wreath and everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S4: card corner

File: **`card-corner`** · Aspect ratio **1:1** (square)

```
Image S4 of the set, same style. Square 1:1.
Paint ONE small, delicate corner ornament anchored in the TOP-LEFT corner: a fine awan larat tendril in raised gold thread running along the top edge and down the left edge like an L, with a tiny bunga cengkih motif and one melur bud in the corner itself. Each arm reaches about 40% of the side, densest in the corner. Nothing beyond 45% of the width or of the height. It will sit on the corner of a text card, so keep it light, but give the gold a clear darker shadow side so it reads on pale paper.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, calligraphy or watermark anywhere; no people; no blades.
- [ ] Every background is one flat, even **cobalt blue** right to every edge, with no floor, haze, blurred patch or
      cast shadow.
- [ ] S1: the spray stays in the left half; S2: thin and centred; S3: the circle in the middle is empty; S4: top-left
      corner only.
- [ ] Gold thread and tassels are crisp, with no blue between the threads; every piece has green, maroon or a strong
      gold shadow, so it reads on the pale page.
- [ ] All look like the theme's cover: same paper, same royal yellow, same green velvet and gold tekat.

**For a reviewer:** the tabir is shown as cloth only, and the songket only folded or as a runner. Are the awan larat
and bunga cengkih motifs right for kain tekat, and is a velvet-and-tekat ring a fitting frame for the couple's
initials?
