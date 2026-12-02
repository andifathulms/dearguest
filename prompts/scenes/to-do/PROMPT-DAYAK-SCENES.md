# Scene art prompts: Manik Enggang (`dayak`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and an evening
ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: the river and a rumah betang seen in depth from under a longhouse veranda, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's beaded headband and bead necklace on a carved stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's beaded vest and rattan headband on the same kind of stand, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's veranda again at night, the longhouse's lamps lit, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/dayak/masters/cover-bg-portrait.jpg`**
   (your finished Prompt 1 image), then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Manik Enggang"
   (or, with the first delivery of the theme, "build it").

**Cut-outs (C2, C3) use flat magenta #D01C8B**, the same key colour as this theme's other cut-outs (the beads include
turquoise, which a blue key would grey). Keep it flat right to every edge: Gemini tends to add a haze or a floor along the
bottom. That breaks the cut-out.
**C1 is a full painting on the straw paper; C4 on a deep rainforest night.** Neither has any magenta. C4 is darker than the
page, so the closing's text turns to light ink over it (as on Gebyok Sogan and Gorga Ulos).

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Manik Enggang", inspired by the arts of the Dayak peoples of Kalimantan. The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache illustration on pale natural rattan-straw paper: crisp, flat-painted carved ornament with confident black outlines, fine bead detail, and soft painterly shading on the leaves, the rattan and the beads. Bold, rhythmic, joyful; generous empty space.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, small bright highlights on each glass bead and on the polished rattan — so it looks raised off the page.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.

PALETTE
- Background: pale natural rattan-straw paper, base colour #EFE4CC, with faint woven fibres.
- Carved boards: ironwood black (#1A1512) boards with scrolls painted in chalk white (#F5F0E4), ochre yellow (#D9A21B) and earth red (#A8321E), with thin black outlines.
- Beads: small round glass beads in yellow (#E2B01E), black, white, earth red and turquoise (#2A9D96), set in tight rows.
- Rattan: honey rattan (#C79A55) and smoked dark rattan (#6B4A2B) in woven patterns.
- Forest: deep fern green (#2F5A3A), fresh fern green (#6E9A4B); the black orchid has pale green petals and a near-black lip.
- Wood: weathered ironwood grey-brown (#4A3A30) for the longhouse and its stilts.
- Water and sky only where a prompt asks for a landscape: muted grey-teal and pale haze.
- No magenta and no pink anywhere. Every red is an earthy brick red, never pink or crimson.

DAYAK ELEMENTS (use where each prompt says)
- Scroll ornament: bold, flowing, interlocking curls and hooked spirals in the style of painted Dayak carving (the aso and naga scroll style), usually mirrored about a centre line. Ornament only: no faces, no eyes, no fangs, no human or animal figures — except the one stylised hornbill where a prompt asks for it.
- Stylised hornbill (enggang): only as a flat carved-and-painted ornament — its curved beak and upswept casque drawn as part of the scrolls, its wings opening into curls. Never a real or living bird, and no real feathers anywhere.
- Beadwork (manik-manik): panels and strands of small glass beads in yellow, black, white, red and turquoise, patterned with curling scrolls, hooks and diamonds. Geometric and scroll patterns only: no human figures or faces in the beadwork.
- Rattan: the anjat (a tall cylindrical woven basket with a fitted lid, in a black-and-natural woven pattern) and the lampit (a mat of fine parallel rattan strips bound with cord).
- Rumah betang: a long communal house raised high on many ironwood stilts, with a long veranda, a notched-log ladder and a long, gently pitched roof with carved scroll boards at the gable ends. Architecture only, seen from outside.
- Rainforest: tree ferns and fern fronds, rattan palm, broad leaves, and the anggrek hitam (black orchid). A wide brown-grey river only where a prompt asks for a landscape.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no tattoos, no masks, no shields, no mandau, knife, spear, blowpipe or any other weapon, no skulls.
- No real animals or birds (the hornbill appears only as painted ornament), no feathers, no ritual objects, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no magenta

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the pale straw paper #EFE4CC. No magenta or pink anywhere; the only blue-green is the pale river far away.
A wide river and a longhouse seen from under the veranda of another longhouse, painted in three clear layers so the picture feels deep:
FAR (the back): a wide river bend with a long rumah betang on its tall ironwood stilts on the far bank, and low forested hills behind it in morning haze, very pale and low in contrast, as if far away.
MIDDLE: the underside of the near longhouse's veranda: a dark ironwood beam with a carved scroll board in black, white, ochre and red across the TOP 20% of the height, and a long bead strand hanging down at the LEFT and RIGHT edges, each no more than 12% of the width, ending in a small bead tassel.
NEAR (the front): large tree-fern fronds and black orchids at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges and cut by the frame — as if close to the viewer — with the edge of a lampit mat and an anjat basket half-visible at one corner along the BOTTOM 20% of the height.
CENTRE, from 24% to 76% of the height and across the middle 72% of the width: completely calm — only the straw paper #EFE4CC, with the far river and longhouse showing faintly at their lowest contrast. No beams, beads or leaves there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain straw paper #EFE4CC, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on magenta

```
Image C2a of the set, same style. Square 1:1.
Paint ONE still-life arrangement, centred: the adornments of a Dayak bride, shown on their own as heirlooms — a beaded headband, its whole band covered in small yellow, black, white, red and turquoise beads in a curling scroll pattern, with short bead tassels hanging at both sides, and beside it a long necklace of several bead strands, loosely coiled. They rest on a neatly folded cloth with a beadwork border, on a low carved ironwood stand with a small scroll border in white and ochre. A sprig of black orchid lies beside them. NO feathers, NO head, NO face, NO hair, NO mannequin and NO person: only the headband, the necklace, the cloth, the orchid and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges; every bead solid.
Everything around it must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain magenta too: no ground, no floor, no haze, no cast shadow under the stand. No magenta or pink inside the objects themselves.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: the attire of a Dayak groom, shown on its own as an heirloom — a sleeveless vest of natural bark-cloth brown, neatly folded so that its front panel shows, covered in beadwork in yellow, black, white, red and turquoise in a curling scroll pattern with a short bead fringe along its hem, and laid on top of it a woven honey-rattan headband ringed with a narrow band of beads. They rest on the same low carved ironwood stand with a small scroll border. A fern frond lies beside them. NO feathers, NO blade, NO shield, NO head, NO face, NO mannequin and NO person: only the vest, the headband, the fern and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges; every bead solid.
Everything around it must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain magenta too: no ground, no floor, no haze, no cast shadow under the stand. No magenta or pink inside the objects themselves.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`: top-left → events, top-right → story, bottom-left → gift,
bottom-right → RSVP) · Aspect ratio **1:1** (square) · cut-outs on magenta

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty magenta between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the wood, the rattan, the brass and the beads — so it looks raised. Every object must read clearly against a pale straw page: use ironwood black, dark rattan, brass, fern green and the bead colours, never pale straw alone.
TOP-LEFT: a sape, the slim long-bodied Dayak lute of carved wood, its body painted with white, ochre and red scrolls on black, lying at a slight diagonal.
TOP-RIGHT: an anjat, the tall cylindrical woven rattan basket with its fitted lid and black-and-natural pattern, with two fern fronds rising from behind it.
BOTTOM-LEFT: a small beaded pouch covered in yellow, black, white, red and turquoise beads in a curling scroll pattern, tied with a thin rattan cord, resting on a small round woven rattan tray.
BOTTOM-RIGHT: a small brass gong with a raised central boss, resting upright against a folded lampit mat, with a black orchid at its foot.
The background everywhere must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain magenta exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them. No magenta or pink inside the objects themselves.
Check the lower third once more before finishing: it must be the same flat magenta #D01C8B as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no magenta, no straw background

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No magenta or pink anywhere, and no straw-coloured background in this one image.
Paint the SAME composition as the attached cover painting, with the same mirrored layout — the carved scroll board with its hornbill ornament and bead loops across the top, the bead strands at both sides, and the lampit mat, the anjat, the ferns and the black orchids along the bottom — at night. The background is a deep rainforest night, base colour #15140F, with the same faint woven fibres. Two small oil lamps stand lit on the lampit with small steady flames; their warm light falls on the rattan, the beads and the orchids, and catches the white and ochre of the carved board above more faintly. Low in the bottom band, between the ferns, a long rumah betang stands far away on its stilts, its veranda doorways glowing with warm lamplight. The corners fall into deep shadow.
The art stays in the TOP 24% and the BOTTOM 24% of the height, with the bead strands no wider than 12% of the width at each side.
CENTRE, from 28% to 74% of the height and across the middle 72% of the width: completely calm, plain deep night #15140F — nothing there at all, no stars, no fireflies. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no head, hair or mannequin under the headband or the vest.
- [ ] No feathers, no real birds, no blades, shields, masks, skulls or ritual objects; no faces or figures in the scrolls or beads.
- [ ] C1: no magenta; the only blue-green is the pale far river; the centre is plain straw with only the faint far view; the
      top and bottom edges fade into plain straw.
- [ ] C4: no magenta and no straw ground; the centre is plain night; the lamps and the far longhouse are lit.
- [ ] C2 and C3: one flat, even **magenta** right to every edge, with no floor, haze or shadow, including the lower third of
      the props sheet. No pink inside the objects.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.

**For a reviewer from the Dayak community.** These were chosen by someone outside the culture, so please check each one before it ships:
- The bride's beaded headband and bead necklace, and the groom's beaded bark-cloth vest and rattan headband: are these the
  right pair for a Dayak bride and groom, and is it respectful to show them as objects on a stand? Which group's forms should
  they follow (for example a Kenyah or Kayan beaded cap, a Ngaju *sangkarut* vest), or should they stay general?
- Wedding headdresses often carry hornbill or argus feathers. They were left out because the birds are protected. Would
  families find the headdresses incomplete without them, and would painted (clearly not real) feathers be acceptable?
- Do the sape, the anjat, the beaded pouch and the gong suit the events, story, gift and RSVP sections? Is a gong too tied to
  adat payments or rites to float beside RSVP text, and should a beaded pouch stand for the gift?
- Are any of the bead patterns or the bead colours reserved for particular families, ranks or rites?
- Does a night view of the longhouse with its lamps lit feel right for the closing?
