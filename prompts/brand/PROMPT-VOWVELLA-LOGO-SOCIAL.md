# Prompts for the new Vowvella logo and social kit (Gemini image generation)

**What this is for:** a new, more beautiful Vowvella mark, plus everything the Instagram and TikTok accounts need:
- a profile picture;
- a wide banner;
- highlight covers;
- a story or TikTok cover.

The profile names and bios are at the end, ready to paste.

**The look stays "Malam Prada"** (see `PROMPT-BRAND-ASSETS.md`): deep plum-black night, real gold leaf, ivory
jasmine (*ronce melati*). It should feel like a hand-gilded invitation or a jewellery box. It must never look like a
nightclub, a bank, or a cheap template.

**What must look different from the other "Vowvella"** (an Indian invite studio, @vowvella.studio):
- They use a **maroon/burgundy V with an infinity loop** on a cream circle.
- So: no infinity symbol, no burgundy or wine red, no V crossed by a loop.
- Our colours are plum-black, gold and ivory. Our symbol is Indonesian: jasmine, gold leaf, the invitation envelope.

**Three logo directions.** Paint all three (Prompts 1A–1C), then pick one:

| | Idea | Why |
|---|---|---|
| **A, the envelope V** (recommended) | The V is the flap of an opened invitation envelope, drawn in one fine gold line. A tiny jasmine bud sits where the flap's point would be sealed. | "V" and "invitation" in one shape. Simple, reads at 32 px, and unlike anything else. |
| **B, the jasmine V** | Two strands of *ronce melati* (jasmine buds on a string) form the two arms of a V, meeting at the base. | The most Indonesian; elegant at large sizes. |
| **C, the gilded seal** | A round wax seal in deep plum with a gold-leaf V pressed into it, a ring of tiny jasmine buds at the edge. | Feels luxurious; works best as a profile picture and a badge. |

**Gemini spells badly, so the name is added in code.**
- Every prompt asks for the symbol with **no letters except the single V**.
- I set the word "Vowvella" myself in the brand font (Instrument Serif), so it is always spelled right and stays
  sharp.
- Prompt 2 is an optional try at hand lettering. Use it only if the spelling comes out exactly right.

**After you pick, I will:**
1. Trace the chosen mark into clean SVG.
2. Rebuild the brand kit from it: the lockups, the favicon and app icons, the watermark, and the link-preview image.
3. Place the profile picture, banner and covers at the exact pixel sizes each platform wants.

**How to use**
1. Open **one** Gemini chat. Paste **Prompt 0** first.
2. Paste Prompts 1A, 1B and 1C one at a time, at a **1:1** aspect ratio. Tell me which one you like, or attach all
   three.
3. Continue in the same chat: Prompts 3–6 reuse the chosen mark. Before Prompt 3, write one line: "Use the
   logo from image 1A" (or 1B or 1C).
4. If a mark comes out busy, reply in the same chat: "Simpler: fewer lines, thinner, more empty space."
5. If the style drifts, open a new chat, attach your chosen logo, paste Prompt 0 again and carry on.
6. Drop everything into the repo's `assets/` folder and tell me "build the new logo".

---

## Prompt 0: style brief (paste first, once)

```
I am making the brand identity for "Vowvella", an Indonesian digital wedding invitation service. Please keep everything in this chat in one consistent style.

Style: refined, quiet luxury. Think of a hand-gilded wedding invitation, a jewellery box, an heirloom wax seal. Flat, elegant, graphic design, not a photograph and not 3D render. Generous empty space.

Palette, use only these:
- Malam (deep plum-black) #17111A, and a slightly lighter plum #251C28
- Prada gold leaf #D2AE62, with a deeper gold #8E6A2C for shading
- Porcelain ivory #FBF9F6 and warm paper #F2EDE6
- Ivory jasmine petals, very pale cream

Gold is always real gold LEAF: flat, very slightly crackled, catching a soft light. Never yellow paint, never chrome, never glossy 3D metal, never glitter.
Lines are fine and confident, like a calligrapher's pen.

Strictly avoid: infinity symbols, interlocking rings, hearts, doves, burgundy or wine red or maroon, neon, gradients that look digital, drop shadows, glitter, bokeh, any human figures, any religious symbols, and any text or letters except where I ask for the letter V.
```

