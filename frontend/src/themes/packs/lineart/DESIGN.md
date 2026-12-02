# Lineart — Lili Tinta

**Intent.** The second *Modern & Minimalis* pack. It is drawings on a page rather than a
painted scene:
- tall **white lilies** (Casablanca, with a few calla lilies) in fine graphite line, the
  petals left as paper with only a warm-grey shadow side and a touch of ochre on the
  stamens;
- **eucalyptus** sprigs with round leaves in a grey-green wash;
- one loose **sage swatch**, a single wide brushstroke laid behind the drawing like a
  colour swatch on an editorial layout. It is the pack's signature mark;
- a great deal of bright, cool white paper. The couple's photos do the rest.

How it differs from the live packs:
- Lengkung Pasir (the first Modern & Minimalis) is architecture and warm light. This one
  has no arch, no olive, no terracotta and no shadows: it is cool and bright.
- The florals frame the cover with corner bouquets. Here one long stem lies across the
  top band and another across the bottom, pointing opposite ways, with the middle white.
- Ink line first, colour second: almost monochrome, where Taman Sage is full watercolour.

**Art.** Painted with Gemini from `prompts/assets/PROMPT-LINEART-ASSETS.md`, with the section
and scene pieces from `prompts/sections/` and `prompts/scenes/`. The masters are in
`design/packs/lineart/masters/`, and `scripts/build_pack_art.py lineart` builds the slot
files from them. The cut-outs are keyed from cobalt, with blue despill and `edge_fill`
for the fine line. The painted texture is tinted to the paintings' paper.

| Slot | Use |
|---|---|
| `cover-bg` (+ desktop) | the cover: a lily stem across a sage swatch in the top band, eucalyptus with calla lilies and two loose petals across the bottom; desktop has a lily stem standing at the left edge and eucalyptus hanging at the right |
| `hero-top` / `hero-bottom` | the hero on phones: a lily stem across a sage swatch; a trailing eucalyptus sprig, one lily and fallen petals. The middle is the page's own paper, so no repeated slice is needed |
| `hero-bg` | the hero on wide screens (the desktop painting) |
| `parallax-back` | Prompt 8's far layer: a pale field of lily stems in a sage wash with a few open lilies along its top outline, standing above the bottom band and trailing the scroll (`depth` -0.1). Phones only |
| `parallax-front` | Prompt 8's near layer: a lily stem at the top-left edge and eucalyptus at the bottom-right, pushed past the edges, moving ahead of the scroll. Phones only |
| `photo-ring` | a fine double-line rectangle with a eucalyptus sprig at the top right and a lily stem at the bottom left; the photo is a plain rectangle with barely rounded corners |
| `corner-tl` (mirrored to `corner-br`) | one lily stem and buds from the corner with a eucalyptus spray, used as a light lintel over the closing |
| `particles` | two lily petals, a closed bud, and four eucalyptus leaves |
| page background | `texture.webp`, the painted paper (set in overrides.css) |
| `section-edge` | a tall lily stem with eucalyptus from the left edge, beside section headings (mirrored on the right) |
| `section-garland` | a horizontal eucalyptus sprig with one lily and buds, the divider between sections |
| `monogram-wreath` | a fine graphite ring with a lily and eucalyptus climbing its left half |
| `card-corner` | an L of eucalyptus stem with small round leaves and one lily bud, on event and gift cards |
| `scene-interlude` | an arc of eucalyptus over a pale field of lilies in a sage wash; the countdown sits inside the arc (calm ~27-73 % wide, 19-46 % high) |
| `prop-1` … `prop-4` | two rings tied on a lily stem with a ribbon (events), an open sketchbook with a pencil (story), a parcel tied with a eucalyptus sprig (gift), an ink bottle with a pen and a card (RSVP) |
| `closing-scene` | the same stems drawn in white on graphite at night, with a smoky sage swatch; the monogram sits in the empty middle (calm ~10-90 %, 32-66 %). The page deepens into the graphite (`--pk-closing-bg`) and the closing turns to chalk white |

There are no `attire-*` pieces: the theme isn't tied to one culture's wedding dress (the
brief left out C2), so couples without photos keep the initials.

**Delivered differently from the prompt.**
- The sprite sheet came as three rows of 3, 1 and 3 pieces (`sprites_grid` 3 × 3).
- The far layer (Prompt 8) fills its lower half with a solid sage field; only the field's
  top ~35 % is kept, so it reads as a band of stems rather than a wall.

**Motion.**
- Exit `part`: the cover is two horizontal bands, a stem across the top and one across
  the bottom, so the halves part like a page opening.
- Signature `drift` and `breathe`: the drawn stems float sideways, barely, as if laid on
  the paper; the framed portrait floats. Nothing else loops.
- Depth: the lily field trails the scroll, the near lilies move ahead of it.

**Type.**
- Mrs Saint Delafield, a thin pen script, for the couple's names, event names and profile
  names, matching the drawings' fine line.
- Italiana, a hairline display face, for section titles, the ampersand, the greeting and
  the closing.
- Hanken Grotesk for body text and labels (widely spaced sage capitals).

**Ornaments**, drawn in code:
- a closed lily bud between two hairlines under each section title;
- a divider of a eucalyptus stem with round leaves between rules;
- a double-line rectangular monogram frame with a eucalyptus sprig across one corner;
- event names sit on a soft sage swatch, the pack's signature brushstroke in CSS.

**Notes for a reviewer.** The theme has no regional or religious elements, no people and
no text, and is meant for couples of every faith. Please check:
- Do white lilies read as a wedding flower here, or too strongly as a funeral flower
  (*karangan bunga duka*), or as a Christian symbol (the Annunciation and Easter lily) for
  Muslim couples? If so, would calla lilies alone be safer, or another white flower
  (*sedap malam*)?
- Does a nearly monochrome page feel elegant rather than cold or unfinished for an
  Indonesian wedding?
- Does the white-on-graphite night closing feel warm rather than sombre?
- Do the rings on a lily stem, the sketchbook, the parcel and the ink bottle suit the
  events, story, gift and RSVP sections? Is the ink bottle clear as "reply"?
- The pack's name describes the look ("Lili Tinta": lilies in ink).
