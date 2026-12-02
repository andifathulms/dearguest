# Scene art prompts: Ukir Tongkonan (`toraja`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: the terraced valley seen in depth past a tongkonan roof and the alang, the numbers in the calm morning mist |
| C2a bride's attire | `attire-bride` | the bride's beaded *kandaure* and beaded headband as heirlooms on a carved stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's *passapu'* headcloth and a folded cloth, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's tongkonan again at night, lit by small oil lamps, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/toraja/masters/cover-bg-portrait.jpg`**
   (your finished Prompt 1 image), then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Ukir Tongkonan".

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the ochre paper; C4 on a deep night soot-brown.** Neither has any cobalt. C4 is darker than
the page, so the closing's text turns to light ink over it (as on Gebyok Sogan).

**The calm areas come back smaller than asked**, so the percentages below ask a little wider than the page needs.

**Props map:** top-left → events, top-right → story, bottom-left → gift, bottom-right → RSVP.
Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Ukir Tongkonan". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache illustration with fine ink line on warm yellow-ochre paper, like a printed invitation for a joyful Toraja wedding in the highlands of South Sulawesi. Crisp carved woodwork in flat bold pattern, soft painterly shading on the roof, the bamboo and the landscape, morning light from the upper left. Calm, airy and orderly, with generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on carved wood, beads, woven bamboo and cloth — so it looks raised off the page.

