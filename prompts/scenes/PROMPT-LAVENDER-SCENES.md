# Scene art prompts: Wisteria Lila (`lavender`)

**What these are for.** Three images that give the page depth: a second painting with near, middle and far
layers, objects that float beside the headings and move with the scroll, and an evening ending.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a wisteria arbour seen in depth, the numbers in its calm centre |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's wisteria again at twilight with soft lanterns, behind the closing |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and the
painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/lavender/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste C1, C3 and C4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Wisteria Lila".

**Cut-outs (C3) use flat orange #F08A00**, the same key colour as this theme's other cut-outs (the palette is lilac
and violet, which a blue despill would grey). Keep it flat right to every edge: Gemini tends to add a haze or a floor
along the bottom. That breaks the cut-out. The props have **no flames**: an orange flame would be keyed out with
the background. **C1 is a full painting on the white paper; C4 on a twilight violet.** Neither has any orange key
colour. C4 is darker than the page, so the closing's text turns to light ink over it.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Wisteria Lila". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Delicate botanical watercolour on soft white cold-press paper, like a high-end printed garden-wedding invitation. Transparent layered washes, gentle gradients inside petals, fine-line stems, a dreamy light. Generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT heavy or dark.
- DEPTH matters in this set: give objects gentle volume — light from the upper left, a soft shadow side, small highlights on silver, glass and satin — so they look lifted off the paper, while staying airy.

PALETTE
- Paper: soft warm white, base colour #FBF8FB, with a very faint paper grain and the faintest lilac tint.
- Wisteria (the main element): lilac #C3AEDB, pale violet #A88BCB, deeper violet accents #7E62A8, with paler tips #E4D9F0.
- Flowers (accents): lavender sprigs #9A86C2, white sweet peas, pale lilac roses #D9C8E6.
- Leaves: silver-sage #A9B5A2 and soft green #8EA08A.
- Silver: soft silver #C9CBD3, for a few fine lines or tiny dots, and for the metal of objects when I ask for them.
- No orange, no yellow, no warm browns anywhere.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no animals, no buildings except where I ask for the arbour, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no orange

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the soft white paper #FBF8FB. No orange or yellow anywhere.
A wisteria arbour seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): a long tunnel of wisteria fading away into a pale lilac mist, its far end very soft and low in contrast, as if far away.
MIDDLE: the near end of the arbour — slender pale wooden posts at the LEFT and RIGHT edges, each no more than 14% of the width, and a beam across the TOP 20% of the height, all heavy with hanging wisteria racemes in lilac and violet.
NEAR (the front): large lavender sprigs, white sweet peas and pale lilac roses at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — with a few fallen wisteria petals on the paper along the BOTTOM 18% of the height.
CENTRE, from 24% to 74% of the height and across the middle 70% of the width: completely calm — only the white paper #FBF8FB, with the far misty tunnel showing faintly at its lowest contrast. No racemes, flowers or petals there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain white paper #FBF8FB, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on orange

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty orange between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one gentle volume — lit from the upper left, with a soft shadow side and small highlights on the silver, glass and satin — so it looks lifted. Every object must read clearly against a white page: give it enough lilac, violet, silver-sage and silver, never white on its own. No flames, no candles, nothing orange or yellow in the objects.
TOP-LEFT: two plain silver wedding rings resting together on an open pale lilac rose, with a short wisteria raceme beside it. The rings are smooth: no engraving, no stones.
TOP-RIGHT: a small stack of blank ivory envelopes tied with a lilac satin ribbon in a bow, with a lavender sprig tucked under it. No writing, no stamps, no seal design.
BOTTOM-LEFT: a small round gift box in pale lilac, tied with a silver-grey satin ribbon and bow, with a white sweet pea on its lid.
BOTTOM-RIGHT: a small glass jar with a silver lid, holding lavender sprigs and a sprig of wisteria.
The background everywhere must be completely flat, uniform, plain orange #F08A00 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain orange exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat orange #F08A00 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no orange

```
Image C4 of the set, same style and brushwork, but at TWILIGHT. Portrait 9:16. No orange key colour anywhere, and no white paper ground in this one image.
Paint the SAME composition as the attached cover painting — the wisteria hanging across the top, and the lavender, sweet peas and leaves along the bottom — at twilight. The background is a deep twilight violet, base colour #2A2340, in soft watercolour washes with the same faint paper grain. Two small round paper lanterns hang among the wisteria with a soft pale glow, and a few tiny silvery lights are woven through the racemes; their light touches the nearest petals with a cool shimmer, while the corners fall into deeper shadow.
The art stays in the TOP 30% and the BOTTOM 24% of the height, with any trailing racemes no wider than 14% of the width at each side.
CENTRE, from 32% to 72% of the height and across the middle 70% of the width: completely calm, plain deep twilight violet #2A2340 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, initials or watermark anywhere: the envelopes and rings are blank. No people, no animals.
- [ ] C1: no orange or yellow; the centre is plain white paper with only the faint far tunnel; the near flowers at the bottom corners are clearly bigger than the arbour; the top and bottom edges fade into plain white.
- [ ] C3: one flat, even **orange** right to every edge, with no floor, haze or shadow, including the lower third; four objects, well apart; no flames or yellow anywhere in the objects.
- [ ] C4: no orange key colour and no white ground; the centre is plain twilight violet; the lanterns glow softly.
- [ ] All look like the theme's existing paintings: same paper, same washes, same lilacs.

**For a reviewer.** Wisteria Lila is used for Islamic, Christian, Catholic and general invitations alike, so please check:
- Do the paper lanterns read as neutral and festive to all four groups?
- Do the rings, the envelopes, the gift box and the jar of lavender suit the events, story, gift and RSVP sections?
