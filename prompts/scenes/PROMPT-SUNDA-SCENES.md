# Scene art prompts: Siger Mega Mendung (`sunda`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: a Parahyangan view in depth framed by mega mendung and bamboo, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the siger on its carved stand. Stands in for the bride's portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's bendo headcloth and folded batik, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's siger and clouds again at night, lit by oil lamps, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/sunda/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Siger Mega Mendung".

**Cut-outs (C2, C3) use flat magenta #D01C8B**, the same key colour as this theme's other cut-outs (the palette has
indigo and blue-grey, so cobalt can't be keyed out). Keep it flat right to every edge: Gemini tends to add a haze or a
floor along the bottom. That breaks the cut-out. **C1 is a full painting on the ivory paper; C4 on a night indigo.**
Neither has any magenta. C4 is darker than the page, so the closing's text turns to light ink over it (as on Gebyok Sogan).

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Siger Mega Mendung". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted illustration, gouache with fine gold-leaf detail on warm paper, refined and airy like a printed invitation from a Bandung or Bogor family. Crisp ornament, soft painterly shading, generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on gold, brass, clay and cloth — so it looks raised off the page.

PALETTE
- Background: warm ivory paper, base colour #F7F1E6, with faint paper fibres.
- Gold: soft burnished gold (#C2A15A) with pale highlights (#E3CC8E).
- Mega mendung: deep indigo (#24345E) shading to soft blue-grey (#6F7FA3) in the classic layered cloud bands, with thin ivory outlines between bands.
- Accents: white melati, green bamboo (#7E9A5E), a few soft pink rose buds.
- No magenta or bright pink anywhere.

SUNDANESE ELEMENTS (use where each prompt says)
- Siger: the golden Sundanese bridal crown — a fan-shaped crest of gold filigree flowers and leaves — always shown resting on a small carved stand or cushion, never on a person.
- Mega mendung: the layered, rounded cloud motif of West Java batik, used as flowing cloud bands and borders.
- Ronce melati: long strings of jasmine buds hanging in loops.
- Awi: slender bamboo stems and leaves.
- Landscape (desktop only): soft green rice-field terraces and misty mountains in the far distance.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks.
- No people, no weapons, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no magenta

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm ivory paper #F7F1E6. No magenta or pink anywhere.
A Parahyangan view seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): soft green rice-field terraces climbing to misty blue-grey mountains, very pale and low in contrast, as if far away, painted lightly like a watercolour study on the paper.
MIDDLE: mega mendung cloud bands in indigo and blue-grey curling in from the top corners across the TOP 22% of the height, with long strings of ronce melati hanging from them; slender bamboo stems rise up the LEFT and RIGHT edges, each no more than 14% of the width.
NEAR (the front): large bamboo leaves and white melati sprays at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer — with a low band of mega mendung along the BOTTOM 20% of the height.
CENTRE, from 26% to 72% of the height and across the middle 70% of the width: completely calm — only the ivory paper #F7F1E6, with the far terraces and mountains showing faintly at their lowest contrast. No clouds, bamboo or flowers there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain ivory paper #F7F1E6, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on magenta

```
Image C2a of the set, same style. Square 1:1.
Paint ONE object, centred: a siger, the golden Sundanese bridal crown, shown on its own as an heirloom — a fan-shaped crest of gold filigree flowers and leaves, with small gold kembang tanjung flowers along its band and a few fine gold pins standing behind it — resting on a low carved wooden stand wrapped in indigo-and-ivory mega mendung batik, with a short string of ronce melati draped at its foot. There is NO head, NO face, NO hair, NO mannequin and NO person: only the crown, the stand and the jasmine. The whole object fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain magenta too: no ground, no floor, no haze, no cast shadow under the stand. No magenta or pink inside the object itself.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: a bendo, the Sundanese groom's folded batik headcloth in indigo and soft gold, with its neat folds at the front, resting on a low carved wooden stand wrapped in indigo-and-ivory mega mendung batik. In front of it lies a neatly folded length of matching batik with a sprig of white melati on top. There is NO weapon, NO head, NO face, NO mannequin and NO person: only the headcloth, the folded batik, the melati and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain magenta too: no ground, no floor, no haze, no cast shadow under the stand. No magenta or pink inside the objects themselves.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on magenta

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty magenta between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the brass, clay and bamboo — so it looks raised. Every object must read clearly against an ivory page: use bamboo green, warm brown, brass gold, indigo and white, never pale cream alone.
TOP-LEFT: an angklung, the bamboo shaken instrument, upright in its bamboo frame, with a small string of melati tied to it.
TOP-RIGHT: a boboko, a round woven bamboo basket, holding white melati and a few soft pink rose buds.
BOTTOM-LEFT: a small brass bokor (a footed bowl) holding yellow rice, a few small coins and flower petals.
BOTTOM-RIGHT: a clay kendi (water jug) with a short string of melati around its neck and a strip of mega mendung batik tied at its neck.
The background everywhere must be completely flat, uniform, plain magenta #D01C8B — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain magenta exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them. No magenta or pink inside the objects themselves.
Check the lower third once more before finishing: it must be the same flat magenta #D01C8B as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no magenta

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No magenta or pink anywhere, and no ivory background in this one image.
Paint the SAME composition as the attached cover painting — the mega mendung clouds across the top with the golden siger among them and the strings of ronce melati, the bamboo at the sides and the cloud bands along the bottom — at night. The background is a deep night indigo, base colour #141C33, with the same faint paper fibres; the cloud bands keep their thin ivory outlines, which now glow softly. Two small brass oil lamps (cempor) stand at the bottom among the bamboo leaves, lit, and their warm light catches the lowest clouds, the bamboo and the melati, while the siger at the top gleams faintly and the corners fall into deep shadow.
The art stays in the TOP 28% and the BOTTOM 24% of the height, with the bamboo no wider than 12% of the width at each side.
CENTRE, from 30% to 72% of the height and across the middle 72% of the width: completely calm, plain deep night indigo #141C33 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, no head or hair under the siger or the bendo; no kujang or other weapon.
- [ ] C1: no magenta; the centre is plain ivory with only the faint far landscape; the top and bottom edges fade into plain ivory.
- [ ] C4: no magenta and no ivory ground; the centre is plain night indigo; the lamps are lit.
- [ ] C2 and C3: one flat, even **magenta** right to every edge, with no floor, haze or shadow, including the lower third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.
- [ ] All look like the theme's existing paintings: same paper, same clouds, same brushwork.

**For a reviewer from the Sundanese community.** These were chosen by someone outside the culture, so please check each one before it ships:
- Is it respectful to show the siger and the groom's bendo as objects on stands, and are these the right pair? Would a groom's makuta (Sunda Siger style) be expected instead of a bendo?
- The bokor with yellow rice and coins is for saweran. May it float beside the gift heading, or does it belong only to the ceremony?
- Do the angklung, the boboko and the kendi suit a wedding invitation? Does the kendi read as nincak endog only?
- Does a night version of the siger and clouds feel right for the closing?