PALETTE
- Paper: sun-warmed yellow-ochre paper, base colour #E2C688, with faint fibres.
- Pa'ssura' carving, the Toraja four colours: Toraja red (#9C2A1E), soot black (#1B1512), yellow ochre (#C9952F) and lime white (#F3EEE2), with thin black outlines.
- Timber: dark carved wood (#3B2B22). Roof: weathered bamboo-shingle roof in dark brown (#4A3B2E) with touches of moss green (#5F6B3E).
- Highland greens: fresh rice-terrace green (#7FA04A), bamboo green (#6E8B3D), ripe rice gold (#D9B45A).
- Distance: misty hills in pale warm grey-green (#B7B796), never blue.
- No blue anywhere.

TORAJA ELEMENTS (use where each prompt says)
- Tongkonan: the Toraja ancestral house raised on posts, with a great saddle-shaped roof that sweeps up at both ends into two tall points like the prow and stern of a boat. Its front gable and walls are covered in pa'ssura' carving. Shown as architecture only, from outside.
- Pa'ssura': flat carved panels in red, black, ochre and white: interlocking spirals, squares and diamonds, the pa'barre allo sun (a disc with straight rays), the pa'tedong (a geometric buffalo-head pattern of curves and squares, never a real buffalo) and the pa'daun bolu (betel leaf).
- Alang: a small rice barn on round posts, with the same boat-shaped roof and carved walls.
- Landscape: terraced rice fields stepping down a valley, clumps of bamboo, misty green hills.

ALWAYS
- No text, no letters, no numbers, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no figures or effigies, no animals, no weapons, no flags or pennants, no religious symbols.
- Nothing funerary: no graves, no cliff tombs, no coffins, no buffalo horns, no carved buffalo head or rooster on the house.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the warm ochre paper #E2C688. No blue anywhere, including the sky and the hills.
A Toraja highland valley in the morning, seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): soft misty hills in pale warm grey-green, with rice terraces stepping down their slopes, very pale and low in contrast, as if far away, sitting low in the picture behind the middle layer.
MIDDLE: across the TOP 20% of the height, the dark eave of a tongkonan roof sweeping in from the upper-left corner and rising to its tall point, with a band of carved pa'ssura' in red, black, ochre and white along its edge; on the RIGHT edge, no more than 16% of the width, a carved alang rice barn on its round posts, cut by the side. No horns anywhere.
NEAR (the front): along the BOTTOM 22% of the height, the nearest rice terrace with ripe golden rice and tall bamboo at the two bottom corners, bigger and richer than everything else, slightly soft at their outer edges, cut by the frame, as if close to the viewer.
CENTRE, from 24% to 74% of the height and across the middle 74% of the width: completely calm — only the ochre paper #E2C688 with a soft morning mist, and the far hills showing faintly at their lowest contrast along its lower edge. No roofs, posts, bamboo or birds there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain ochre paper #E2C688, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE still-life arrangement, centred: the beaded ornaments of a Toraja bride, shown on their own as heirlooms. A kandaure — a broad ornament of many strands of small beads in red, black, ochre-yellow and white, worked into geometric bands and ending in a long beaded fringe — is laid in a soft fold over a low carved wooden stand with a pa'ssura' border, its fringe hanging over the front. In front of it rests a beaded headband in the same four colours. A spray of ripe rice ears lies beside them. There is NO head, NO face, NO hair, NO mannequin, NO body and NO person: only the beadwork, the rice and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges, every bead strand solid, with no background colour between the strands.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: a passapu', the Toraja groom's headcloth, folded and tied into its shape with its patterned edge showing, resting on a neatly folded hand-woven cloth with bold geometric bands in red, black, ochre and white, on the same low carved wooden stand with a pa'ssura' border. Two bamboo leaves lie beside it. There is NO sword, NO knife, NO weapon of any kind, NO head, NO face, NO mannequin and NO person: only the headcloth, the folded cloth, the leaves and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`: top-left → events, top-right → story, bottom-left → gift,
bottom-right → RSVP) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty cobalt blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and highlights on the carved wood, the bamboo, the weave and the cloth — so it looks raised. Every object must read clearly against an ochre page: use red, black, dark timber, white and green, never ochre or pale gold alone.
TOP-LEFT: a small lidded box of dark timber, its sides and lid carved with pa'ssura' spirals and squares in red, black, ochre and white, with a pa'barre allo sun on the lid.
TOP-RIGHT: a lidded bamboo container, a single thick section of green-and-gold bamboo with a fitted bamboo lid, carved with a narrow pa'ssura' band around its middle, with a sprig of bamboo leaves beside it.
BOTTOM-LEFT: a neatly folded hand-woven ikat cloth from Sa'dan, with bold geometric bands in red, black, ochre and white, tied with a thin red cord, its fringe showing at one end.
BOTTOM-RIGHT: a round woven bamboo basket with a dark rim, holding ripe golden rice ears and a few red coffee cherries.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain cobalt blue exactly like the two top ones, with no ground, no floor, no table, no mat, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt blue #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt, no ochre background

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no ochre background in this one image.
Paint the SAME composition as the attached cover painting — the tongkonan's great boat-shaped roof sweeping up to its two points at the top with the carved pa'ssura' beam beneath it, the bamboo at both sides, and the terraced rice fields along the bottom — at night, with a small alang rice barn now standing at the bottom-right among the terraces. The background is a deep night soot-brown, base colour #1A1310, with the same faint paper fibres. Small oil lamps glow warm on the alang's platform and on the edge of the nearest terrace; their light falls on the carved red, ochre and white of the alang and the ripe rice, and catches the pa'ssura' beam at the top more faintly, while the roof points and the corners fall into deep shadow. No moon, no torches, no fire, no figures.
The art stays in the TOP 26% and the BOTTOM 22% of the height, with the bamboo no wider than 12% of the width at each side.
CENTRE, from 30% to 76% of the height and across the middle 72% of the width: completely calm, plain deep night soot-brown #1A1310 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, figures or effigies; no head, hair or body under the
      kandaure, the headband or the passapu'; no sword or other weapon.
- [ ] Nothing funerary: no graves, coffins or buffalo; no buffalo horns, *kabongo'* or *katik* on any building.
- [ ] C1: no blue, also in the hills; the centre is plain ochre with only faint mist and the far hills; the top and
      bottom edges fade into plain ochre.
- [ ] C4: no blue and no ochre ground; the centre is plain night soot-brown; the lamps are lit; no torches or fire.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower
      third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.
- [ ] All look like the theme's existing paintings: same ochre paper, same four carving colours, same brushwork.

**For a reviewer from the Toraja community.** These were chosen by someone outside the culture, so please check each
one before it ships:
- **The bride's pieces.** Are the *kandaure* and a beaded headband the right pair for a Toraja bride at a wedding? The
  *kandaure* is also worn at other ceremonies: does it read as joyful here? What is the headband called, and is it
  respectful to show both as objects on a carved stand?
- **The groom's pieces.** Is the *passapu'* right for a groom? Which cloth should lie under it? The groom's sword
  (*la'bo'*) was left out on purpose; is the arrangement complete without it?
- **The cloth.** Some Toraja cloths (*maa'*, *sarita*) carry ritual roles, some in funerals. Is a Sa'dan ikat with
  geometric bands safe for the gift section, and which pattern would you choose?
- **The props.** Do the carved box, the bamboo container, the folded ikat and the basket of rice and coffee suit the
  events, story, gift and RSVP sections? A bamboo tube can also hold palm wine (*tuak*): does the container read
  that way, and would another bamboo object be better?
- **The night closing.** Does a tongkonan and alang at night, lit by small lamps, feel right for the end of a wedding
  invitation, with nothing that reads as a vigil?
