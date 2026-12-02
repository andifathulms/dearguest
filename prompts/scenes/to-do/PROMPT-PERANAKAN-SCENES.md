# Scene art prompts: Porselen Giok (`peranakan`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: through the open pintu pagar into the house's courtyard, in depth, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's kebaya encim, batik sarong, kerosang and hairpins on a carved stand. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's folded jacket and red silk sash with its flower, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's doorway again at night, lit by hanging lamps, behind the closing |

**How to use**
1. If you are still in the chat where you painted the cover and the section pieces, skip Prompt 0 and paste C1–C4
   there. Otherwise open **one** new Gemini chat, attach the reference painting
   **`design/packs/peranakan/masters/cover-bg-portrait.jpg`** (your finished Prompt 1 image), then paste **Prompt 0**
   with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Porselen
   Giok" (or "build it", if they come with the cover and hero).

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 is a full painting on the celadon ground; C4 on a deep night jade-black.** Neither has any cobalt. C4 is darker
than the page, so the closing's text turns to light ink over it (as on Gebyok Sogan).

**Objects that wait for the reviewer.** Red envelopes (*angpao*) and the tea-ceremony set (*teapai*) are left out of
the props until a reviewer says whether they suit every family; the questions are at the end. The bride's phoenix
crown (*Cio Tao* style) is also left out: Kembang Kelapa already shows one, and the kebaya encim set is the more
distinctly Peranakan look.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Porselen Giok". The attached image is from that set: match its style, palette, ground and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted gouache with fine ink line and touches of gold leaf on a pale celadon porcelain-white ground, refined and gentle like a printed invitation from a Chinese-Indonesian (Peranakan) family house in Semarang or Lasem. Delicate pastel enamel colours like nyonya porcelain, crisp pierced and gilded woodwork, soft painterly shading on porcelain, silk and petals. Generous empty space. Elegant, not cluttered.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon, NOT anime.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on gold leaf, porcelain glaze and silk — so it looks raised off the page.

