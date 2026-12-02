# Scene art prompts: Pampas Kraft (`rustic`)

**What these are for.** Three images that give the page depth: a second painting with near, middle and far
layers, objects that float beside the headings and move with the scroll, and an evening ending.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a pampas meadow seen in depth, the numbers in its calm centre |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's sprays again at dusk, with candlelight and string lights, behind the closing |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and the
painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/rustic/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste C1, C3 and C4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Pampas Kraft".

**Cut-outs (C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out. **C1 is a full painting on the kraft paper; C4 on a dusk brown.** Neither has any cobalt. C4 is darker than the page, so the closing's text turns to light ink over it.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Pampas Kraft". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache and watercolour botanical illustration on warm kraft paper, like a high-end letterpress invitation for a rustic garden or barn wedding. Soft, matte, dry-brush texture in the grasses; delicate fine-line stems; warm late-afternoon light. Generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT boho clip-art.
- DEPTH matters in this set: give objects gentle volume — light from the upper left, a soft shadow side, small highlights on glass, twine and paper — so they look lifted off the kraft, while staying matte and soft.

PALETTE
- Paper: warm light kraft, base colour #E9D9BF, with faint natural fibres and flecks.
- Pampas and grasses (the main element): cream #F3EAD8 shading to oat #D8C3A0 and wheat #C9A66B.
- Dried flowers (accents): terracotta #B9643F, dusty rose #C99088, rust #9A4A2A, a little bleached ivory.
- Leaves: muted eucalyptus grey-green #8E9A84 and dried ruscus #B8A27A.
- Details: natural jute twine #A88B5E, a deep brown #4A3424 for the finest stems only.
- No blue anywhere.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no animals, no buildings, no vases, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm kraft paper #E9D9BF. No blue anywhere.
A pampas meadow seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): soft rolling fields of pale grass under a warm late-afternoon haze, very light and low in contrast, as if far away.
MIDDLE: a loose swag of dried flowers and pampas tied with jute twine hanging across the TOP 20% of the height, and tall pampas plumes rising along the LEFT and RIGHT edges, each no more than 15% of the width.
NEAR (the front): large pampas plumes, terracotta and dusty-rose dried roses and eucalyptus at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — along the BOTTOM 20% of the height.
CENTRE, from 24% to 74% of the height and across the middle 70% of the width: completely calm — only the kraft paper #E9D9BF, with the far fields showing faintly at their lowest contrast. No grasses, flowers or twine there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain kraft paper #E9D9BF, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one gentle volume — lit from the upper left, with a soft shadow side and small highlights — so it looks lifted. Every object must read clearly against a kraft page: use terracotta, rust, deep brown, eucalyptus and cream, never kraft-beige on its own.
TOP-LEFT: a short glass jar candle wrapped with jute twine, its flame lit, with a pampas sprig and a dried rose tucked into the twine.
TOP-RIGHT: a small bundle of blank kraft envelopes tied with jute twine in a bow, with a dried terracotta rose and a sprig of ruscus under the twine. No writing, no stamps.
BOTTOM-LEFT: a small gift box wrapped in kraft paper, tied with jute twine, with a pampas plume and a dusty-rose bloom on top.
BOTTOM-RIGHT: a small woven rattan basket holding dried flowers, pampas and eucalyptus.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but at DUSK. Portrait 9:16. No blue anywhere, and no kraft ground in this one image.
Paint the SAME composition as the attached cover painting — the spray of pampas, dried roses and eucalyptus at the top-right, and the twine-tied bouquet at the bottom-left — at dusk. The background is a deep warm dusk brown, base colour #2E2117, with the same faint paper fibres. A fine string of tiny warm lights is woven through the top spray, and three glass jar candles wrapped in twine stand lit beside the bottom bouquet; their glow catches the pampas plumes and the edges of the petals, while the corners fall into deeper shadow.
The art stays in the TOP 30% and the BOTTOM 26% of the height, with any trailing plumes no wider than 14% of the width at each side.
CENTRE, from 32% to 70% of the height and across the middle 70% of the width: completely calm, plain deep dusk brown #2E2117 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere: the envelopes are blank. No people, no animals, no buildings.
- [ ] C1: no blue; the centre is plain kraft with only the faint far fields; the near plumes at the bottom corners are clearly bigger; the top and bottom edges fade into plain kraft.
- [ ] C4: no blue and no kraft ground; the centre is plain dusk brown; the candles and lights are lit.
- [ ] C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third; four objects, well apart.
- [ ] All look like the theme's existing paintings: same paper or lacquer, same colours, same brushwork.

**For a reviewer.** Pampas Kraft is used for Islamic, Christian, Catholic and general invitations alike, so please check:
- Do the candles and string lights read as neutral and festive to all four groups?
- Do the twine-tied envelopes, the kraft gift box and the rattan basket suit the story, gift and RSVP sections?
