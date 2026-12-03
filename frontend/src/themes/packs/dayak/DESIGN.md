# Dayak — Manik Enggang

**Intent.** A Dayak wedding from Kalimantan, in *Pesona Nusantara*, on pale rattan-straw paper:
- **painted carving**: bold, flowing, interlocking scrolls in the style of Dayak carved boards (the *aso* and naga
  scroll), chalk white, ochre and earth red on ironwood black, with one stylised hornbill (*enggang*) as ornament at the
  centre of the main boards, never a real bird and never feathers;
- **manik-manik**: bead strands, tassels and panels in yellow, black, white, red and turquoise;
- **rattan**: the tall woven *anjat* basket and the fine *lampit* mat;
- the **rumah betang** on its ironwood stilts by the river, in the far depth layer; tree ferns and the *anggrek hitam*,
  the black orchid of Kalimantan.

"Dayak" is many peoples (Ngaju, Kenyah, Kayan, Iban, Ma'anyan, Bahau and more). The set stays pan-Dayak and decorative.
Gorga Ulos is red, black and white on ivory; here the ground is warmer straw and the colour comes from the beads.
Left out on purpose: feathers on any object (the birds are protected), the mandau and every blade, shields, skulls,
tattooed people, *hudoq* masks, ritual objects and any symbol of Kaharingan or another religion.

**Art.** Painted with Gemini from `prompts/assets/PROMPT-DAYAK-ASSETS.md`, with the section and scene pieces from
`prompts/sections/` and `prompts/scenes/`. The masters are in `design/packs/dayak/masters/`, and
`scripts/build_pack_art.py dayak` builds the slot files from them. The cut-outs are keyed from magenta (the beads have
turquoise and the river is grey-teal), with magenta despill in the soft edge only, so the red beads keep their colour.
Each piece keys off its own measured magenta: the first chat delivered a duller one than the later chats.

| Slot | Use |
|---|---|
| `cover-bg` (+ desktop) | the cover: a carved eave board with a central hornbill across the top, bead strings with rattan rings down both edges, ferns, black orchids and an anjat on a lampit below; desktop has two carved posts with ferns and a long carved lintel over a misty river |
| `hero-top` / `hero-bottom` | the hero on phones: the carved board with its bead swags; the lampit edge with ferns and black orchids. Between them the page's own straw paper |
| `hero-bg` | the hero on wide screens (the desktop painting) |
| `parallax-back` | Prompt 8's far layer: the river bend with a longhouse on the far bank and forested hills, masked soft at both ends, standing above the bottom band and trailing the scroll (`depth` -0.1). Phones only |
| `parallax-front` | Prompt 8's near layer: tall fern fronds and one black orchid down both edges, moving ahead of the scroll. Phones only |
| `photo-ring` | an oval rattan hoop painted with carved scrolls, a hornbill finial at the top, ferns, black orchids and three beaded pendants below; the photo is an oval |
| `corner-tl` (mirrored to `corner-br`) | a carved L-board with a fern and a bead tassel, a lintel over the closing |
| `particles` | a bead strand, a fern fiddlehead, a black orchid, a bead tassel, a leaf and a rattan curl |
| page background | `texture.webp`, the painted straw paper (set in overrides.css) |
| `section-edge` | a tall fern spray with bead strands and pale-green orchids, from the left edge (mirrored on the right) |
| `section-garland` | a narrow carved band with a black-orchid knot and fern tips, the divider between sections |
| `monogram-wreath` | a round rattan hoop with carved scrolls and a hornbill finial, ferns and black orchids at its foot |
| `card-corner` | a small carved L in black, white, red and turquoise, on event and gift cards |
| `attire-bride` / `attire-groom` | a beaded headband and bead collar folded on black cloth on a carved stand; a beaded vest on another. They stand in for the portraits when the couple shows no photos |
| `prop-1` … `prop-4` | a sape (events), an anjat basket with a fern (story), a beaded pouch on a rattan tray (gift), a gong on a rolled lampit (RSVP) |
| `scene-interlude` | under a longhouse veranda beam with bead strands, the river bend and a far longhouse in haze, ferns and black orchids at the corners; the countdown sits on the plain straw below the river (calm ~20-80 % wide, 45-85 % high) |
| `closing-scene` | the longhouse veranda at night under a carved board with two hornbills, beaded panels down both sides, two lamps on the lampit; the monogram sits in the dark middle (calm ~18-82 %, 27-63 %). The page deepens into the night (`--pk-closing-bg`) and the closing turns to lamplit straw |

**Delivered differently from the prompt.**
- The first C1 came back with the words "FAR", "CENTRE" and "NEAR" painted in, from the prompt's layer headings
  (`masters/scene-interlude-rejected.jpg`, unused). The prompts now describe layers in plain sentences.
- The props' cast shadows came painted as darker magenta: a wider key ramp and `props_demagenta` remove them.
- The sprite sheet's long bead strand overlaps the next row, so the splitter cuts rows evenly when there is no gap.

**Motion.**
- Exit `part`: the eave board lifts away and the lampit runner sinks, like stepping up onto the longhouse veranda.
- Signature `sway` and `shimmer`: the bead strands and fern fronds move in a breeze, and light runs across the beads.
- Depth: the far river trails the scroll, the near ferns move ahead of it.

**Type.**
- Imperial Script for the couple's names, event names and profile names: full strokes that hold their own beside
  the carving.
- Philosopher for section titles; its italic for the ampersand, the greeting and the closing.
- Figtree for body text and labels (spaced earth-red capitals).

**Ornaments**, drawn in code:
- a pair of carved-scroll curls between two rules under each section title;
- a divider of graded beads, largest in the middle;
- a round monogram hoop with scroll curls at the top and a short bead strand at its foot;
- a thin row of red beads along the top of event and gift cards, and an ochre bead rim around the buttons.

**Notes for a reviewer from the Dayak community.** These were chosen by someone outside the culture. Please check:
- "Dayak" is many peoples. Do the scrolls, beadwork and longhouse read as Dayak without belonging to one group by
  mistake? Which group's forms would families expect, and should later themes give some groups their own look?
- The *aso* and naga scroll carries protective meaning. Is it right to use it as decoration on a wedding invitation, and
  is leaving out its faces, eyes and fangs the right call?
- The hornbill appears only as a stylised ornament, with no real bird and no feathers. Is it respectful at the centre of
  the boards, and is the name "Manik Enggang" acceptable?
- Are any of the bead patterns or colours reserved for particular families, ranks or rites?
- The bride's beaded headband and collar and the groom's beaded vest: the right pair, and respectful to show as objects
  on a stand? Would families find them incomplete without feathers?
- Do the sape, the anjat, the beaded pouch and the gong suit the events, story, gift and RSVP sections? Is a gong too
  tied to adat payments or rites to float beside RSVP text?
- The theme carries no religious symbol (many Dayak couples are Christian, Muslim or Kaharingan); the copy variants
  handle the wording. Is that right?