PALETTE
- Ground: pale celadon porcelain-white, base colour #EEF1E4, with a faint paper grain and a soft glaze sheen.
- Jade: yellow-leaning jade green (#4E8466) with light jade (#A9C9A4). Never turquoise, never teal.
- Famille-rose pinks: coral (#E2837A) and soft peony pink (#F1B7B0), with deeper rose (#C2546A) in the flower hearts.
- Soft nyonya yellow (#EFD27E).
- Lacquer red (#A3242B), used sparingly, as an accent.
- Gold leaf (#C49A45) with bright highlights (#EBD18C).
- Carved wood: dark lacquered teak, almost black (#2A1B15), under the gilding.
- White: warm porcelain white (#FBF7EF) for magnolia and highlights.
- No blue anywhere: no blue-and-white porcelain, no cobalt, no turquoise, no teal, no lilac.

PERANAKAN ELEMENTS (use where each prompt says)
- Kamcheng: a round-bellied lidded porcelain jar with a small knob on its lid, in pastel famille-rose enamel — pink or soft yellow body, jade-green bands — painted with peonies and a phoenix, with a thin gold rim.
- Batik encim: Pekalongan and Lasem style batik, dense florals of peonies, chrysanthemums, small birds and butterflies in pink, coral, yellow and jade on a pale ground, with a scalloped border.
- Pintu pagar and carved screens: the pierced, gilded woodwork of a Peranakan house — openwork panels of peonies, leaves and small birds in gold leaf on dark lacquered wood, with fine fretwork borders.
- Tegel: patterned cement floor tiles in pastel colours (pink, jade, yellow, white) with a four-petal floral repeat.
- Phoenix (burung hong) and peony: as a MOTIF only — painted on porcelain, woven or drawn in batik, or carved in the gilded wood. Never a living bird.
- Silk tassels: short tassels in lacquer red and coral with a small knot and a gold bead.
- Flowers: pink and coral peonies, soft yellow chrysanthemums, white magnolia, jade-green leaves.

ALWAYS
- No text, no letters, no numbers, no Chinese characters (including the double-happiness sign), no seals, no logos, no signatures, no watermarks, no frames or borders around the image.
- No people, no living animals (birds and butterflies only as motifs in cloth, porcelain or carving), no lions, no dragons, no qilin.
- No religious elements: no altars, no incense or joss sticks, no deities or statues, no temples or temple roofs, no ancestor tablets, no crosses, no lotus thrones, no red-and-gold paper charms.
- No flags or pennants.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the pale celadon ground #EEF1E4. No blue anywhere, not even in the sky.
A view from the front hall of a Peranakan house, through its open carved doorway, into the inner courtyard, painted in three clear layers so the picture feels deep:
FAR (the back): the open-air courtyard beyond, very pale and low in contrast, as if far away: pastel walls in soft pink and jade with tall louvred shutters, and a frangipani tree in flower in a big glazed pot.
MIDDLE: the doorway itself: a pierced, gilded carved transom of peonies in gold leaf on dark lacquer across the TOP 20% of the height, and the two leaves of the pintu pagar folded open at the LEFT and RIGHT edges, each no more than 13% of the width, dark lacquer with gilded openwork peonies.
NEAR (the front): along the BOTTOM 18% of the height, the pastel tegel floor of the front hall in gentle perspective; at the bottom-left corner a pink kamcheng on a small carved stand, and at the bottom-right a large spray of pink and coral peonies with jade leaves, both bigger and richer than everything else, slightly soft at their outer edges, cut by the frame — as if close to the viewer.
CENTRE, from 24% to 74% of the height and across the middle 70% of the width: completely calm — only the celadon ground #EEF1E4, with the far courtyard walls showing faintly at their lowest contrast. No doors, jars or flowers there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain celadon ground #EEF1E4, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE still-life arrangement, centred: the wedding attire of a Peranakan bride, shown on its own as an heirloom. A kebaya encim of fine white voile with pink and jade peony embroidery and openwork (kerancang) along its edges, neatly folded, its front fastened with a kerosang — a set of three linked gold brooches. Under it, a folded sarong of batik encim in pink, coral, yellow and jade peonies with a scalloped border, its pattern showing at the front. Laid in front: a pair of gold hairpins (tusuk konde) whose heads are small gold phoenixes with tiny pink stones, and a pair of beaded slippers (kasut manik) in pink and jade beadwork. Everything rests on a low carved stand of dark lacquered wood with a gilded peony border. There is NO head, NO face, NO hair, NO mannequin, NO body form and NO person: only the folded cloth, the jewellery, the slippers and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of stand as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: the wedding attire of a Peranakan groom, shown on its own. A long jacket of deep jade silk with a stand-up collar and a row of gold frog-knot buttons, neatly folded so the collar and buttons show at the front. Laid across it, a wedding sash of lacquer-red silk with a large rosette of gathered red silk shaped like a peony, its two tails falling over the front of the stand. Everything rests on the same low carved stand of dark lacquered wood with a gilded peony border, with a sprig of white magnolia beside it. There is NO hat, NO head, NO face, NO mannequin, NO body form and NO person: only the folded jacket, the sash, the flower and the stand. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the stand.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`: top-left → events, top-right → story, bottom-left → gift,
bottom-right → RSVP) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty cobalt blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the glaze, the gold and the lacquer — so it looks raised. Every object must read clearly against a pale celadon page: use pink, coral, jade, lacquer red, gold and dark lacquer, never pale celadon or white alone. No characters or lettering on any of them.
TOP-LEFT: a kamcheng, the round lidded porcelain jar, in soft pink famille-rose enamel with jade-green bands, painted with peonies and a phoenix, with a gold rim and a small knob on its lid.
TOP-RIGHT: a pair of kasut manik, beaded slippers in pink, coral and jade beadwork with a peony on each toe, set side by side at a slight angle.
BOTTOM-LEFT: a bakul sia, a tiered round gift basket of red lacquer with gilded peony carving and a curved carrying handle, its lid closed, a small spray of peonies tucked at its side.
BOTTOM-RIGHT: a rantang, a tiered food carrier of soft yellow enamel painted with pink peonies, with a brass frame and handle.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain cobalt blue exactly like the two top ones, with no ground, no floor, no table, no tiles, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt blue #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt, no celadon background

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere, and no celadon background in this one image.
Paint the SAME scene as the attached cover painting, with the same symmetrical composition — the pierced, gilded transom with its pair of carved phoenixes at the top, the carved pintu pagar leaves at both sides, and the pastel tegel floor with a kamcheng in each bottom corner — at night. The background is a deep night jade-black, base colour #14201A, with the same faint grain. Two small hanging lamps of brass and frosted glass, one under each end of the transom, are lit with steady warm flames; their light catches the gold leaf of the carving, glows on the porcelain of the two kamcheng and on the pink peony petals on the tiles, while the corners fall into deep shadow. No lanterns with lettering, no candles on a table, no incense.
The art stays in the TOP 24% and the BOTTOM 20% of the height, with the door leaves no wider than 13% of the width at each side.
CENTRE, from 28% to 76% of the height and across the middle 70% of the width: completely calm, plain deep night jade-black #14201A — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, Chinese characters or double-happiness sign anywhere, including on the jar, the
      gift basket, the rantang and the lamps; no seals or watermark.
- [ ] No people; no head, hair, mannequin or body form under the kebaya or the jacket; no hat; no living birds.
- [ ] No altar, incense, deity, temple roof or ancestor tablet anywhere; no red envelopes or tea set (they wait for
      the reviewer).
- [ ] C1: no blue at all; the centre is plain celadon with only the faint far courtyard; the top and bottom edges fade
      into plain celadon.
- [ ] C4: no blue and no celadon ground; the centre is plain night jade-black; the lamps are lit.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower
      third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.

**For a reviewer from the Peranakan (Chinese-Indonesian) community.** These were chosen by someone outside the
culture, so please check each one before it ships:
- Bride: is the kebaya encim with batik sarong, kerosang, phoenix hairpins and kasut manik the right picture of a
  Peranakan bride in Indonesia, or would couples expect the *Cio Tao* attire (phoenix crown and red embroidered robe),
  which Kembang Kelapa already shows for Betawi?
- Groom: is a jade silk jacket with frog buttons and a red sash with a silk flower right, or is a *Cio Tao* hat and
  robe, or a modern jas, more familiar? Is the sash with its flower neutral across faiths?
- Props: do the kamcheng (events), kasut manik (story), bakul sia (gift) and rantang (RSVP) belong at a Peranakan
  wedding, and may they float beside invitation text? Is the bakul sia right for the gift section, or too tied to the
  *sangjit* exchange?
- Red envelopes (*angpao*) and the tea-ceremony set (*teapai*): were left out. Are they welcome for families of every
  faith (Christian, Catholic, Buddhist, Konghucu, Muslim)? If yes, which should replace a prop: an angpao for the
  gift section, a teapot and cups for the events?
- The closing uses brass-and-glass hanging lamps. Would plain red silk lanterns (with no characters) feel more
  festive, or do they read as Imlek or temple decoration?
- Does a night version of the doorway feel right for the closing?
