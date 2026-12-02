# Scene art prompts: Jepun Prada (`bali`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: through the candi bentar to rice terraces, in depth, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's gold headdress on a stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's udeng prada and folded kamen, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's gateway again at night, lit by small oil lamps, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/bali/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Jepun Prada".

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the cream paper; C4 on a night brown.** Neither has any cobalt. C4 is darker than the
page, so the closing's text turns to light ink over it (as on Gebyok Sogan).

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Jepun Prada". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache with gold-leaf detail on warm cream paper, like a refined printed invitation from a Bali wedding house. Crisp carved ornament, soft tropical light, painterly shading on stone, cloth and leaves. Generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on gold leaf, brass and stone — so it looks raised off the page.

PALETTE
- Background: warm cream paper, base colour #F7F0E3, with faint fibres.
- Brick: soft red-orange brick (#A9573D) with fine mortar lines.
- Paras stone: warm grey volcanic stone (#9C978C) for the carved panels.
- Prada: deep red or deep green cloth (#7A1F24, #2E5A3C) painted with gold-leaf floral patterns (#C9A045, highlights #E8CF86).
- Jepun (frangipani): white petals with soft yellow centres (#F2C14E); a few pale pink ones.
- Janur: pale yellow-green young coconut leaf (#D8CF8A), woven or plaited.
- Leaves: deep tropical green (#2F5D3A).
- No blue anywhere except a soft morning sky where I ask for a landscape.

BALINESE ELEMENTS (use where each prompt says)
- Candi bentar: the split gateway — two tall, stepped halves of brick and carved paras stone, mirror images, with a gap in the middle. Shown as architecture only, from the front.
- Patra carving: flowing floral and leaf carving in the stone (patra punggel / patra sari style). Do NOT carve faces, demon or guardian heads (no Karang Boma), animals or figures — floral ornament only.
- Prada cloth: draped in swags or wrapped around the gate posts, with gold-leaf florals.
- Jepun and janur as garlands, sprays and woven pieces.
- Landscape: green rice terraces with coconut palms in soft morning light.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks.
- No people, no animals, no weapons, no religious symbols: no offerings (canang sari), no penjor poles, no ceremonial umbrellas (tedung), no shrines, no statues.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm cream paper #F7F0E3. No blue except a very pale morning sky.
A view through the candi bentar, seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): beyond the gate, green rice terraces with a few coconut palms in soft morning haze, very pale and low in contrast, as if far away.
MIDDLE: the two halves of a candi bentar in brick and carved paras stone, one at the LEFT edge and one at the RIGHT edge, each no more than 15% of the width, rising to the top of the image, with a deep-red prada swag with gold-leaf florals hung between them across the TOP 18% of the height.
NEAR (the front): large jepun sprays and plaited janur at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — with the first stone step along the BOTTOM 16% of the height and a few jepun flowers on it.
CENTRE, from 24% to 74% of the height and across the middle 68% of the width: completely calm — only the cream paper #F7F0E3, with the far terraces showing faintly at their lowest contrast. No gate, cloth or flowers there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain cream paper #F7F0E3, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE object, centred: the gold headdress of a Balinese bride in payas agung style, shown on its own as an heirloom — a gold crown band with a tall fan of gold flowers and fine gold pins, small gold jepun and cempaka flowers along its band and a few real white jepun tucked in — resting on a low carved wooden stand wrapped in deep-red prada cloth with gold-leaf florals. There is NO head, NO face, NO hair, NO mannequin and NO person: only the headdress and its stand. The whole object fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: an udeng prada, the Balinese groom's folded headcloth in deep-red cloth painted with gold-leaf florals, with its knot standing up at the front, resting on a low carved wooden stand wrapped in deep-green prada. In front of it lies a neatly folded kamen of the same gold-leaf prada with a white jepun on top. There is NO keris or other weapon, NO head, NO face, NO mannequin and NO person: only the headcloth, the folded cloth, the flower and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the brass, gold leaf and stone — so it looks raised. Every object must read clearly against a cream page: use brick red, deep green, gold, warm stone and white, never pale cream alone.
TOP-LEFT: a small brass oil lamp with a lit flame, standing on a little carved paras stone base, with two white jepun beside it.
TOP-RIGHT: a neatly folded bundle of deep-red prada cloth with gold-leaf florals, tied with a plaited janur ribbon, a pink jepun tucked under it.
BOTTOM-LEFT: a sokasi — a round lidded basket of woven bamboo, painted deep red with gold-leaf florals — with three white jepun on its lid.
BOTTOM-RIGHT: a shallow carved paras stone bowl holding water with white and pink jepun floating in it.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no cream background in this one image.
Paint the SAME composition as the attached cover painting — the two halves of the candi bentar at the sides with the deep-red prada swag and the jepun garland between them at the top, and the stone steps with jepun and plaited janur at the bottom — at night. The background is a deep warm night brown, base colour #1E1510, with the same faint paper fibres. Small brass oil lamps stand lit on the steps and in the niches of the gate; their warm light falls on the carved stone, the brick and the gold leaf of the prada, and makes the white jepun glow softly, while the top of the gate is lit more faintly and the corners fall into deep shadow.
The art stays in the TOP 26% and the BOTTOM 22% of the height, with the gate halves no wider than 15% of the width at each side.
CENTRE, from 28% to 76% of the height and across the middle 68% of the width: completely calm, plain deep night brown #1E1510 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no head or hair under the headdress or the udeng; no keris.
- [ ] No faces or guardian heads in the carving; no canang sari, penjor, tedung, shrine or statue anywhere.
- [ ] C1: no blue except the faint sky; the centre is plain cream with only the faint far terraces; the top and bottom edges fade into plain cream.
- [ ] C4: no blue and no cream ground; the centre is plain night brown; the lamps are lit.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.

**For a reviewer from the Balinese community.** These were chosen by someone outside the culture, so please check each one before it ships:
- Is it respectful to show a payas agung headdress and an udeng prada as objects on stands, and are these the right pair for a bride and groom?
- May a sokasi and a bowl of floating jepun appear as decoration without reading as offerings (banten)? Should either be replaced?
- Is a small brass oil lamp neutral, or does it read as part of a ceremony at a pura?
- Does a night version of the candi bentar feel right for the closing?
