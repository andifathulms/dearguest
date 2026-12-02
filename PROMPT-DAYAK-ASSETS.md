# Prompts for the Dayak pack art (Gemini image generation)

**Theme:** "Manik Enggang" (id `dayak`, category *Pesona Nusantara*). A Dayak wedding from Kalimantan on pale rattan-straw paper:
- **painted carving**: bold, flowing, interlocking scrolls in the style of Dayak carved boards (the *aso* and naga scroll style),
  painted chalk white, ochre yellow and earth red on ironwood black, with a single **stylised hornbill** (*enggang*) at the
  centre of the main boards, drawn as ornament, never as a real bird;
- **manik-manik**: beadwork panels and strands in yellow, black, white, red and turquoise;
- **rattan**: the tall woven *anjat* basket and the fine-stripped *lampit* mat;
- the **rumah betang** (longhouse) raised on ironwood stilts, the river and the rainforest: tree ferns, fern fronds and the
  *anggrek hitam*, the black orchid of Kalimantan.

"Dayak" covers many peoples (Ngaju, Kenyah, Kayan, Iban, Ma'anyan, Bahau and more), each with its own forms. This set stays
pan-Dayak and decorative, and the reviewer notes at the end ask which group's forms fit. It is the straw-and-beads look in
*Pesona Nusantara*: Gorga Ulos is red, black and white on ivory; here the ground is a warmer straw, and the colour comes from
the beads and the black carved boards. Left out on purpose: hornbill feathers on any object (the birds are protected), the
mandau and every other blade, shields, skulls, tattooed people, *hudoq* masks, ritual objects and any symbol of Kaharingan or
another religion.

**Section and scene pieces** for this theme are in their own files, written against the same style brief:
`prompts/sections/to-do/PROMPT-DAYAK-SECTIONS.md` (S1–S4) and `prompts/scenes/to-do/PROMPT-DAYAK-SCENES.md` (C1–C4).
A new theme ships with all three files done.

**Motion (suggested):** `exit: "part"` (the cover is a carved eave board above and a lampit runner below: the board lifts
away and the runner sinks, like stepping up onto the longhouse veranda), `signature: ["sway", "shimmer"]` (the bead strands
and fern fronds move in a breeze; light runs across the glass beads of the hero band and the photo frame). If Prompt 8 is
delivered, the far river and longhouse trail the hero's scroll and the near ferns move ahead of it.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something with
   objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it gains real depth.
4. Then do the section pieces (S1–S4) and the scene pieces (C1–C4) from the two files above. Each starts with this same style
   brief and asks you to attach your finished Prompt 1 image, so the new pieces match.
5. If one is off, correct it in the same chat instead of starting a new chat.
6. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat magenta (#D01C8B), not cobalt.** The beads include turquoise, and the river is grey-teal: both
  are blue enough that a blue despill would grey them. Magenta appears nowhere in this palette; the reds are earthy brick
  reds, never pink.
- **The sprite sheet and the props sheet float on plain key colour.** The wording that kept Palembang's and the scene pilot's
  sheets flat stays, asked twice.
- **Depth layers:** the far layer touches the bottom edge with a clear top outline, the near layer is cropped at the side edges.
- **Bead strands and fern tips must be crisp,** with no magenta between the beads or the leaflets (Rustic's pampas lesson).
- **The scene paintings' calm areas come back smaller than asked**, so the scene file asks a little wider than the page needs.
- **No flags or pennants as props** (the marawa lesson).

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital wedding invitation theme called "Manik Enggang", inspired by the arts of the Dayak peoples of Kalimantan. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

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

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted. The composition is mirrored left to right: the top part will lift away and the bottom part will sink when the guest opens the invitation.
TOP (the top 24% of the height): the underside of a longhouse eave seen from the veranda: a dark ironwood beam with a long carved board across the full width, ironwood black with bold interlocking scrolls in chalk white, ochre yellow and earth red, mirrored about the centre, and at its centre one stylised hornbill drawn as ornament, its beak and casque curling upward and its wings opening into the scrolls. Short loops of beads in yellow, black, white, red and turquoise hang below the board; every tip ends by 24% of the height.
LEFT and RIGHT edges, each no more than 12% of the width: a long bead strand hanging from each end of the board, ending in a small honey-rattan ring and a short bead tassel by 38% of the height, cut by the edge of the image.
BOTTOM (the bottom 18% of the height): a lampit rattan mat laid across the full width along the bottom edge, with an anjat basket and two tree-fern fronds at the left corner, and a fern frond with three black orchids at the right corner.
The CENTRE — from 28% to 80% of the height, the middle 76% of the width — must be calm, empty straw paper (#EFE4CC) with only faint fibres. No beads, leaves or splashes in that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted. Mirrored left to right.
Along the LEFT and RIGHT edges, each about 22% of the width: a tall ironwood veranda post of a longhouse carved with interlocking scrolls in white, ochre and red, with bead strands hanging beside it and a tree fern and black orchids in front of it at its foot.
Along the very top edge, a slim carved scroll board runs across the full width, no deeper than 9% of the height.
Along the very bottom edge, no deeper than 10% of the height: a faint, pale view of a wide river and low forested hills, fading into the paper.
The CENTRE 54% of the width, from 12% of the height down to 88%, is calm empty straw paper for text. Nothing in the centre.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted.
TOP BAND (top 24% only): a carved ironwood-black board across the full width with bold white, ochre and red scrolls mirrored about the centre, a smaller stylised hornbill ornament at its centre, and three short swags of yellow, black, white, red and turquoise beads hanging below it. Every tip ends by 24% of the height.
BOTTOM BAND (bottom 20% only): the edge of a lampit rattan mat along the bottom edge across the full width, with fern fronds and a black orchid at each bottom corner, slightly taller at the corners, and a short bead strand lying on the mat. Nothing rises above 80% of the height.
MIDDLE (from 24% to 80%): completely empty straw paper, full width — a framed photo and the couple's names will be placed there.
```

## Prompt 4: oval frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an open OVAL frame: a ring of honey rattan wrapped with a band of beadwork — rows of small yellow, black, white, red and turquoise beads in a curling scroll pattern — crowned at the top by a small carved stylised hornbill ornament in black, white and ochre, with fern fronds, two black orchids and two short bead tassels at the bottom. Fuller at the bottom, lighter at the sides. The oval's outer edge is about 86% of the image width; its opening is about 66% of the width and 70% of the height, centred. Crisp edges; every bead and leaflet solid, with no background colour between them.
The inside of the oval and everything outside the frame must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly. No magenta or pink inside the frame itself.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE corner ornament anchored in the TOP-LEFT corner: a carved ironwood-black scroll board running along the top edge and down the left edge like an L, its curls painted white, ochre and red, with two bead strands and a small bead tassel hanging from it and a fern frond curling diagonally toward the centre. It fills about the top-left 55% of the square and thins out toward the centre. Crisp edges; solid beads.
The background everywhere else must be completely flat, uniform, plain magenta #D01C8B — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a short curved strand of seven glass beads in yellow, black, white and turquoise, 2) a curled fern fiddlehead, 3) a single black orchid flower, 4) a small bead tassel in turquoise and yellow, 5) a single green rainforest leaf, 6) a small twist of honey rattan strip.
Each element about 60% of its grid cell, solid colour with soft shading (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain magenta #D01C8B across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, ground, mist, haze, a shadow or a reflection anywhere.
The bottom third of the square must be exactly the same flat magenta #D01C8B as the top: the two lower rows of elements float on plain magenta with nothing under them. Check the lower third once more before finishing.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of pale natural rattan-straw paper (#EFE4CC) with faint woven fibres, evenly lit from edge to edge, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale view of a wide river bend with a long rumah betang on its stilts on the far bank and low forested hills behind it, washed out and lighter than everything else in the set, filling the BOTTOM 28% of the image. The river runs off the bottom edge: there is NO magenta key below it, and the image's bottom edge cuts through the water. Its top edge is a clear outline of tree crowns and the longhouse roof against the background, not mist fading into it.
Everything above, from the top edge down to 72% of the height, must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: three or four large fern fronds very close to the viewer and slightly soft, entering from the LEFT and RIGHT edges and cropped by them, each reaching no more than 18% of the width into the picture, between 8% and 70% of the height, with one black orchid on one side. The CENTRE 64% of the width, top to bottom, is empty. Nothing else anywhere.
Everything else must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no tattoos, no masks, no shields, no blades or weapons, no skulls.
- [ ] No real birds and no feathers. The hornbill appears only as a carved, painted ornament (Prompts 1, 3, 4).
- [ ] No faces, eyes or fangs in the scrolls, and no figures in the beadwork.
- [ ] Prompts 1, 2, 3: the empty zones really are empty. Prompt 1 is mirrored left to right.
- [ ] Prompts 4, 5, 6 and 8: the background is one flat, even **magenta** right to every edge, with no floor, haze or blurred
      patch, including the lower third of the sprite sheet. Beads and fern tips are crisp, with no magenta between them.
- [ ] No pink or magenta in the art itself; the reds are brick reds.
- [ ] Prompt 8a: the river touches the bottom edge and the top outline is clear. Prompt 8b: the centre is empty.
- [ ] All look like one set: same straw paper, same black carved boards, same bead colours.

**For a reviewer from the Dayak community.** These were chosen by someone outside the culture, so please check each one before it ships:
- "Dayak" is many peoples. The scrolls, the beadwork and the longhouse are kept general. Do they read as Dayak without
  belonging to one group by mistake? Which group's forms (Kenyah and Kayan painted boards, Ngaju, Iban, Ma'anyan) would
  families expect, and should later themes give some groups their own look?
- The *aso* and naga scroll carries protective meaning. Is it right to use it as decoration on a wedding invitation, and is
  leaving out its faces, eyes and fangs the right call?
- The hornbill (*enggang* / *tingang*) appears only as a stylised ornament, with no real bird and no feathers. Is it
  respectful to show it at the centre of the boards, and is the name "Manik Enggang" acceptable?
- The beadwork patterns are kept to scrolls, hooks and diamonds. Are any of these patterns reserved for particular families,
  ranks or rites (as some figure patterns are)?
- Is it right that the set has no mandau, shields, *hudoq* masks, tattoos or Kaharingan symbols? Many Dayak couples are
  Christian, Muslim or Kaharingan; the theme carries no religious symbol, and the invitation's copy variants handle the wording.
- Does a cover that opens like stepping up onto the longhouse veranda feel right?
