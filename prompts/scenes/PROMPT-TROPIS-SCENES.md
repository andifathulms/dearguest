# Scene art prompts: Anggrek Bulan (`tropis`)

**What these are for.** Three images that give the page depth: a second painting with near, middle and far
layers, objects that float beside the headings and move with the scroll, and an evening ending.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a tropical garden seen in depth, the numbers in its calm centre |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's leaves and orchids again at night, with rattan lanterns, behind the closing |

There is no C2 (the bride's and groom's attire): this theme isn't tied to one culture's wedding dress, and the
painted figures (in progress on `feat/portrait-figures`) will cover couples who show no photos.

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/tropis/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste C1, C3 and C4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Anggrek Bulan".

**Cut-outs (C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out. **C1 is a full painting on the white paper; C4 on a night green.** Neither has any cobalt. C4 is darker than the page, so the closing's text turns to light ink over it.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Anggrek Bulan". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Lush botanical gouache and watercolour on warm white paper, like a high-end printed invitation for a tropical garden or beach wedding. Rich layered greens, crisp leaf edges, soft natural light, luminous white orchids. Generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: give objects clear volume — light from the upper left, a soft shadow side, highlights on glass, satin and glossy leaves — so they look raised off the page.

PALETTE
- Paper: warm white, base colour #FBF8F1, with a faint paper grain.
- Leaves (the main element): deep green (#1F4D3A), fresh green (#4E8A5B), soft sage highlights (#A7C4A0).
- Orchids: white anggrek bulan (#FBFAF6) with pale yellow throats and a few blush-pink ones (#EBC2C4).
- Accents: coral heliconia (#E0674F), and a touch of soft gold (#C9A55C) on a few leaf veins.
- No blue anywhere.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no animals, no birds, no buildings, no frangipani, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm white paper #FBF8F1. No blue anywhere.
A tropical garden seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): soft silhouettes of palms and broad leaves in a pale green morning mist, very light and low in contrast, as if far away.
MIDDLE: large monstera, palm and banana leaves framing the picture: across the TOP 22% of the height, and down the LEFT and RIGHT edges, each no more than 15% of the width, with a cascade of white anggrek bulan hanging from the top.
NEAR (the front): very large glossy monstera leaves, coral heliconia and blush orchids at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — along the BOTTOM 20% of the height.
CENTRE, from 26% to 74% of the height and across the middle 70% of the width: completely calm — only the white paper #FBF8F1, with the far mist showing faintly at its lowest contrast. No leaves or flowers there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain white paper #FBF8F1, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one clear volume — lit from the upper left, with a soft shadow side and highlights on glass, satin and glossy leaves — so it looks raised. Every object must read clearly against a white page: give it deep and fresh greens, coral and blush, never white on its own.
TOP-LEFT: a glass hurricane lantern with a lit pillar candle inside, a white anggrek bulan spray and a monstera leaf at its foot.
TOP-RIGHT: a small stack of blank white envelopes tied with a strip of green palm leaf in a knot, with a blush orchid tucked under it. No writing, no stamps.
BOTTOM-LEFT: a small gift box wrapped in white paper, tied with a deep-green satin ribbon and bow, with a white orchid and a small palm frond on top.
BOTTOM-RIGHT: a small woven rattan basket holding white and blush orchids and a coral heliconia.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no white paper ground in this one image.
Paint the SAME composition as the attached cover painting — the monstera and palm leaves with the white orchids at the top, and the leaves, heliconia and blush orchids at the bottom-right — at night. The background is a deep night green, base colour #0F241B, with the same faint paper grain. Two round woven rattan lanterns hang among the top leaves with a warm glow, and a glass hurricane candle stands lit among the bottom leaves; their light makes the white orchids glow and catches the edges of the glossy leaves, while the corners fall into deep shadow.
The art stays in the TOP 30% and the BOTTOM 26% of the height, with any leaves no wider than 14% of the width at each side.
CENTRE, from 32% to 70% of the height and across the middle 70% of the width: completely calm, plain deep night green #0F241B — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere: the envelopes are blank. No people, no animals, no birds, no frangipani.
- [ ] C1: no blue; the centre is plain white paper with only the faint far mist; the near leaves at the bottom corners are clearly bigger; the top and bottom edges fade into plain white.
- [ ] C4: no blue and no white ground; the centre is plain night green; the lanterns and candle are lit.
- [ ] C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third; four objects, well apart.
- [ ] All look like the theme's existing paintings: same paper or lacquer, same colours, same brushwork.

**For a reviewer.** Anggrek Bulan is used for Islamic, Christian, Catholic and general invitations alike, so please check:
- Do the candles and lanterns read as neutral and festive to all four groups?
- Do the envelopes, the gift box and the rattan basket of orchids suit the story, gift and RSVP sections?
