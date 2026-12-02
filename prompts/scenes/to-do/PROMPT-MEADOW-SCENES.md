# Scene art prompts: Padang Kosmos (`meadow`)

**What these are for.** Three images that give the page depth: a second painting with near, middle and far layers,
objects that float beside the headings and move with the scroll, and an evening ending. They are painted in the same
style as the theme's cover art (`PROMPT-MEADOW-ASSETS.md`).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a path winding into the cosmos meadow toward far hills, the numbers in the calm sky above it |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's meadow again at twilight with fireflies, behind the closing |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and the
painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. If you are still in the chat where you painted the cover set and the style is steady, paste C1, C3 and C4 there and
   skip Prompt 0. Otherwise open **one** new Gemini chat, attach the reference painting
   **`design/packs/meadow/masters/cover-bg-portrait.jpg`** (or your finished Prompt 1 image, if the pack isn't built
   yet), then paste **Prompt 0** with it.
2. Paste C1, C3 and C4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Padang Kosmos"
   (or "build it", if they come with the cover set).

**Cut-outs (C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs (the palette is
cream, peach, coral-pink, white, butter yellow and green, with no blue). Keep it flat right to every edge: Gemini tends
to add a haze or a floor along the bottom. That breaks the cut-out. **C1 is a full painting on the cream sky; C4 on a
deep warm twilight.** Neither has any cobalt, and neither has a blue sky. C4 is darker than the page, so the closing's
text turns to light ink over it. The fireflies are points of warm light, not flames, and there is no moon (a crescent
can read as a religious sign).

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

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

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm cream paper #FBF5EC. No cobalt blue anywhere, and the sky is warm cream and peach, never blue.
A cosmos meadow seen in depth at golden hour, painted in three clear layers so the picture feels deep:
FAR (the back): pale, hazy rolling hills with a soft line of rounded trees along their crest, between 58% and 66% of the height, very light and low in contrast, as if far away.
MIDDLE: the meadow, from 66% to 82% of the height, with a narrow, softly worn grass path winding from the bottom centre back toward the hills and getting thinner as it goes, coral-pink, peach and white cosmos on both sides of it, crisp and in focus.
NEAR (the front): large cosmos flowers, buds, feathery leaves and two white seed heads at the two bottom corners and rising up the LEFT and RIGHT edges to about 50% of the height, each side no wider than 14% of the width, bigger and richer than everything else, slightly soft at their outer edges and cut by the frame — as if close to the viewer. One small peach butterfly near the right edge, at about 46% of the height.
TOP 14% of the height: a few wispy peach and cream clouds only.
CENTRE, from 18% to 58% of the height and across the middle 72% of the width: completely calm, empty warm cream sky #FBF5EC with at most a faint peach glow toward its bottom. No clouds, seed tufts, petals or butterflies there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain cream paper #FBF5EC, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`: top-left → events, top-right → story, bottom-left → gift,
bottom-right → RSVP) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty cobalt blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one gentle volume — lit from the upper left, with a soft shadow side and small highlights on the gold, glass and satin — so it looks lifted. Every object must read clearly against a cream page: give it enough coral, peach, green and warm gold, never white on its own. No blue anywhere in the objects.
TOP-LEFT: a small hand-tied bouquet of coral-pink, peach and white cosmos with a few grasses and a seed head, its stems wrapped in cream paper and tied with a butter-yellow satin ribbon in a bow.
TOP-RIGHT: two plain gold wedding rings resting together in the centre of one open white cosmos flower, on a short stem with two feathery leaves. The rings are smooth: no engraving, no stones.
BOTTOM-LEFT: a small round gift box wrapped in soft peach paper, tied with a butter-yellow satin ribbon and bow, with a coral-pink cosmos tucked under the ribbon.
BOTTOM-RIGHT: a blank cream envelope, its flap closed with a plain coral wax seal that has NO letters or symbols on it, with a small white cosmos and a grass blade tucked under the flap. No writing, no stamps.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain cobalt blue exactly like the two top ones, with no ground, no grass, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt blue #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt, no cream background

```
Image C4 of the set, same style and brushwork, but at TWILIGHT. Portrait 9:16. No cobalt blue anywhere, and no cream background in this one image.
Paint the SAME meadow as the attached cover painting, with the same composition — the cosmos field across the bottom, the tall stems at the sides, the pale hills far away — just after sunset. The sky is a deep warm twilight, base colour #2B2128, warming to a dusky rose glow (#6E4048) just above the hills, in soft gouache washes with the same faint paper grain; never blue. Fireflies drift through the meadow as small soft points of warm pale-gold light (#F3D98A) with a gentle glow, most of them low among the flowers and a few rising up the sides. Their light touches the nearest petals, so the white and peach cosmos glow softly, while the corners fall into deeper shadow. No moon, no stars, no lanterns, no flames.
The art stays in the BOTTOM 30% of the height, with the tall stems no wider than 14% of the width at each side and no higher than 42% of the height. The top 18% is only the plain twilight sky, darkest at the very top.
CENTRE, from 18% to 68% of the height and across the middle 70% of the width: completely calm, plain deep twilight #2B2128 — nothing there at all, no fireflies. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, initials or watermark anywhere: the envelope and the rings are blank, the wax seal is plain. No people, no birds.
- [ ] C1: no cobalt and no blue sky; the centre is plain cream sky; the near flowers at the sides are clearly bigger than the path and the hills; the top and bottom edges fade into plain cream.
- [ ] C3: one flat, even **cobalt blue** right to every edge, with no floor, grass, haze or shadow, including the lower third; four objects, well apart; no blue in the objects.
- [ ] C4: no cobalt, no cream ground and no blue sky; no moon, stars or flames; the centre is plain deep twilight with no fireflies in it.
- [ ] All look like the theme's cover: same cream paper, same coral, peach and white cosmos, same brushwork.

**For a reviewer.** Padang Kosmos is used for Islamic, Christian, Catholic, Hindu, Buddhist and general invitations
alike, so please check:
- Does the twilight meadow with fireflies feel warm and romantic rather than sombre as the page's ending?
- Do the bouquet, the rings in a flower, the gift box and the sealed envelope suit the events, story, gift and RSVP
  sections? Would rings in a flower suit the events section better than the bouquet (swap the top row if so)?
- The wax seal is plain: does a sealed envelope read as an invitation to all groups?