## Prompt 1A: logo mark, the envelope V (recommended)

```
Square image, 1:1. A logo symbol, centred, on a flat plain Malam background #17111A with nothing else.

The symbol: an opened invitation envelope seen from the front, reduced to its essence. Its open flap forms a bold, elegant letter V. Draw it with one continuous fine line of gold leaf #D2AE62, the stroke weight of a fine calligraphy pen, with the flap's two sides slightly thicker than the envelope body so the V reads first. At the point of the V, where a seal would go, place one small closed jasmine bud in ivory, the size of a seal.

Keep it minimal: no more than 3 or 4 lines in total. It must still be recognisable as a V when shrunk to the size of a phone app icon.
The symbol fills about 55% of the image width, with even empty space all around. Perfectly symmetrical. No text, no letters other than the V shape, no shadow, no frame, no texture on the background.
```

## Prompt 1B: logo mark, the jasmine V

```
Square image, 1:1. A logo symbol, centred, on a flat plain Malam background #17111A with nothing else.

The symbol: a letter V made of two strands of "ronce melati", the Indonesian jasmine bud string worn at weddings. Each arm of the V is a fine gold-leaf thread #D2AE62 with small ivory jasmine buds strung along it, evenly spaced, getting slightly smaller towards the top. The two strands meet at the base of the V in one single open jasmine flower.

Elegant and airy, not crowded: about 6 or 7 buds per arm. The V must read clearly from a distance.
The symbol fills about 55% of the image width, with even empty space all around. Symmetrical. No text, no other letters, no leaves, no shadow, no frame, no texture on the background.
```

## Prompt 1C: logo mark, the gilded seal

```
Square image, 1:1. A logo symbol, centred, on a flat plain Porcelain background #FBF9F6 with nothing else.

The symbol: a round wax seal, seen straight from above, in deep plum #251C28, with the soft irregular edge of real pressed wax. Pressed into its centre, a tall, elegant, high-contrast serif letter V in gold leaf #D2AE62, like a gilded monogram, with fine hairline serifs. Around the inside edge of the seal, a thin ring of tiny ivory jasmine buds, like a delicate wreath.

The seal fills about 60% of the image width, with even empty space all around. Flat and graphic, lit evenly, no cast shadow on the background. No other text or letters, no ribbon, no frame.
```

## Prompt 2: hand lettering (optional, check the spelling)

```
Wide image, 3:1. On a flat plain Porcelain background #FBF9F6, the single word "Vowvella" written in an elegant, high-contrast modern serif with a little calligraphic flourish on the first V only, in deep plum ink #221A1F. Spell it exactly: V-o-w-v-e-l-l-a, 8 letters, capital V only at the start. Centred, filling 70% of the width. Nothing else in the image: no symbol, no tagline, no decoration, no shadow.
```

> Check the spelling letter by letter. If it's wrong even once, skip it; I'll set the word in the brand font.

## Prompt 3: profile picture (Instagram and TikTok)

```
Square image, 1:1. A profile picture made from the logo symbol I chose above.

Background: Malam #17111A, filling the whole square, with a very faint, soft gold-leaf glow behind the symbol, as if lit by one candle, fading to plum at the edges. The symbol in gold leaf, centred, sized so it sits comfortably inside a circle: it fills about 50% of the width, so nothing is lost when Instagram crops the picture to a circle.

Nothing near the edges or corners. No text, no frame, no border, no shadow.
```

## Prompt 4: wide banner

