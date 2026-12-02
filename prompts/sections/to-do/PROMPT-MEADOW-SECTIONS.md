# Section art prompts: Padang Kosmos (`meadow`)

**What these are for.** Four pieces that give the invitation's sections depth, so the page is no longer flat paper
between the cover and the closing. They are painted in the same style as the theme's cover art
(`PROMPT-MEADOW-ASSETS.md`).

| Piece | File | Where it goes |
|---|---|---|
| S1 side spray | `section-edge` | grows in from the side edges of the sections (left, then mirrored on the right, alternating), behind the cards, and moves at its own speed as you scroll; large on desktop, where the sides are empty |
| S2 garland | `section-garland` | the painted divider between sections, in place of the thin drawn line |
| S3 wreath | `monogram-wreath` | around the couple's initials ("A & B") at the closing and between the two profiles |
| S4 card corner | `card-corner` | on the corners of the event cards, the gift cards and the RSVP form (top-left, mirrored at the bottom-right) |

The depth layers (`parallax-back`, `parallax-front`) are Prompt 8 of `PROMPT-MEADOW-ASSETS.md`, so there is no S5 or S6
here.

**How to use**
1. If you are still in the chat where you painted the cover set and the style is steady, paste S1–S4 there and skip
   Prompt 0. Otherwise open **one** new Gemini chat, attach the reference painting
   **`design/packs/meadow/masters/cover-bg-portrait.jpg`** (or your finished Prompt 1 image, if the pack isn't built
   yet), then paste **Prompt 0** with it.
2. Paste Prompts S1–S4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "section art for Padang Kosmos"
   (or "build it", if they come with the cover set).

**Cut-outs use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs (the palette is cream,
peach, coral-pink, white, butter yellow and green, with no blue). Keep it flat right to every edge: Gemini tends to add
a haze, a grass band or a floor along the bottom. That breaks the cut-out. Cosmos leaves and grasses are thread-fine:
ask for them slightly fuller and solid, with no blue trapped between them.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Padang Kosmos". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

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

## Prompt S1: side spray

File: **`section-edge`** · Aspect ratio **9:16** (portrait)

```
Image S1 of the set, same style as the attached painting. Portrait 9:16.
Paint ONE tall, loose spray of meadow flowers leaning in from the LEFT edge of the image, cut by it: long cosmos stems with coral-pink, peach, blush and white flowers and a few buds, feathery leaves, slender grass blades and two white seed heads, as if a clump of the meadow were bending in a breeze. The stems come in from the left edge, not up from a ground line. The art stays in the LEFT 42% of the width and between 8% and 92% of the height, fullest around the middle, with flower heads and grass tips reaching to the right and thinning out. Give the flowers gentle volume, lit from the upper left. Leaves and grass blades are slightly fuller and solid, with crisp edges and no background colour trapped between them.
Everything else — the right 58% of the width, the top 8% and the bottom 8% — must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no grass band, no floor, no haze.
```

## Prompt S2: garland divider

File: **`section-garland`** · Aspect ratio **16:9** (landscape)

```
Image S2 of the set, same style. Landscape 16:9.
Paint ONE long, slender horizontal garland lying across the CENTRE of the image: cosmos stems and meadow grasses laid end to end, with coral-pink, peach and white cosmos gathered at the centre, tied there with a short butter-yellow ribbon, and single buds and grass tips at both ends. It runs from about 6% to 94% of the width, fullest in the middle and tapering at both ends, roughly symmetrical, and stays between 38% and 62% of the height. Leaves and grasses slightly fuller and solid, crisp edges.
The background above, below and around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S3: wreath for the couple's initials

File: **`monogram-wreath`** · Aspect ratio **1:1** (square)

```
Image S3 of the set, same style. Square 1:1.
Paint ONE perfectly round wreath, centred: a ring of cosmos stems, feathery leaves and grasses with coral-pink, peach, blush and white cosmos, a few buds and two white seed heads, fuller at the bottom, lighter at the top, and one small peach butterfly resting on the ring at the upper right. Its outer edge is about 90% of the image width. The opening in the middle is a clean circle about 56% of the width, completely empty — two initials will be set there in type. Nothing reaching into the opening. Leaves slightly fuller and solid, crisp edges.
The inside of the wreath and everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S4: card corner

File: **`card-corner`** · Aspect ratio **1:1** (square)

```
Image S4 of the set, same style. Square 1:1.
Paint ONE small, delicate corner ornament anchored in the TOP-LEFT corner: a slender grass blade running along the top edge and a cosmos stem with feathery leaves running down the left edge, like an L, with one small coral-pink cosmos and a peach bud in the corner itself. Each arm reaches about 40% of the side, densest in the corner. Nothing beyond 45% of the width or of the height. It will sit on the corner of a text card, so keep it light. Crisp edges.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters or watermark anywhere; no people, no birds.
- [ ] Every background is one flat, even **cobalt blue** right to every edge, with no floor, grass band, haze or blurred patch.
- [ ] No magenta, purple or lilac flowers; no blue in the butterfly.
- [ ] S1: the spray comes in from the left edge and stays in the left half; S2: thin and centred; S3: the circle in the middle is empty; S4: top-left corner only.
- [ ] Leaves and grasses are solid enough to cut out, with no blue trapped between them.
- [ ] All look like the theme's cover: same cream paper, same coral, peach and white cosmos, same golden light.

**For a reviewer:** No regional or religious elements. Please check that the butterfly on the wreath reads as light and
joyful next to the couple's initials.
