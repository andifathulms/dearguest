# Scene art prompts: Taman Sage (`sage`)

**What these are for.** Three images that give the page depth: a second painting with near, middle and far
layers, objects that float beside the headings and move with the scroll, and an evening ending.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a garden archway seen in depth, the numbers in its calm centre |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's sprays again at dusk, with string lights and candles, behind the closing |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and the
painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/sage/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste C1, C3 and C4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Taman Sage".

**Cut-outs (C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat
right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the white paper; C4 on a dusk slate-green.** Neither has any cobalt. C4 is darker than the
page, so the closing's text turns to light ink over it.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Taman Sage". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Loose, airy botanical watercolour on cold-press white paper, like a high-end printed garden-wedding invitation. Transparent layered washes, soft gradients inside leaves and petals, delicate fine-line stems. Light and fresh, lots of breathing room.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT heavy or dark.
- DEPTH matters in this set: give objects gentle volume — light from the upper left, a soft shadow side, small highlights on glass, satin and metal — so they look lifted off the paper, while staying airy.

PALETTE
- Paper: clean warm white, base colour #FBFAF6, with a very faint cold-press paper grain.
- Greenery (the main element): sage and eucalyptus (#9CAF98, #7E968F, blue-grey #8FA3A3), olive leaves (#8C9A6B), a few darker accents (#5E7360).
- Flowers (accents, not the main mass): white garden roses, blush-pink ranunculus (#E8C4B8), tiny white baby's breath.
- Gold: muted gold (#B89A5E) only as a few fine leaf veins or tiny dots, and for the metal of objects when I ask for them.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no buildings, no birds or butterflies, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm white paper #FBFAF6. No blue anywhere.
A garden archway seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): beyond the arch, a soft garden in pale sage and grey-green washes — loose shapes of shrubs and slender trees, very low in contrast, as if far away in morning mist.
MIDDLE: a tall, slender arch of fine muted-gold wire wound with eucalyptus, olive and sage leaves, a few white garden roses and blush ranunculus. Its top runs across the TOP 22% of the height, and its two sides come down the LEFT and RIGHT edges, each no more than 15% of the width.
NEAR (the front): a few large eucalyptus stems, white roses and baby's breath at the two bottom corners, bigger and slightly richer in colour than the arch, a little soft at their outer edges, cut by the frame — as if close to the viewer.
BOTTOM 20% of the height: those near stems, with a few scattered white petals on the paper between them.
CENTRE, from 26% to 72% of the height and across the middle 70% of the width: completely calm — only the white paper #FBFAF6, with the far garden showing very faintly at its lowest contrast. No leaves, flowers or petals there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain white paper #FBFAF6, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one gentle volume — lit from the upper left, with a soft shadow side and small highlights — so it looks lifted. Every object must read clearly against a white page: give it enough sage, olive, blush and muted gold, never white on its own.
TOP-LEFT: two slim white taper candles in clear glass holders, their flames lit, with a short eucalyptus garland curling around their bases.
TOP-RIGHT: a small bundle of cream letters tied with a sage-green silk ribbon in a bow, with a sprig of olive tucked under the ribbon. The letters are blank: no writing, no stamps.
BOTTOM-LEFT: a small gift box wrapped in kraft-coloured paper, tied with a sage-green silk ribbon and bow, with one blush ranunculus and a eucalyptus sprig on top.
BOTTOM-RIGHT: a small glass bottle vase holding a few eucalyptus stems, one white rose and baby's breath.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but at DUSK. Portrait 9:16. No blue anywhere, and no white paper ground in this one image.
Paint the SAME composition as the attached cover painting — the spray of eucalyptus, olive, white roses and blush ranunculus at the top-left, and the smaller spray at the bottom-right — at dusk. The background is a deep dusk slate-green, base colour #2F3B39, in soft watercolour washes with the same faint paper grain. A fine string of tiny warm lights is woven through the top spray, and three white taper candles in clear glass holders stand among the bottom spray, lit; their warm glow touches the nearest petals and leaves, while the corners fall into deeper shadow.
The art stays in the TOP 30% and the BOTTOM 26% of the height, with any trailing stems no wider than 14% of the width at each side.
CENTRE, from 32% to 70% of the height and across the middle 70% of the width: completely calm, plain deep dusk slate-green #2F3B39 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, initials or watermark anywhere: the letters are blank. No people, no birds or butterflies.
- [ ] C1: no blue; the centre is plain white paper with only the faint far garden; the near stems at the bottom corners are clearly bigger than the arch; the top and bottom edges fade into plain white.
- [ ] C4: no blue and no white ground; the centre is plain dusk slate-green; the candles and lights are lit.
- [ ] C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third; four objects, well apart.
- [ ] All look like the theme's existing paintings: same paper, same washes, same greens.

**For a reviewer.** Taman Sage is used for Islamic, Christian, Catholic and general invitations alike, so please check:
- Do the lit candles and string lights read as neutral and festive to all four groups, or should C4 use lanterns instead?
- Do the letters, the gift box and the glass bottle vase suit the story, gift and RSVP sections?
