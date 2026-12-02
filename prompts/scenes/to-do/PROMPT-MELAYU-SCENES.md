# Scene art prompts: Tepak Kuning (`melayu`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and an
evening ending. They carry the depth the other scene packs have: near, middle and far layers, and raised, lit
objects.

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: from the veranda of a rumah Melayu to a river kampung, in depth, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's gold headpiece and melur strands on a stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's tanjak of folded songket and his sampin, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's pelaminan again at night, lit by brass lamps, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/melayu/masters/cover-bg-portrait.jpg`**
   (the finished Prompt 1 image), then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder. If the cover set is already built,
   tell me "scene art for Tepak Kuning"; if it arrives together with the cover set, "build it" covers both.

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat
right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the butter-ivory paper; C4 is on a deep green night.** Neither has any cobalt. C4 is darker
than the page, so the closing's text turns to light ink over it (as on Gebyok Sogan) and the pack needs
`--pk-closing-bg`.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital Malay wedding invitation theme called "Tepak Kuning". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache with raised gold-thread detail on soft butter-ivory paper, like a refined printed invitation for a Malay wedding in Riau or Deli. Gracious and royal but airy: satin that falls in soft folds, velvet with gold embroidery that stands off the cloth, polished brass, fresh flowers. Generous calm empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, bright highlights on satin, gold thread and brass — so it looks raised off the page.

PALETTE
- Paper: soft butter-ivory, base colour #F7EDCC, with faint paper fibres.
- Royal yellow (kuning diraja) satin: #E2AE1F, with deep golden shadows #B5850F and pale sheen highlights.
- Gold thread and brass: #C2932F, with bright highlights #EED48A.
- Deep green velvet: #1F4A34.
- Maroon, as a small accent only (a rose, a cord, a narrow border): #7A1E2A.
- Flowers: white melur (jasmine), kenanga (ylang-ylang) in yellow-green #C9C46A, leaves and pandan in green #3E6B3A.
- No blue and no purple anywhere.

