# Prompts for the Toraja pack art (Gemini image generation)

**Theme:** "Ukir Tongkonan" (id `toraja`, category *Pesona Nusantara*). A Toraja wedding, a rite of joy (*rambu tuka'*),
in the highlands of Tana Toraja, painted on sun-warmed ochre paper:
- the **tongkonan**: its sweeping, boat-shaped roof rising to two tall points, and its walls of **pa'ssura'** carving;
- the **pa'ssura'** palette of four colours: Toraja red, soot black, yellow ochre and lime white, in geometric and
  plant motifs (*pa'barre allo*, the sun with its rays; *pa'tedong*, the geometric buffalo-head pattern;
  *pa'daun bolu*, the betel leaf), always as flat carved pattern;
- the **alang**, the small carved rice barn on its posts;
- **terraced rice fields**, misty hills and **bamboo**.

It is the sunlit highland look in *Pesona Nusantara*:
- *Lamming Zamrud* (Bugis, also South Sulawesi) is gold carving on emerald silk, a palace hall;
- *Gorga Ulos* (Batak) is red and black on pale ivory, with cloth.

This one has a deeper **yellow-ochre ground** (no live pack has one), carved timber rather than gold or cloth, and the
greens of the terraces and bamboo for air.

**Handled with care.** The world knows Toraja best for its funeral rites (*rambu solo'*). A wedding belongs to the
rites of joy, so the set shows **nothing funerary**:
- no *tau-tau* effigies, no cliff or rock graves, no coffins;
- no buffalo, and no buffalo sacrifice;
- no stacks of buffalo horns on the house front (they read as funeral wealth; see the reviewer questions);
- no carved buffalo head (*kabongo'*) or rooster (*katik*) on the gable.

The set also has no religious symbols (*Aluk To Dolo* or Christian), no people and no weapons.

**Motion (suggested):** `exit: "part"` (the tongkonan roof lifts away upwards, the rice terraces sink),
`signature: ["drift", "sway"]` (the highland mist drifts, the bamboo and rice stalks sway). If Prompt 8 is delivered,
the far ridge of hills and terraces trails the hero's scroll and the near bamboo moves ahead of it. `part` is the honest
fit: the cover is a roofline above terraces, with no natural vertical split. A roof that slid apart sideways would look
broken.

**The rest of the set:** the section pieces (S1–S4) are in `prompts/sections/to-do/PROMPT-TORAJA-SECTIONS.md` and the
scene pieces (C1–C4) in `prompts/scenes/to-do/PROMPT-TORAJA-SCENES.md`. A new theme is not finished with only its
cover and hero: paint those too, against your finished Prompt 1 image.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1–6 one at a time, choosing the aspect ratio each one names.
3. **Prompt 7 (texture) and Prompt 8 (depth layers) are optional.** If Gemini refuses the texture or paints something
   with objects in it, skip it; I generate the texture in code. Without Prompt 8 the hero still moves; with it, it
   gains real depth.
4. If one is off, correct it in the same chat instead of starting a new chat.
5. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "build it".
6. Then do the section and scene files, each in a new chat with your finished Prompt 1 image attached.

**Built in from earlier themes:**
- **Exact empty zones** for text, and a separate hero painting that I cut into top and bottom bands.
- **Cut-out pieces use flat cobalt blue (#2340C8).** The palette is red, black, ochre, white, timber and highland
  greens, with no blue. The misty hills are asked for in warm grey-green, never blue-grey, so the key never touches them.
- **The sprite sheet floats on plain key colour.** The wording that kept Palembang's and the scene pilot's sheets flat
  stays, and it is asked for twice.
- **Depth layers:** the far layer touches the bottom edge with a clear top outline; the near layer is cropped at the
  side edges.
- **No flags or pennants:** a lone striped flag reads as a national one (the marawa lesson).
- **Carving edges and bamboo leaf tips must be crisp**, with no blue between them.

---

## Prompt 0: style brief (paste first, once)

```
I'm commissioning a set of matching illustrations for a digital wedding invitation theme called "Ukir Tongkonan". Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache illustration with fine ink line on warm yellow-ochre paper, like a printed invitation for a joyful Toraja wedding in the highlands of South Sulawesi. Crisp carved woodwork in flat bold pattern, soft painterly shading on the roof, the bamboo and the landscape, morning light from the upper left. Calm, airy and orderly, with generous empty space.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.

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

## Prompt 1: cover background, phone (most important)

File: **`cover-bg-portrait`** · Aspect ratio **9:16** (portrait)

```
Image 1 of the set. Portrait 9:16, full-bleed, fully painted.
TOP (the top 24% of the height): the front of a tongkonan seen straight on and from slightly below: its great dark roof sweeps across the full width and rises to two tall points at the top-left and top-right corners, cut by the edges of the image. Under the roof's front edge, a wide carved pa'ssura' gable beam runs the full width in red, black, ochre and white, with a pa'barre allo sun at its centre. The wall below the beam is not shown: everything ends by 24% of the height. No horns, no carved buffalo head, no rooster.
LEFT and RIGHT edges, each no more than 12% of the width: a few tall bamboo stalks with their leaves, rising from the bottom to about 34% of the height, cut by the sides.
BOTTOM (the bottom 16% of the height): terraced rice fields stepping down across the full width in fresh green and ripe gold, with a thin line of pale misty hills behind them, and a small clump of bamboo at the bottom-left corner.
The CENTRE — from 27% to 82% of the height, the middle 76% of the width — must be calm, empty ochre paper (#E2C688) with only faint fibres. No leaves, mist or splashes in that zone. The couple's names, the guest's name and a button go there.
```

## Prompt 2: cover background, desktop

File: **`cover-bg-desktop`** · Aspect ratio **16:9** (landscape)

```
Image 2 of the set, same style. Landscape 16:9, full-bleed, fully painted.
On the LEFT, about 24% of the width: a tongkonan on its posts, seen at a three-quarter angle, its boat-shaped roof sweeping up out of the top-left corner and its carved pa'ssura' walls in red, black, ochre and white. On the RIGHT, about 22% of the width: a smaller carved alang rice barn on its round posts, with a clump of bamboo beside it. No horns on either building.
Along the very bottom edge, no deeper than 12% of the height: terraced rice fields in green and gold, with pale misty grey-green hills behind them fading into the paper.
The CENTRE 54% of the width, from the top to 88% of the height, is calm empty ochre paper for text. Nothing in the centre.
```

## Prompt 3: hero background (cut into two bands)

File: **`hero`** · Aspect ratio **9:16** (portrait)

```
Image 3 of the set, same style. Portrait 9:16, fully painted.
TOP BAND (top 24% only): the underside of a tongkonan's front roof, its dark eave sweeping up to a point at each top corner, and below it a carved pa'ssura' beam across the full width in red, black, ochre and white, with a small pa'barre allo sun at the centre. Every tip ends by 24% of the height.
BOTTOM BAND (bottom 20% only): terraced rice fields stepping across the full width in green and ripe gold, with a clump of bamboo at each bottom corner, slightly taller at the corners. Nothing rises above 80% of the height.
MIDDLE (from 24% to 80%): completely empty ochre paper, full width — a framed photo and the couple's names will be placed there.
```

## Prompt 4: oval frame for photos

File: **`photo-ring`** · Aspect ratio **4:5** (portrait)

```
Image 4 of the set, same style. Portrait 4:5.
Paint an OVAL frame carved like a pa'ssura' panel: a band of dark timber carved with interlocking spirals and small squares in red, black, ochre and white, with thin black outlines. At the top, a round pa'barre allo sun disc with straight rays; at the bottom, a small spray of ripe rice ears and two bamboo leaves. The oval's outer edge is about 86% of the image width; its opening is about 66% of the width and 70% of the height, centred. Crisp, clean edges, with no background colour between the rays or the leaves.
The inside of the oval and everything outside the frame must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no blur — so I can cut it out cleanly.
```

## Prompt 5: corner ornament

File: **`corner-tl`** · Aspect ratio **1:1** (square)

```
Image 5 of the set, same style. Square 1:1.
Paint ONE corner ornament anchored in the TOP-LEFT corner: an L-shaped carved pa'ssura' bracket of dark timber running along the top edge and down the left edge, carved with spirals, squares and a small pa'barre allo sun in red, black, ochre and white, with a spray of bamboo leaves and two ripe rice ears trailing diagonally from it toward the centre. It fills about the top-left 55% of the square and thins out toward the centre. Crisp edges.
The background everywhere else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour all the way to the bottom and right edges, no darker band, no blurred patch, no texture, no shadow.
```

## Prompt 6: falling sprites

File: **`petals-sheet`** · Aspect ratio **1:1** (square)

```
Image 6 of the set, same style. Square 1:1.
Paint 6 separate single elements arranged in a neat 3×2 grid with generous empty space between them (nothing overlapping, nothing touching): 1) a single ripe golden rice ear, 2) a single bamboo leaf, 3) a small square pa'ssura' tile carved with an interlocking spiral in red, black, ochre and white, 4) a sprig of two ripe red coffee cherries with one leaf, 5) a small round pa'barre allo sun rosette in ochre and red, 6) a single red hibiscus petal.
Each element about 60% of its grid cell, solid colour with soft shading (no see-through areas), each tilted at a different angle, clean crisp edges.
Background: completely flat, uniform, plain cobalt blue #2340C8 across the WHOLE square, top to bottom and edge to edge. The elements float in empty space: do NOT paint a floor, a table, ground, terraces, mist, haze, a shadow or a reflection anywhere.
The bottom third of the square is plain flat cobalt #2340C8 too, exactly like the top: check it once more before finishing.
```

## Prompt 7: page texture (optional)

File: **`texture`** · Aspect ratio **1:1** (square)

```
Square image: a seamless background texture of warm yellow-ochre handmade paper (#E2C688) with soft natural fibres, evenly lit from edge to edge, no pattern, no objects, no stains, no vignette, no text.
```

## Prompt 8: depth layers (optional, two images)

Files: **`parallax-back`** and **`parallax-front`** · Aspect ratio **9:16** (portrait), one image each

```
Image 8a of the set, same style. Portrait 9:16. A FAR layer for depth: a soft, pale ridge of highland hills with terraced rice fields stepping down their slopes and the tiny boat-shaped roofs of a few distant tongkonan along the ridge, washed out in warm grey-green and pale ochre, lighter than everything else in the set, filling the BOTTOM 28% of the image. They run off the bottom edge: there is NO blue key below them, and the image's bottom edge cuts through them. Their top edge is a clear outline of hilltops and rooftops against the background, not mist fading into it. No blue in the hills.
Everything above, from the top edge down to 72% of the height, must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

```
Image 8b of the set, same style. Portrait 9:16. A NEAR layer for depth: a few large bamboo stalks with long leaves and two drooping ripe rice stalks, very close to the viewer and slightly soft, one group entering from the LEFT edge near the top and one from the RIGHT edge lower down, cropped by the sides, each reaching no more than 18% of the width into the picture, all between 8% and 62% of the height. The CENTRE of the image is empty. Nothing else anywhere.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers or watermark anywhere; no people, figures or effigies; no animals; no weapons.
- [ ] Nothing funerary: no graves, cliff tombs, coffins or buffalo; **no buffalo horns on the house front**; no carved
      buffalo head (*kabongo'*) or rooster (*katik*) on the gable.
- [ ] The *pa'tedong* motif is a flat geometric pattern, not a painted buffalo.
- [ ] Prompts 1, 2, 3: the empty zones really are empty.
- [ ] No blue anywhere, including the misty hills.
- [ ] Prompts 4, 5, 6 and 8: the background is one flat, even **cobalt blue** right to every edge, with no floor,
      haze or blurred patch, including the lower third of the sprite sheet.
- [ ] Prompt 8a: the hills touch the bottom edge and have a clear top outline. Prompt 8b: the centre is empty.
- [ ] All look like one set: same ochre paper, same four carving colours, same roof.

**For a reviewer from the Toraja community.** These were chosen by someone outside the culture, so please check each
one before it ships:
- **Rambu tuka', not rambu solo'.** Does the set read as a wedding, a rite of joy, at first glance? Is there anything
  in it that a Toraja family would read as belonging to a funeral?
- **Buffalo horns on the tongkonan.** They were left off because they show the wealth of past funerals. Is a
  tongkonan without them still clearly a tongkonan, or would families expect to see them? The same question for the
  carved buffalo head (*kabongo'*) and the rooster (*katik*) on the gable.
- **Which pa'ssura' motifs suit a wedding?** Each carries a meaning. The set uses *pa'barre allo* (sun),
  *pa'tedong* (buffalo-head geometry) and *pa'daun bolu* (betel leaf), plus plain spirals and squares. Are these
  right, are any tied to rambu solo', and which would you add for a marriage?
- Is the **yellow-ochre ground** right, given the meaning each of the four colours carries?
- The house is shown as architecture only, and no tongkonan is named. Is it respectful to show a tongkonan, an
  ancestral house of a family line, on an invitation at all?
- Many Toraja families are Christian, and some keep *Aluk To Dolo*. The theme carries no religious symbol, and the
  invitation's copy variants handle the wording.
