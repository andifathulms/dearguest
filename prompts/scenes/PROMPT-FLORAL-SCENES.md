# Scene art prompts: Merah Anggur (`floral`)

**Why.** A reviewer found the theme lovely but *kurang efek timbul*: after the hero the page is flat wine
velvet. The code now gives it relief (raised gold-foil script, pressed cards, flowers casting shadows).
These pieces add real depth: things in front of the page that move with the scroll, a second painting with
near, middle and far layers, and the cover again by candlelight at the end.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a floral arch seen in depth, the numbers in its calm centre |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's flowers again at night, lit by candles, behind the closing |
| S4b card corner (retry) | `card-corner` | the corners of the event cards, gift cards and RSVP form. The first try came back as a crescent, not an L |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and
the painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/floral/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste C1, C3, C4 and S4b one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Merah Anggur".

**Cut-outs (C3, S4b) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 and C4 are full paintings on the wine velvet.** Neither has any cobalt.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Merah Anggur". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted botanical illustration, oil/gouache on textured paper, rich and luxurious, like a high-end printed wedding invitation. Soft painterly edges, visible brush texture, gentle shadows, no harsh outlines.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT flat.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on petals, satin and metal — so it looks raised off the page.

PALETTE
- Background: deep wine / burgundy velvet, base colour #4A0E1C, with subtle darker vignette (#2E0711) and faint mottled paper texture.
- Flowers: wine red, deep plum, dusty rose, a few cream/ivory blooms for contrast.
- Greenery: muted olive and sage, never bright green.
- Accents: antique gold (#C9A55C) as highlights, and for the metal of objects when I ask for them.

FLOWERS (use this mix in every image)
- Large garden peonies in wine and dusty rose (the main mass).
- Moth orchids (Phalaenopsis) in plum and white — the white "anggrek bulan" is Indonesia's national flower; include at least one cluster.
- Small white jasmine (melati) buds and sprays as delicate accents.
- Trailing amaranthus and willow-like hanging greenery, eucalyptus, a few dark berries.

ALWAYS
- No text, no letters, no numbers, no logos, no monograms, no signatures, no watermarks, no frames or borders drawn around the image.
- No people, no buildings, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the deep wine velvet background #4A0E1C. No blue anywhere.
A floral arch seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): beyond the arch, a dusk garden in pale, misty wine and mauve tones — soft silhouettes of trees and hanging wisteria-like amaranthus, low contrast, as if far away.
MIDDLE: a tall arch made entirely of peonies, moth orchids, jasmine and trailing greenery. Its top runs across the TOP 24% of the height, and its two sides come down the LEFT and RIGHT edges, each no more than 16% of the width.
NEAR (the front): a few very large peony blooms and leaves at the two bottom corners, bigger and richer in colour than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer.
BOTTOM 22% of the height: those near blooms, with scattered petals on the ground between them.
CENTRE, from 26% to 72% of the height and across the middle 68% of the width: completely calm — only the soft, dark wine velvet #4A0E1C, very faintly showing the far misty garden at its lowest contrast. No flowers, no petals, no objects there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain wine velvet #4A0E1C, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the metal, glass and satin — so it looks raised.
TOP-LEFT: a slender antique-gold candle holder with one tall ivory taper candle, its flame lit with a small warm glow, and a dusty-rose peony with a jasmine sprig at its foot.
TOP-RIGHT: a small bundle of old cream letters tied with a wine-red satin ribbon in a bow, with a sprig of white jasmine tucked under the ribbon. The letters are blank: no writing, no stamps.
BOTTOM-LEFT: a small square gift box wrapped in ivory paper, tied with a wide wine-red velvet ribbon and bow, with one white moth orchid resting on top.
BOTTOM-RIGHT: a cream envelope closed with a round antique-gold wax seal pressed with a single small flower (no letters, no initials), and a feather quill lying across it.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere.
Paint the SAME composition as the attached cover painting — the cascade of peonies, orchids, jasmine and amaranthus from the top corners, and the smaller arrangement at the bottom — at night, lit by candles. The background is a deeper night wine, base colour #2A0710, with the same faint velvet texture. Among the bottom arrangement stand three ivory taper candles of different heights in antique-gold holders, their flames lit; their warm light falls on the nearest petals and picks out the gold stamens, while the flowers at the top are lit more faintly and the corners fall into deep shadow.
The art stays in the TOP 30% and the BOTTOM 26% of the height, with the hanging greenery no wider than 14% of the width at each side.
CENTRE, from 32% to 70% of the height and across the middle 70% of the width: completely calm, plain deep night wine #2A0710 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

## Prompt S4b: card corner (retry)

File: **`card-corner`** · Aspect ratio **1:1** (square) · cut-out on cobalt

The first try painted a curved crescent around the middle. This one spells the L out.

```
Image S4b of the set, same style. Square 1:1.
Paint ONE small, delicate corner ornament shaped like the letter L, anchored in the TOP-LEFT corner of the image:
- its HORIZONTAL arm runs along the very top edge, from the top-left corner to 42% of the width, no deeper than 14% of the height;
- its VERTICAL arm runs down the very left edge, from the top-left corner to 42% of the height, no wider than 14% of the width;
- the two arms meet in the top-left corner, where one dusty-rose peony bud, a few white jasmine buds and an olive leaf sit — the densest point.
Small jasmine sprays and fine olive tendrils make up the arms, thinning out toward their ends. It must NOT curve into a ring, crescent or wreath, and nothing may reach the centre, the right half or the bottom half of the image.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, initials or watermark anywhere: the letters are blank and the wax seal shows a flower only. No people.
- [ ] C1: no blue; the centre is plain wine velvet; near blooms at the bottom corners are clearly bigger than the arch; the top and bottom edges fade into plain wine.
- [ ] C4: no blue; the centre is plain deep night wine; the candles are lit.
- [ ] C3 and S4b: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third of the props sheet.
- [ ] C3: four objects, well apart. S4b: an L along the top and left edges, not a curve.
- [ ] All look like the theme's existing paintings: same velvet, same colours, same brushwork.

**For a reviewer.** Merah Anggur is used for Islamic, Christian, Catholic and general invitations alike, so please check:
- Do lit candles read as neutral and festive to all four groups? In particular, could Muslim families read the candles as a church or Christian symbol, or should C4 use lanterns (lentera) instead?
- Are the letters, the gift box and the sealed envelope with a quill fitting for the story, gift and RSVP sections, or do they feel Western? Would a local alternative (a woven seserahan tray, a hantaran box) suit the gift section better?
