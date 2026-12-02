# Section art prompts: Ukir Tongkonan (`toraja`)

**What these are for.** Four new pieces that give the invitation's sections depth, so the page is no longer flat
paper between the cover and the closing. They are painted in the same style as the theme's cover and hero
(`PROMPT-TORAJA-ASSETS.md`).

| Piece | File | Where it goes |
|---|---|---|
| S1 side spray | `section-edge` | grows in from the side edges of the sections (left, then mirrored on the right, alternating), behind the cards, and moves at its own speed as you scroll; large on desktop, where the sides are empty |
| S2 garland | `section-garland` | the painted divider between sections, in place of the thin drawn line |
| S3 wreath | `monogram-wreath` | around the couple's initials ("A & B") at the closing and between the two profiles |
| S4 card corner | `card-corner` | on the corners of the event cards, the gift cards and the RSVP form (top-left, mirrored at the bottom-right) |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/toraja/masters/cover-bg-portrait.jpg`**
   (your finished Prompt 1 image), then paste **Prompt 0** with it.
2. Paste Prompts S1–S4 one at a time, choosing the aspect ratio each one names.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "section art for Ukir Tongkonan".

**Cut-outs use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it flat right to every edge:
Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out. The S1 spray must not grow out of a
ground or a terrace.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Ukir Tongkonan". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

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

## Prompt S1: side spray

File: **`section-edge`** · Aspect ratio **9:16** (portrait)

```
Image S1 of the set, same style as the attached painting. Portrait 9:16.
Paint ONE tall spray anchored to the LEFT edge of the image: two or three bamboo stalks leaning in from the left edge with long bamboo leaves, two drooping stalks of ripe golden rice crossing them, and a narrow upright strip of carved pa'ssura' timber in red, black, ochre and white behind them, like the edge of a carved wall. It comes in from the left edge and is cut by it. The art stays in the LEFT 45% of the width and between 8% and 92% of the height, fullest around the middle, with fine leaf tips reaching to the right and thinning out. Crisp edges.
Everything else — the right 55% of the width, the top 8% and the bottom 8% — must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no terrace, no haze, no roots.
```

## Prompt S2: garland divider

File: **`section-garland`** · Aspect ratio **16:9** (landscape)

```
Image S2 of the set, same style. Landscape 16:9.
Paint ONE long, slender horizontal garland lying across the CENTRE of the image: a narrow carved pa'ssura' beam of dark timber with a band of interlocking spirals and squares in red, black, ochre and white, a small round pa'barre allo sun at its centre, and a few bamboo leaves and ripe rice ears tucked in at the middle. It runs from about 6% to 94% of the width, fullest in the middle and tapering at both ends into single bamboo leaves, roughly symmetrical, and stays between 40% and 60% of the height. Crisp edges.
The background above, below and around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S3: wreath for the couple's initials

File: **`monogram-wreath`** · Aspect ratio **1:1** (square)

```
Image S3 of the set, same style. Square 1:1.
Paint ONE perfectly round wreath, centred: a carved pa'ssura' ring of dark timber with interlocking spirals and small squares in red, black, ochre and white, a small pa'barre allo sun at the top, and a spray of ripe rice ears and bamboo leaves gathered at the bottom. Its outer edge is about 90% of the image width. The opening in the middle is a clean circle about 56% of the width, completely empty — two initials will be set there in type. Fuller at the bottom, lighter at the top, and nothing reaching into the opening. Crisp edges.
The inside of the wreath and everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

## Prompt S4: card corner

File: **`card-corner`** · Aspect ratio **1:1** (square)

```
Image S4 of the set, same style. Square 1:1.
Paint ONE small, delicate corner ornament anchored in the TOP-LEFT corner: a slim carved pa'ssura' bracket of dark timber with a row of small spirals and squares in red, black, ochre and white, running along the top edge and down the left edge like an L, with one tiny pa'barre allo sun in the corner itself. Each arm reaches about 40% of the side, densest in the corner. Nothing beyond 45% of the width or of the height. It will sit on the corner of a text card, so keep it light.
Everything else must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters or watermark anywhere; no people, no animals.
- [ ] No buffalo horns, carved buffalo head or rooster anywhere in the carving.
- [ ] Every background is one flat, even **cobalt blue** right to every edge, with no floor, terrace, haze or blurred patch.
- [ ] S1: the spray stays in the left half and doesn't grow out of the ground; S2: thin and centred; S3: the circle in the middle is empty; S4: top-left corner only.
- [ ] All look like the theme's existing paintings: same ochre paper, same four carving colours, same brushwork.

**For a reviewer:** The wreath, garland and corners keep to spirals, squares and the *pa'barre allo* sun, with no
buffalo horns, *kabongo'* or *katik*. Is the sun the right motif to crown the couple's initials, or is another
*pa'ssura'* (one that speaks of unity or of a household) better for a marriage?
