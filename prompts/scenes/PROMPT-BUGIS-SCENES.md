# Scene art prompts: Lamming Zamrud (`bugis`)

**What these are for.** Six images that give the page a second painting, things that move with the scroll and
an evening ending, with the depth the other scene packs have (near, middle and far layers; raised, lit objects).

| Piece | File | Where it goes |
|---|---|---|
| C1 scene | `scene-interlude` | behind the countdown: the lamming hall seen in depth, the numbers in its calm centre |
| C2a bride's attire | `attire-bride` | the bride's gold headpieces as heirlooms on a cushion. Stands in for her portrait when the couple shows no photos |
| C2b groom's attire | `attire-groom` | the groom's gold-rimmed songkok and folded sabbe silk, used the same way |
| C3 props | `prop-1` … `prop-4` | four objects, one beside the heading of the events, story, gift and RSVP sections, moving with the scroll |
| C4 evening closing | `closing-scene` | the cover's lamming again at night, lit by the pesse pelleng candles, behind the closing |

**How to use**
1. Open **one** new Gemini chat. Attach the reference painting **`design/packs/bugis/masters/cover-bg-portrait.jpg`**,
   then paste **Prompt 0** with it.
2. Paste Prompts C1–C4 one at a time, choosing the aspect ratio each one names. C2 is two images.
3. If one is off, correct it in the same chat instead of starting a new chat.
4. File names don't matter. Drop everything into the repo's `assets/` folder and tell me "scene art for Lamming Zamrud".

**Cut-outs (C2, C3) use flat cobalt blue #2340C8**, the same key colour as this theme's other cut-outs. Keep it
flat right to every edge: Gemini tends to add a haze or a floor along the bottom. That breaks the cut-out.
**C1 and C4 are full paintings on the emerald silk.** Neither has any cobalt.

Suggested motion for the props: the shared drift and turn with the scroll; nothing extra.

---

## Prompt 0: style brief (paste first, once, with the reference image)

```
I'm adding new pieces to an existing set of illustrations for a digital wedding invitation theme called "Lamming Zamrud". The attached image is from that set: match its style, palette, paper and brushwork exactly. Every image I ask for in this chat must share ONE consistent style. Remember this brief and apply it to every image:

STYLE
- Hand-painted illustration, gouache with fine gold-leaf detail, rich and ceremonial like a printed invitation from a noble family in Bone, Wajo or Gowa. Crisp carved-gold ornament, soft painterly shading on silk and leaves. Luxurious but orderly, not cluttered.
- NOT photographic, NOT 3D render, NOT vector, NOT cartoon.
- DEPTH matters in this set: paint every object with clear volume — light from the upper left, a soft shadow side, highlights on gold, silk and wax — so it looks raised off the page.

PALETTE
- Background: deep emerald silk, base colour #0F3B2E, with a very subtle woven-silk sheen and darker edges (#0A2A21).
- Gold: warm burnished gold (#C9A24A) with lighter highlights (#E6C77A) for carving and borders.
- Silk (sabbe): deep red (#9E1B2C) and emerald with fine gold threads, in small woven checks ("balo renni" style).
- Accents: red-and-gold bosara lids, cream candles, white melati, yellow cempaka, green daun pacar (henna leaves).
- No blue anywhere.

BUGIS ELEMENTS (use where each prompt says)
- Lamming: the ornate gold-carved wedding dais backdrop with layered timpa laja gables at the top.
- Bunga parenreng: the flowing Bugis-Makassar vine-and-leaf carving motif, in gold.
- Walasuji: a woven split-bamboo lattice with a square diamond (sulapa eppa) pattern.
- Bosara: footed dishes with conical red lids trimmed in gold, often in a row.
- Mappacci items: daun pacar on a silver tray, pesse pelleng (small candles), beras kuning (yellow rice).

ALWAYS
- No text, no letters, no numbers, no Lontara script, no logos, no signatures, no watermarks.
- No people, no weapons, no religious symbols.
- Leave large calm areas exactly where I say — invitation text will be placed there by the website.

Reply "Ready" and wait for my first image request.
```

---

## Prompt C1: the scene

File: **`scene-interlude`** · Aspect ratio **3:4** (portrait) · a full painting, no cobalt

```
Image C1 of the set, same style as the attached painting. Portrait 3:4. This is a full painting on the deep emerald silk #0F3B2E. No blue anywhere.
The inside of a Bugis wedding hall seen in depth, painted in three clear layers so the picture feels deep:
FAR (the back): a soft, dim emerald hall fading into shadow, with faint gold glints of carving far away, low contrast, as if distant.
MIDDLE: a gold-carved lamming frame: three timpa laja gables in bunga parenreng carving across the TOP 22% of the height, with red-and-gold sabbe drapery swagged beneath them, and a walasuji lattice pillar down the LEFT and RIGHT edges, each no more than 13% of the width.
NEAR (the front): a row of bosara with conical red-and-gold lids and a few lit pesse pelleng candles across the BOTTOM 24% of the height, with daun pacar and white melati between them; the two nearest bosara at the corners are larger and richer than the rest, cut by the frame, as if close to the viewer.
CENTRE, from 26% to 70% of the height and across the middle 70% of the width: completely calm — only the soft emerald silk #0F3B2E, very faintly darker toward the back. No objects, no drapery, no candles there at all. Numbers will be placed there by the website.
The top 4% and the bottom 5% of the image are plain emerald silk #0F3B2E, and the art fades softly into them, so the picture can sit on a page of the same colour with no visible edge.
```

## Prompt C2: the attire, two images

Files: **`attire-bride`** and **`attire-groom`** · Aspect ratio **1:1** (square), one image each · cut-outs on cobalt