MALAY ELEMENTS (use where each prompt says)
- Pelaminan: the raised wedding dais. Its tabir is a backdrop curtain of royal-yellow satin hung in soft swags and tied back with gold cords and tassels; above it a langit-langit valance with a scalloped hem and small gold tassels.
- Kain tekat: deep green velvet embroidered in raised gold thread with flowers and flowing tendrils — awan larat (cloud-and-tendril scrolls) and bunga cengkih (a small four-petalled clove-flower motif).
- Rumah Melayu: the Malay wooden house on stilts. At each end of its roof ridge, a selembayung — two slender carved boards crossing in an X, their tips curling into leaf tendrils. Under the eaves a lebah bergantung valance of small carved hanging drops; railings of kisi-kisi with pierced flower motifs. Architecture only.
- Songket tabur: royal-yellow or deep-green cloth with small scattered gold flowers — folded or laid as a runner, never worn.
- Tepak sirih: a rectangular brass betel box with small round lidded cups (cembul) set inside it, standing on a square of yellow tekat cloth. No cutter or blade.
- Bunga telur: a bouquet of slender stems, each ending in a small paper flower in red, gold or green around a little decorated egg holder, standing upright in a pahar — a footed brass dish.
- Flowers: melur strung in strands or loose, drooping kenanga, a few deep-maroon roses, shredded pandan leaves.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no calligraphy or script of any kind, no frames or borders around the image.
- No people, no animals, no weapons (no keris, no blades), no religious symbols, no mosques or domes, no flags or pennants.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the butter-ivory paper #F7EDCC, painted lightly like a watercolour study. No blue anywhere: the water is painted in pale warm green-gold.
A view from the veranda of a rumah Melayu out over a calm river, seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): across the water, a low far bank with a row of small rumah Melayu on stilts, their crossed selembayung on the roof ridges, among coconut and nipah palms, very pale and low in contrast, as if far away in morning haze.
MIDDLE: the veranda's carved wooden posts at the LEFT and RIGHT edges, each no more than 12% of the width, rising to the top of the image, with a lebah bergantung valance and a swag of royal-yellow satin tied with a gold cord across the TOP 16% of the height.
NEAR (the front): along the BOTTOM 16% of the height, a kisi-kisi railing with pierced flower motifs, and at the two bottom corners large sprays of drooping kenanga, pandan leaves and melur strands, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer. A small brass tepak sirih stands on the rail at the left.
CENTRE, from 20% to 76% of the height and across the middle 76% of the width: completely calm — only the butter-ivory paper #F7EDCC, with the far bank and the water showing faintly at their lowest contrast. No posts, cloth or flowers there at all, no clouds, no birds, no boats. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain butter-ivory paper #F7EDCC, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge. The left and right edges also fade to plain paper in their outer 5%.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE object, centred: the bridal headpiece of a Malay bride, shown on its own as an heirloom — a small gold tiara band with fine filigree and bunga cengkih motifs, a fan of kembang goyang (gold flower pins on fine springs) rising behind it, and two long strands of melur buds hanging down from one side. It rests on a low round stand covered in deep green velvet with raised gold tekat and a royal-yellow satin skirt with a thin maroon cord. There is NO head, NO face, NO hair, NO hair bun, NO mannequin and NO person: only the headpiece, the flowers and the stand. The whole object fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges on the pins and the petals.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: a tanjak, the Malay groom's headcloth of royal-yellow songket tabur with small scattered gold flowers, folded and tied so that its crisp peak stands up at one side, resting on the same low round stand in deep green velvet with gold tekat. In front of it lies a neatly folded sampin of deep-green songket with gold flowers, with a single melur strand across it. There is NO keris or other weapon, NO head, NO face, NO mannequin and NO person: only the headcloth, the folded cloth, the flowers and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`: top-left → events, top-right → story, bottom-left → gift,
bottom-right → RSVP) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty cobalt blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the brass, satin and gold thread — so it looks raised. Every object must read clearly against a pale butter-yellow page: use deep green, maroon, polished brass with dark shadow sides, and white, never pale yellow on its own.
TOP-LEFT: a round lidded brass box (puan) with an engraved lid and a small knob, standing on a square of deep green velvet with gold tekat, two melur flowers on its lid.
TOP-RIGHT: a tepak sirih — a rectangular brass betel box, open, with its small round lidded cembul cups inside and green sirih leaves laid along one side, on a square of yellow tekat cloth. No cutter or blade.
BOTTOM-LEFT: a hantaran tray — a footed brass tray holding a neatly folded songket tabur in deep green and gold, tied with a maroon ribbon, with a spray of kenanga on top.
BOTTOM-RIGHT: bunga telur — a bouquet of slender stems with small red, gold and green paper flowers around little decorated egg holders, standing upright in a footed brass pahar.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain cobalt blue exactly like the two top ones, with no ground, no floor, no table, no cloth, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt blue #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt, no ivory background

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no butter-ivory background in this one image.
Paint the SAME composition as the attached cover painting — the langit-langit valance with its gold tassels at the top, the royal-yellow tabir tied back at both sides, and the pelaminan step with the tepak sirih and the bunga telur at the bottom — at night. The background is a deep green night, base colour #12261C, with the same faint paper fibres. Small brass oil lamps stand lit on the step, and a brass hanging lamp glows under the valance; their warm light makes the satin glow golden, catches the raised gold tekat and the brass, and makes the white melur shine softly, while the corners fall into deep shadow.
The art stays in the TOP 24% and the BOTTOM 20% of the height, with the curtains no wider than 13% of the width at each side.
CENTRE, from 28% to 78% of the height and across the middle 72% of the width: completely calm, plain deep green night #12261C — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, calligraphy or watermark anywhere; no people, no head, hair or hair bun under the
      headpiece or the tanjak; no keris and no betel cutter; no mosque or dome.
- [ ] C1: no blue (the water is pale green-gold); the centre is plain paper with only the faint far bank; the edges fade
      into plain paper.
- [ ] C4: no blue and no ivory ground; the centre is plain deep green night; the lamps are lit.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third
      of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart, each with dark shadow sides so it
      reads on the pale page.
- [ ] All look like the theme's cover: same paper, same royal yellow, same green velvet and gold tekat.

**For a reviewer from the Malay community (Riau, Jambi, Deli or West Kalimantan).** These were chosen by someone
outside the culture, so please check each one before it ships:
- **The bride's headpiece.** Is a small gold tiara with kembang goyang and strands of melur a fair stand-in across the
  regions? The *sanggul lipat pandan* is left out because it is a hair bun and would need hair. Should a *sunting*
  (Deli) or a *mahkota* (Riau) replace the tiara?
- **The tanjak.** Is a royal-yellow songket tanjak with a sampin the right pair for the groom? Which fold (*solek*)
  is neutral enough for every couple? The keris that normally completes the dress is left out on purpose.
- **Showing them on stands.** Is it respectful to show the headpiece and the tanjak as objects, without a person?
- **The props.** Does each object belong at a Malay wedding, and may it float beside invitation text?
  - the puan for the events;
  - the tepak sirih for the story, since *merisik* and *meminang* open with it;
  - the hantaran tray for the gift;
  - the bunga telur for the RSVP, as the token guests take home.
- **Pulut kuning.** The *pahar* of yellow glutinous rice is left out as ceremonial food. Should it be there?
- **The closing.** Does a night version of the pelaminan, in deep green, feel right for the closing?
