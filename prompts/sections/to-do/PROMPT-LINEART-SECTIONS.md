# Section art prompts: Lili Tinta (`lineart`)

**What these are for.** Four pieces that give the invitation's sections depth, so the page is not flat paper between
the cover and the closing. They are drawn in the same style as the theme's cover and hero
(`PROMPT-LINEART-ASSETS.md`).

| Piece | File | Where it goes |
|---|---|---|
| S1 side spray | `section-edge` | grows in from the side edges of the sections (left, then mirrored on the right, alternating), behind the cards, and moves at its own speed as you scroll; large on desktop, where the sides are empty |
| S2 garland | `section-garland` | the painted divider between sections, in place of the thin drawn line |
| S3 wreath | `monogram-wreath` | around the couple's initials ("A & B") at the closing and between the two profiles |
| S4 card corner | `card-corner` | on the corners of the event cards, the gift cards and the RSVP form (top-left, mirrored at the bottom-right) |

**How to use**
1. If you are still in the chat where you made the cover, skip Prompt 0 and paste S1–S4 there. Otherwise open **one**
   new Gemini chat, attach the reference painting **`design/packs/lineart/masters/cover-bg-portrait.jpg`**, then paste
   **Prompt 0** with it.
2. Paste Prompts S1–S4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it" (with the rest of
   the set) or "section art for Lili Tinta" (on their own).

**Cut-outs use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs (the palette has no
blue). Keep it flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the
cut-out. **No sage swatch in these pieces:** a loose wash on the key colour turns into a grey-blue halo. Washes stay
inside the ink outlines.

**Unlike Lengkung Pasir's set** (olive sprigs, a gold ring, gold L-lines), these are lilies and eucalyptus in graphite
line, and the wreath is a crescent, not two matching sprigs.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Lili Tinta". The attached image is from that set: match its style, palette, paper and line exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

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

## Prompt S1: side spray

File: **`section-edge`** · Aspect ratio **9:16** (portrait)

```
Image S1 of the set, same style as the attached painting. Portrait 9:16.
Paint ONE tall Casablanca lily stem leaning in from the LEFT edge of the image, cut by it, drawn in fine graphite ink line: a long, gently curving stem with narrow leaves, two open lilies around the middle, three closed buds toward its tip, and a slim eucalyptus stem with round grey-green leaves crossing behind it. The art stays in the LEFT 40% of the width and between 8% and 92% of the height, fullest around the middle, with the bud tips reaching to the right and thinning out. Keep it airy: one stem and a sprig, not a bush. The white petals have a clear ink outline and a warm-grey shadow side; every wash stays inside its outline. Crisp lines, no blue between the thin stems.
Everything else — the right 60% of the width, the top 8% and the bottom 8% — must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze.
```

## Prompt S2: garland divider

File: **`section-garland`** · Aspect ratio **16:9** (landscape)

```
Image S2 of the set, same style. Landscape 16:9.
Paint ONE long, slender horizontal spray lying across the CENTRE of the image, like a single pressed stem on a page: a lily stem with one open Casablanca lily slightly left of centre and closed buds toward the right end, laid over a slim eucalyptus stem with round grey-green leaves that runs on toward the left end. It runs from about 10% to 90% of the width, tapering to a single bud at the right and a single round leaf at the left — gently asymmetric, not a mirrored garland — and stays between 40% and 60% of the height. Keep it sparse. The white petals have a clear ink outline and a warm-grey shadow side; every wash stays inside its outline. Crisp lines.
The background above, below and around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S3: wreath for the couple's initials

File: **`monogram-wreath`** · Aspect ratio **1:1** (square)

```
Image S3 of the set, same style. Square 1:1.
Paint ONE round, open crescent wreath, centred: a single fine graphite-ink circle, and along its LEFT half a lily stem curving with the circle from the bottom to the top — an open Casablanca lily at the bottom left, buds and narrow leaves climbing to the top — with a short eucalyptus sprig of round grey-green leaves tucked in at the bottom. The RIGHT half of the circle is only the bare fine ink line. Its outer edge is about 88% of the image width. The opening in the middle is a clean circle about 60% of the width, completely empty — two initials will be set there in type. Nothing reaching into the opening. The white petals have a clear ink outline and a warm-grey shadow side. Crisp lines.
The inside of the wreath and everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S4: card corner

File: **`card-corner`** · Aspect ratio **1:1** (square)

```
Image S4 of the set, same style. Square 1:1.
Paint ONE small, delicate corner ornament anchored in the TOP-LEFT corner: a slim eucalyptus stem drawn in fine graphite line, bent into an L that runs along the top edge and down the left edge, each arm reaching about 40% of the side, with a few small round grey-green leaves along it, and one closed white lily bud with a clear ink outline in the corner itself. Nothing beyond 45% of the width or of the height. It will sit on the corner of a text card, so keep it very light.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters or watermark anywhere; no people.
- [ ] Every background is one flat, even **cobalt blue** right to every edge, with no floor, haze or blurred patch.
- [ ] No sage swatch or loose wash outside the ink outlines; the eucalyptus is grey-green, not blue.
- [ ] S1: the stem stays in the left 40%; S2: thin, centred and gently asymmetric; S3: a crescent on the left, a bare
  line on the right, the circle in the middle empty; S4: top-left corner only.
- [ ] The white lily petals read: clear outline, grey shadow side.
- [ ] All look like the theme's existing paintings: same paper, same graphite line, same grey-green.

**For a reviewer:** no regional or religious elements. Please check that the lilies read as a wedding flower rather
than a funeral or church flower (the same question as in `PROMPT-LINEART-ASSETS.md`).