```
Image C2a of the set, same style. Square 1:1.
Paint ONE still-life arrangement, centred: the gold headpieces of a Bugis bride, shown on their own as heirlooms. A bando — a curved gold band of filigree flowers and leaves — stands upright at the back, and in front of it lie several bunga simpolong, slender gold hairpins topped with gold flowers, fanned out, with a few white melati and a small string of gold beads. They rest on a small cushion covered in red sabbe silk with a fine gold check and a narrow gold edge. There is NO head, NO face, NO hair, NO mannequin and NO person: only the gold pieces, the melati and the cushion. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the cushion.
```

```
Image C2b of the set, same style. Square 1:1. Same size, same angle and same kind of cushion as the previous image, so the two make a pair.
Paint ONE still-life arrangement, centred: a songkok pamiring, the Bugis groom's round woven cap with a broad band of gold thread at its rim, resting on a small cushion covered in red sabbe silk with a fine gold check and a narrow gold edge. In front of it lies a neatly folded lipa' sabbe, a red-and-emerald silk sarong with fine gold threads, with a sprig of white melati on top. There is NO weapon, NO head, NO face, NO mannequin and NO person: only the cap, the folded silk, the melati and the cushion. The whole arrangement fits inside the middle 80% of the width and between 8% and 90% of the height. Crisp edges.
Everything around it must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. The bottom of the image is plain cobalt blue too: no ground, no floor, no haze, no cast shadow under the cushion.
```

## Prompt C3: the props sheet

File: **`props-sheet`** (cut into `prop-1` … `prop-4`) · Aspect ratio **1:1** (square) · cut-outs on cobalt

```
Image C3 of the set, same style. Square 1:1.
Paint FOUR separate objects, one in each quarter of the image, arranged as a 2 × 2 grid. Each object sits in the middle of its own quarter and fills about 70% of it. There is a wide band of empty blue between the objects: none of them touches or overlaps another, and none touches the edge of the image. Give each one strong volume — lit from the upper left, with a soft shadow side and bright highlights on the gold and the silk — so it looks raised. Every object must read clearly against a deep emerald page: use red, gold, cream and white, never dark green.
TOP-LEFT: a small silver tray of daun pacar leaves with three lit pesse pelleng candles standing in it, a little beras kuning scattered on the tray.
TOP-RIGHT: one bosara: a footed gold dish with a tall conical red lid trimmed in gold, with a white melati sprig at its foot.
BOTTOM-LEFT: a neatly folded lipa' sabbe, a red silk sarong with a fine gold check, tied with a thin gold cord, with a yellow cempaka flower on top.
BOTTOM-RIGHT: a small round basket woven of split bamboo in the walasuji diamond pattern, holding white melati and yellow cempaka.
The background everywhere must be completely flat, uniform, plain cobalt blue #2340C8 — one even colour edge to edge, no texture, no shadow, no gradient, no mist, no blur. This includes the lower third of the image: the two bottom objects float on plain blue exactly like the two top ones, with no ground, no floor, no table, no haze and no cast shadows beneath them.
Check the lower third once more before finishing: it must be the same flat cobalt #2340C8 as the top.
```

## Prompt C4: the evening closing

File: **`closing-scene`** · Aspect ratio **9:16** (portrait) · a full painting, no cobalt

```
Image C4 of the set, same style and brushwork, but a NIGHT version. Portrait 9:16. No blue anywhere.
Paint the SAME composition as the attached cover painting — the three gold timpa laja gables with the red sabbe drapery at the top, the walasuji lattice pillars at the sides and the row of bosara along the bottom — at night. The background is a deeper night emerald, base colour #082219, with the same faint silk sheen. The pesse pelleng candles among the bosara are lit; their warm light falls on the red lids and the gold, makes the drapery glow at its lower edge and catches the nearest lattice, while the gables at the top are lit more faintly and the corners fall into deep shadow.
The art stays in the TOP 30% and the BOTTOM 22% of the height, with the lattice pillars no wider than 12% of the width at each side.
CENTRE, from 32% to 74% of the height and across the middle 72% of the width: completely calm, plain deep night emerald #082219 — nothing there at all. The couple's initials and a closing message will be placed there by the website in light ink.
```

---

## Checklist before you drop them into `assets/`

- [ ] No text, letters, numbers, Lontara script or watermark anywhere; no people, no head or hair under the headpieces or the songkok; no keris or other weapon.
- [ ] C1: no blue; the centre is plain emerald; the near bosara at the corners are clearly bigger; the top and bottom edges fade into plain emerald.
- [ ] C4: no blue; the centre is plain deep night emerald; the candles are lit.
- [ ] C2 and C3: one flat, even **cobalt** right to every edge, with no floor, haze or shadow, including the lower third of the props sheet.
- [ ] C2: the two images match in size and angle. C3: four objects, well apart.
- [ ] All look like the theme's existing paintings: same silk, same gold, same brushwork.

**For a reviewer from the Bugis community.** These were chosen by someone outside the culture, so please check each one before it ships:
- Is it respectful to show the bride's bando and bunga simpolong and the groom's songkok pamiring as objects on cushions, and are these the right pair? Would a Makassar family expect different pieces?
- Is a songkok pamiring right for a groom, or is it tied to a rank or a lineage (the width of the gold band)?
- The mappacci tray (daun pacar, pesse pelleng) belongs to the night before the wedding. May it float beside the events heading as decoration, or is that wrong for a sacred rite?
- Do the bosara, the folded lipa' sabbe and the walasuji basket suit the story, gift and RSVP sections?
- Does a night version of the lamming feel right for the closing?
