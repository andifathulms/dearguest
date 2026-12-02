# Scene art prompts: Gorga Ulos (`batak`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: Lake Toba seen in depth under the eaves of a rumah bolon, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's sortali and folded ulos on a carved stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's tali-tali headcloth and folded ulos, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's rumah bolon again at night, lit by oil lamps, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/batak/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Gorga Ulos".

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the ivory paper; C4 on a night timber-brown.** Neither has any cobalt. C4 is darker than
the page, so the closing's text turns to light ink over it (as on Gebyok Sogan).

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Gorga Ulos". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache illustration on warm ivory paper, crisp and graphic like a carved-and-painted gorga panel, with soft painterly shading on the cloth and leaves. Bold, confident ornament; generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on wood, woven pandan and the gold-white thread — so it looks raised off the page.

PALETTE
- Background: warm ivory paper, base colour #F4EDE1, with faint fibres.
- Gorga: the Batak three colours — deep red (#A3201B), black (#1A1412) and chalk white (#F7F3EA) — in carved spirals and interlocking curls, with thin black outlines.
- Ulos: Ragi Hotang style — maroon (#6E1A1E), black and white bands with fine gold-white thread (#E6D6A8) and a long knotted fringe.
- Wood: dark weathered timber (#3A2A22) for the house beams.
- Accents: deep green hariara fig leaves (#3F5B3A), pale woven pandan (#CDB98A), a few white jasmine.
- No blue anywhere except the lake and sky where I ask for the landscape.

BATAK ELEMENTS (use where each prompt says)
- Gorga: carved ornament of curling spirals and interlocking vine-like curls (ipon-ipon borders, simeol-eol curls). Do NOT paint faces, singa heads, lizards, breasts, or the eight-pointed Desa Naualu star — ornament only.
- Rumah bolon: the traditional house's tall, saddle-backed roof sweeping up to points at both ends, its gable and front beam covered in gorga. Shown as architecture only, from outside.
- Ulos: folded or draped cloth with its knotted fringe — never worn by a person.
- Tandok: a woven pandan rice basket with a red-black-white band.
- Landscape: Lake Toba with the soft hills of Samosir in morning haze.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks.
- No people, no animals, no weapons, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm ivory paper #F4EDE1. No blue except the pale lake and sky far away.
Lake Toba seen from under the eaves of a rumah bolon, painted in three clear layers so the picture feels deep:
FAR (the back): Lake Toba and the soft hills of Samosir in morning haze, very pale and low in contrast, as if far away.
MIDDLE: the underside of the rumah bolon's front: its dark timber eave and a carved gorga beam in red, black and white across the TOP 22% of the height, and an ulos ragi hotang hanging down at the LEFT and RIGHT edges, each no more than 13% of the width, ending in its knotted fringe.
NEAR (the front): large hariara fig leaves and white jasmine at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — with a folded ulos and a tandok half-visible at one corner along the BOTTOM 20% of the height.
CENTRE, from 26% to 74% of the height and across the middle 70% of the width: completely calm — only the ivory paper #F4EDE1, with the far lake and hills showing faintly at their lowest contrast. No beams, cloth or leaves there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain ivory paper #F4EDE1, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE still-life arrangement, centred: the headpiece of a Batak Toba bride, shown on its own as an heirloom — a sortali, a stiff headband of red cloth bound with gold and white, with its two upswept gold-tipped points — resting on a neatly folded ulos ragi hotang in maroon, black and white with gold-white thread, its knotted fringe hanging over the front, on a low carved wooden stand with a small gorga border. A sprig of white jasmine lies beside it. There is NO head, NO face, NO hair, NO mannequin and NO person: only the headpiece, the cloth, the jasmine and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: a tali-tali, the Batak Toba groom's headcloth, folded and twisted from an ulos in maroon, black and white with its fringe tucked, resting on a neatly folded ulos ragi hotang with its knotted fringe hanging over the front, on a low carved wooden stand with a small gorga border. A hariara leaf lies beside it. There is NO weapon, NO head, NO face, NO mannequin and NO person: only the headcloth, the cloth, the leaf and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and highlights on the wood, the woven pandan and the thread — so it looks raised. Every object must read clearly against an ivory page: use deep red, black, dark timber, pandan and green, never pale ivory alone.
TOP-LEFT: a small set of taganing — a row of slim Batak drums in dark carved wood with red, black and white bands — with two drumsticks across them.
TOP-RIGHT: a tandok, a woven pandan basket with a red-black-white band, holding white jasmine.
BOTTOM-LEFT: a neatly folded ulos ragi hotang in maroon, black and white with gold-white thread, tied with a thin red cord, its knotted fringe hanging at one end.
BOTTOM-RIGHT: a small lidded box of dark timber carved with a red, black and white gorga spiral, with a hariara leaf on its lid.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no ivory background in this one image.
Paint the SAME composition as the attached cover painting — the rumah bolon's saddle-backed roof and carved gorga beam at the top with the ulos hanging at both sides, and the tandok, hariara leaves, jasmine and ulos band at the bottom — at night. The background is a deep night timber-brown, base colour #18110D, with the same faint paper fibres. Two small oil lamps stand lit at the bottom beside the tandok; their warm light falls on the woven pandan, the ulos and the jasmine and catches the red and white of the gorga at the top more faintly, while the corners fall into deep shadow.
The art stays in the TOP 28% and the BOTTOM 22% of the height, with the hanging ulos no wider than 13% of the width at each side.
CENTRE, from 30% to 76% of the height and across the middle 70% of the width: completely calm, plain deep night timber-brown #18110D — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no head or hair under the sortali or the tali-tali; no weapon.
- [ ] No faces, singa heads, lizards or the Desa Naualu star in any gorga.
- [ ] C1: no blue except the pale lake and sky; the centre is plain ivory with only the faint far landscape; the top and bottom edges fade into plain ivory.
- [ ] C4: no blue and no ivory ground; the centre is plain night brown; the lamps are lit.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.

**For a reviewer from the Batak community.** These were chosen by someone outside the culture, so please check each one before it ships:
- Are the sortali and the tali-tali the right pair for a Toba bride and groom, and is it respectful to show them as objects on folded ulos? Would a Karo, Simalungun or Mandailing family expect different pieces?
- Is ulos ragi hotang right here, or is a particular ulos reserved for a moment of the ceremony (ulos hela, ulos pansamot)?
- Do the taganing, the tandok and the carved box suit the events, story, gift and RSVP sections? Does the tandok read as the rice given in the ceremony only?
- Does a night version of the rumah bolon feel right for the closing?