```
Wide image, 3:1. A brand banner on a Malam #17111A background with a very faint gold-leaf textile pattern.

On the RIGHT third: a graceful spray of ivory jasmine strings (ronce melati) and a few flakes of real gold leaf, falling in from the top-right corner, softly lit. A small, faint version of the chosen logo symbol in gold leaf sits among them.

The LEFT 60% of the image, from 20% to 80% of the height, must be completely calm and empty, plain plum: the brand name and the website address will be placed there later. Keep all decoration out of the top and bottom 12% of the height, because some platforms crop those. No text.
```

## Prompt 5: Instagram highlight covers (one sheet)

```
Wide image, 3:2. A sheet of six highlight-cover icons in a neat grid of 3 columns by 2 rows on a flat Malam #17111A background.

Each icon sits in the centre of its own cell, inside a thin gold-leaf circle outline, and is drawn in the same fine gold-leaf line style as the logo. The six icons, left to right, top row then bottom row:
1. an open painted fan, for "Tema" (themes)
2. a sealed invitation envelope, for "Cara Pesan" (how to order)
3. a small price tag with a jasmine bud, for "Harga" (prices)
4. a phone with a tiny jasmine on the screen, for "Demo"
5. a speech bubble with three small dots inside, for "Testimoni"
6. a gift box with a ribbon, for "Promo"

All six circles exactly the same size, evenly spaced, with clear empty plum space between the cells. No text, no labels, no numbers.
```

> I'll cut the sheet into six 1080 × 1080 covers. The labels go on in the Instagram app.

## Prompt 6: story and TikTok cover

```
Tall image, 9:16. A background for Instagram stories and TikTok video covers, on Malam #17111A.

At the TOP 15% of the height: a delicate garland of ivory jasmine buds strung on a gold-leaf thread, hanging in a gentle curve across the width. At the BOTTOM 15%: a few loose jasmine buds and gold-leaf flakes resting on the edge.

Between 18% and 82% of the height, across the full width: completely calm, plain plum, nothing there at all. Text and a phone screenshot will be placed there later. No text, no logo, no shadow.
```

---

## Checklist before you drop them into `assets/`

- [ ] **Logo (1A–1C):** no infinity loop, no burgundy, and the V is readable when you shrink the image to a
      thumbnail.
- [ ] **Profile picture:** the symbol survives a circle crop. Zoom out until it's the size of a profile photo.
- [ ] **Banner:** the left 60% is empty.
- [ ] **Story cover:** the middle is empty.
- [ ] **No stray text anywhere.** Gemini sometimes writes fake words into decoration.
- [ ] **Hand lettering (Prompt 2), if you made it:** spelled exactly "Vowvella".

---

## Profile names and bios (ready to paste)

**Username (both apps):** `vowvella.id`, or `vowvella` if it's free. The ".id" says "Indonesian" at a glance, and
sets you apart from the Indian studio.

### Instagram

**Name** (30 characters max). The words in this field are searchable on Instagram, so it includes "Undangan Digital":
```
Vowvella | Undangan Digital
```

**Bio** (150 characters max):
```
Undangan pernikahan digital berlukis ✦ tema Nusantara
RSVP, amplop digital & daftar tamu, satu tautan
Untuk hari yang hanya satu 🤍
```

**Link:** `https://vowvella.id`
**Category:** Wedding Planning Service, or Product/Service.
**Contact button:** WhatsApp, with the admin number.

### TikTok

**Name** (30 characters max):
```
Vowvella · Undangan Digital
```

**Bio** (80 characters max):
```
Undangan digital berlukis ✦ tema Nusantara
Untuk hari yang hanya satu 🤍
```

**Link:** `https://vowvella.id`. TikTok shows the link field only on a Business account; switching is free.

### Highlight labels (Instagram)
`Tema` · `Cara Pesan` · `Harga` · `Demo` · `Testimoni` · `Promo`
