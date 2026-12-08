#!/usr/bin/env python3
"""Turn a pack's painted masters into its slot files.

    python3 scripts/build_pack_art.py floral

Masters live in design/packs/<pack>/masters/ (the full-size paintings, kept so
the slot files can be rebuilt); output goes to frontend/src/themes/packs/<pack>/assets/.
Each pack's recipe is in PACKS below. Needs Pillow (with AVIF), numpy, scipy.

Painted art comes from an image model that can't export transparency, so
cut-outs are painted on a flat background colour and keyed here:
  * alpha is a soft ramp on the colour distance from that background;
  * the silhouette is morphologically closed first, so dark petals inside a
    flower (close to the background colour) stay solid instead of see-through;
  * leftover background in the semi-transparent edge is removed ("unmixed"),
    so no coloured fringe shows on another background.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent

PACKS = {
    'floral': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only floral
        'figures': [('', 'figures.jpg', (42, 74, 181), 900, {'despill': True}), ('-hijab', 'figures-hijab.jpg', (44, 76, 180), 900, {'despill': True})],   # no blues in the palette: despill the sheer veil
        'opaque': [
            # name, master, width, formats
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # Painted bands cut from one painting, fading into the page: the framed
        # hero pins the top band to its top and the bottom band to its bottom,
        # so it can grow to fit its content without flowers covering the names.
        # name, master, from, to (fractions of height), fade edge, fade fraction, width
        'bands': [
            ('hero-top', 'hero-overlay.jpg', 0.0, 0.48, 'bottom', 0.35, 1080),
            ('hero-bottom', 'hero-overlay.jpg', 0.55, 1.0, 'top', 0.3, 1080),
        ],
        'keyed': [
            # name, master, background RGB, width, (soft ramp lo, hi), close radius px (at master size), fill holes
            # (the wreath keeps its open centre for the photo; everything else is solid inside its outline)
            ('photo-ring', 'photo-ring.jpg', (55, 12, 21), 880, (22, 58), 4, False),
            ('corner-tl', 'corner-tl.jpg', (57, 14, 23), 720, (22, 58), 4, True),
            # Section art (prompts/sections), painted on cobalt, not cut from the wine
            # ground like the pieces above: blue despill for these only (despill_for).
            # The first card corner came back as a crescent (card-corner-unused.jpg); the retry
            # (scene prompt S4b) is a true L, with the previous painting's wine ground leaking in
            # below ~47 %: cropped off. Its arms reach ~81 % across and ~45 % down.
            ('card-corner', 'card-corner.jpg', (15, 78, 157), 360, (26, 64), 2, False, (0, 0, 0.85, 0.47)),
            ('section-edge', 'section-edge.jpg', (36, 73, 190), 720, (26, 64), 2, False, (0, 0.01, 0.6, 0.995)),
            ('section-garland', 'section-garland.jpg', (35, 72, 188), 1200, (26, 64), 2, False, (0, 0.22, 1, 0.76)),
            ('monogram-wreath', 'monogram-wreath.jpg', (35, 72, 186), 640, (26, 64), 2, False),
            # depth layers (section prompts S5, S6): the far shrubs touch the bottom edge
            ('parallax-back', 'parallax-back.jpg', (37, 71, 186), 1080, (26, 64), 2, False, (0, 0.57, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 73, 185), 1080, (26, 64), 2, False, (0, 0, 1, 0.7)),
        ],
        'despill_for': ('section-edge', 'section-garland', 'monogram-wreath', 'parallax-back', 'parallax-front',
                        'card-corner', 'prop-1', 'prop-2', 'prop-3', 'prop-4'),
        # Scene art (prompts/scenes/PROMPT-FLORAL-SCENES.md). The arch's open centre is
        # ~28-72 % wide, 34-84 % high (a misty garden, lighter than the page); the candlelit
        # closing's ~24-78 %, 35-60 %. Both grounds are darker than the page: their edges fade.
        'scenes': [
            # its velvet is darker than the page's (a box showed): lifted out, so the page shows through
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.06, 0.04, 0.06, 0.04), (40, 12, 18)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.07, 0.04, 0.05, 0.04)),
        ],
        # candle, tied letters / gift box, sealed envelope and quill
        'props': ('props-sheet.jpg', (12, 78, 163), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # petals-sheet: a grid of separate sprites, each cut and keyed on its own.
        # Closing strength per sprite (reading order): solid petals need a strong
        # one; the star-shaped jasmine and the orchid need a light one, or the
        # gaps between their petals get filled with background.
        'sprites': ('petals-sheet.jpg', (55, 12, 21), 'petal', 96, (22, 58), (24, 10, 2, 3, 4, 4)),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-FLORAL-OPENING.md), on cobalt. The curtain of
        # flowers is cut at its centre gap into two halves (46-54 % wide, clean from ~13 %
        # down; the valance above runs across and is cut where its flowers are thinnest).
        # cover-back / cover-top / cover-bottom (O3-O5) are kept in masters, not built yet:
        # the bottom arrangement came back too tall twice (cover-bottom, cover-bottom-v1).
        'opening': {
            'curtain': ('opening-curtain.jpg', (28, 67, 183), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (36, 70, 180), 512, (26, 64), 2),
            # nine loose pieces, a 3x3 sheet: peony, bud, white orchid / jasmine string,
            # plum orchid, eucalyptus / amaranthus, petal, berries
            'scatter': ('scatter-sheet.jpg', (34, 73, 187), 256, (26, 64), 2),
        },
    },
    'javanese': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only javanese
        'figures': [('', 'figures.jpg', (47, 134, 139), 900, {'despill': False}), ('-hijab', 'figures-hijab.jpg', (52, 134, 139), 900, {'despill': False})],
        # Cut-outs on flat teal (#1E8C8C asked; ~#248788 delivered): far from every colour in
        # the art, so no hole filling is needed -- and it would be wrong here, because the
        # melati strings form closed loops that must stay open.
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: garland strings hang to ~48 % at the sides (centre clear from ~35 %);
        # kembar mayang rise from ~67 % at the sides (centre clear down to ~88 %).
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.52, 'bottom', 0.22, 1080),
            ('hero-bottom', 'hero.jpg', 0.62, 1.0, 'top', 0.2, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (36, 135, 136), 880, (24, 60), 3, False),
            ('corner-tl', 'corner-tl.jpg', (30, 128, 128), 720, (24, 60), 3, False),
            # Section art and depth layers (prompts/sections), on the same teal.
            ('section-edge', 'section-edge.jpg', (31, 135, 139), 720, (24, 60), 3, False, (0, 0.01, 0.66, 0.99)),
            ('section-garland', 'section-garland.jpg', (34, 134, 137), 1200, (24, 60), 3, False, (0, 0.32, 1, 0.74)),
            ('monogram-wreath', 'monogram-wreath.jpg', (36, 136, 138), 640, (24, 60), 3, False),
            ('card-corner', 'card-corner.jpg', (38, 133, 137), 360, (24, 60), 3, False, (0, 0, 0.68, 0.66)),
            ('parallax-back', 'parallax-back.jpg', (38, 133, 138), 1080, (24, 60), 3, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 132, 137), 1080, (24, 60), 3, False, (0, 0, 1, 0.55)),
            # Scene art (prompts/scenes): the headpieces as objects, on the same teal.
            ('attire-bride', 'attire-bride.webp', (31, 140, 138), 640, (24, 60), 3, False),
            ('attire-groom', 'attire-groom.webp', (34, 138, 136), 640, (24, 60), 3, False),
        ],
        # Scene art: full paintings whose edges fade into the page. The pendopo's open
        # centre is ~26-74 % wide, 44-70 % high; the night gebyok's opening ~30-70 %, 38-75 %.
        'scenes': [
            # the pendopo is a wash on parchment: its paper is lifted out, so the page shows through
            ('scene-interlude', 'scene-interlude.webp', 1080, (0.05, 0.03, 0.05, 0.03), (251, 245, 227)),
            ('closing-scene', 'closing-scene.webp', 1080, (0.07, 0.04, 0.05, 0.04)),
        ],
        # lamp, kembar mayang / kendi, gong
        'props': ('props-sheet.webp', (38, 137, 135), 360, (24, 60), 3, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (39, 135, 137), 'petal', 96, (24, 60), (2, 3, 4, 4, 3, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-JAVANESE-OPENING.md), on teal: carved teak gebyok
        # doors with ronce melati (solid, edge to edge), a brass plate with a teak centre, nine
        # kembang setaman pieces. The pack's teal keying (no despill).
        'opening': {
            'curtain': ('opening-curtain.jpg', (37, 128, 128), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (31, 134, 134), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 144, 144), 256, (26, 64), 2),
            'despill': False, 'edge_fill': False,
        },
    },
    'sage': {
        'figures': [('', 'figures.jpg', (42, 75, 187), 900), ('-hijab', 'figures-hijab.jpg', (43, 76, 180), 900)],
        # Cut-outs on flat cobalt (#2340C8 asked; ~#2245B8 delivered). No hole filling:
        # the wreath and the baby's breath have open gaps that must stay open.
        # Despill: translucent watercolour picks up the blue; the palette has no blues.
        'despill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the centre column is clear from ~28 % to ~72 %; the side greenery
        # reaches ~45 % (top) and ~68 % (bottom).
        'bands': [
            # the fade starts below the last hanging leaf (~0.46), so nothing is cut
            ('hero-top', 'hero.jpg', 0.0, 0.56, 'bottom', 0.16, 1080),
            ('hero-bottom', 'hero.jpg', 0.6, 1.0, 'top', 0.2, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (34, 69, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (37, 73, 187), 720, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            # Prompt S5's far grove sits from ~69 % to the bottom; S6's eucalyptus in the top ~47 %.
            ('section-edge', 'section-edge.jpg', (34, 71, 186), 720, (26, 64), 2, False, (0, 0, 0.66, 1)),
            ('section-garland', 'section-garland.jpg', (33, 70, 184), 1200, (26, 64), 2, False, (0, 0.2, 1, 0.77)),
            ('monogram-wreath', 'monogram-wreath.jpg', (32, 70, 181), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (32, 70, 178), 360, (26, 64), 2, False, (0, 0, 0.75, 0.75)),
            ('parallax-back', 'parallax-back.jpg', (32, 69, 177), 1080, (26, 64), 2, False, (0, 0.66, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (31, 71, 183), 1080, (26, 64), 2, False, (0, 0, 1, 0.5)),
        ],
        # Scene art (prompts/scenes/PROMPT-SAGE-SCENES.md). The arch's calm centre is ~25-75 %
        # wide, 24-84 % high, over a faint misty garden; the dusk closing's ~32-92 %, 18-64 %,
        # right of the top-left spray. The arch's paper matches the page; the closing is dark.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
        ],
        # candles in glass, tied letters / kraft gift box, bottle vase
        'props': ('props-sheet.jpg', (36, 71, 198), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (39, 72, 188), 'petal', 96, (26, 64), (3, 3, 2, 2, 1, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-SAGE-OPENING.md): white garden gates with eucalyptus
        # and roses (key at the sides: cropped; the greenery over the top stays a cut-out), a
        # white ribbon rosette. The scatter came painted on paper cards (scatter-sheet-v1).
        'opening': {
            'curtain': ('opening-curtain.jpg', (36, 72, 184), (26, 64), 2, (0.40, 0.60), (0.052, 0, 0.953, 1)),
            'seal': ('opening-seal.jpg', (36, 72, 184), 512, (26, 64), 2),
            # repainted straight on the cobalt (scatter-sheet-v1 sat on paper cards)
            'scatter': ('scatter-sheet.jpg', (37, 74, 181), 256, (26, 64), 2),
            'edge_fill': False,
        },
    },
    'bugis': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only bugis
        'figures': [('', 'figures.jpg', (40, 74, 185), 900), ('-hijab', 'figures-hijab.jpg', (42, 75, 181), 900)],
        # Cut-outs on cobalt (~#2144B8 delivered). No blues in the palette -> despill.
        'despill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: centre clear ~29-86 %; side tassels reach ~32 %, side bosara from ~73 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.42, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (30, 67, 184), 880, (26, 64), 2, False),
            # the corner's blue darkens below ~80 % (not flat): cut the art above it
            ('corner-tl', 'corner-tl.jpg', (33, 68, 184), 720, (26, 64), 2, False, (0, 0, 1, 0.8)),
            # Section art (prompts/sections). The garland came twice (a faded copy above
            # the real one, cropped off); the card corner came with a leftover half wreath,
            # cleared back to key: the bracket's leg ends ~74 %.
            ('section-edge', 'section-edge.jpg', (34, 70, 192), 720, (26, 64), 2, False, (0, 0.02, 0.62, 0.99)),
            ('section-garland', 'section-garland.jpg', (31, 72, 190), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.73)),
            ('monogram-wreath', 'monogram-wreath.jpg', (33, 72, 189), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (35, 72, 187), 360, (26, 64), 2, False, (0, 0, 0.64, 0.76)),
            # depth layers (section prompts S5, S6): the far stilt houses touch the bottom
            # edge; the near sabbe drapes hang from the top only
            ('parallax-back', 'parallax-back.jpg', (35, 70, 189), 1080, (26, 64), 2, False, (0, 0.54, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (35, 70, 188), 1080, (26, 64), 2, False, (0, 0, 1, 0.62)),
            # Scene art (prompts/scenes): the bride's bando and bunga simpolong, the groom's songkok pamiring.
            ('attire-bride', 'attire-bride.jpg', (34, 70, 183), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (31, 70, 183), 640, (26, 64), 2, False),
        ],
        'clear': {'card-corner': [(0.085, 0.47, 1, 1), (0, 0.74, 0.085, 1)]},
        # Scene art (prompts/scenes/PROMPT-BUGIS-SCENES.md). The hall's calm centre is ~24-76 %
        # wide, 30-76 % high, below the drapery and above the bosara; the night closing's
        # ~20-80 %, 36-78 %, between the lattice pillars, on a night emerald darker than the page.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.06, 0.05, 0.06, 0.05)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.06, 0.04)),
        ],
        # mappacci tray / bosara, folded lipa' sabbe / walasuji basket
        'props': ('props-sheet.jpg', (31, 66, 191), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (37, 72, 188), 'petal', 96, (26, 64), (2, 3, 3, 3, 2, 2), False),
        # Gemini wouldn't paint this one; generated to match the paintings' silk.
        'texture_synth': {'size': 512, 'rgb': (18, 80, 57), 'grain': 2.2, 'weave': 1.6, 'mottle': 3.0},
        # Opening art (prompts/openings/PROMPT-BUGIS-OPENING.md), on cobalt: two gilded
        # walasuji lattice panels in emerald silk (a gate, solid; gap ~48-51 %), an emerald
        # bosara lid, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (32, 71, 168), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (30, 68, 179), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (33, 74, 191), 256, (26, 64), 2),
        },
    },
    'minang': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only minang
        'figures': [('', 'figures.jpg', (41, 72, 179), 900), ('-hijab', 'figures-hijab.jpg', (42, 74, 174), 900)],
        # Cut-outs on cobalt (~#2242B8, even this time: no crop needed); no blues -> despill.
        'despill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: centre clear ~30-84 %; the side drapes reach ~40 %, the runner starts ~81 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.46, 'bottom', 0.16, 1080),
            ('hero-bottom', 'hero.jpg', 0.74, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (34, 66, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (34, 66, 185), 720, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            # Prompt S5's far strip sits from ~58 % to the bottom; S6's drapes hang in the top ~53 %.
            ('section-edge', 'section-edge.jpg', (31, 68, 189), 720, (26, 64), 2, False, (0, 0, 0.6, 1)),
            ('section-garland', 'section-garland.jpg', (30, 68, 184), 1200, (26, 64), 2, False, (0, 0.28, 1, 0.76)),
            ('monogram-wreath', 'monogram-wreath.jpg', (27, 69, 182), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (32, 68, 187), 360, (26, 64), 2, False, (0, 0, 0.56, 0.56)),
            ('parallax-back', 'parallax-back.jpg', (30, 70, 184), 1080, (26, 64), 2, False, (0, 0.55, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (30, 70, 181), 1080, (26, 64), 2, False, (0, 0, 1, 0.56)),
            # Scene art (prompts/scenes): the suntiang and the saluak on their stands.
            ('attire-bride', 'attire-bride.webp', (33, 70, 184), 640, (26, 64), 2, False),
            # the second saluak (clearer folded front) replaced the first (attire-groom-v1-unused.webp)
            ('attire-groom', 'attire-groom.jpg', (34, 71, 180), 640, (26, 64), 2, False),
        ],
        # Scene art: full paintings on the lacquer. The panel is calm ~21-43 % high (full
        # width); the lamp-lit closing between the drapes, ~28-73 % wide, 44-73 % high.
        'scenes': [
            # the painted black is lifted out, so the page's own lacquer (and its tone) shows through
            ('scene-interlude', 'scene-interlude.webp', 1080, (0.04, 0.03, 0.05, 0.03), (18, 12, 9)),
            ('closing-scene', 'closing-scene.webp', 1080, (0.05, 0.04, 0.06, 0.04), (17, 13, 9)),
        ],
        # carano, parasol / marawa, talempong. The marawa is left out: on its own, three
        # bands of black, red and yellow read as a national flag.
        'props': ('props-sheet.webp', (34, 70, 188), 360, (26, 64), 2, ('prop-3', 'prop-1', None, 'prop-2')),
        'sprites': ('petals-sheet.jpg', (39, 71, 187), 'petal', 96, (26, 64), (2, 3, 3, 3, 2, 2), False),
        # The painted lacquer (texture.jpg) has strong vertical grain that tiles
        # visibly at 256 px; a generated lacquer (no weave) matches the paintings.
        'texture_synth': {'size': 512, 'rgb': (20, 12, 10), 'grain': 1.4, 'weave': 0, 'mottle': 1.6},
        # Opening art (prompts/openings/PROMPT-MINANG-OPENING.md), on cobalt: a red-and-gold
        # songket tabir in two halves (gap ~49-51 %), a gold kaluak-paku medallion, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (35, 67, 179), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (29, 68, 185), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (31, 70, 189), 256, (26, 64), 2),
        },
    },
    'sunda': {
        'figures': [('', 'figures.jpg', (195, 45, 126), 900, {'despill': 'magenta', 'edge_fill': False}), ('-hijab', 'figures-hijab.jpg', (192, 44, 120), 900, {'despill': 'magenta', 'edge_fill': False})],   # on magenta, not the pack's cobalt: the kain's mega mendung is blue
        # Cut-outs on magenta (#D01C8B asked; ~#CA1885 delivered): the mega mendung clouds
        # are indigo, so blue can't be keyed or despilled. Magenta despill instead.
        # No hole filling: the ring's opening and the melati loops must stay open.
        'despill': 'magenta',
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: centre clear ~37-80 % (the middle melati swag ends ~37 %); the side
        # melati strings reach ~43 %, the side bamboo rises from ~55 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.48, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.53, 1.0, 'top', 0.12, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (200, 24, 134), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (205, 23, 133), 720, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px). The
            # spray and the card corner stand ~5-7 % in from their edges: cropped to meet them.
            ('section-edge', 'section-edge.jpg', (189, 24, 123), 720, (26, 64), 2, False, (0.04, 0, 0.64, 1)),
            ('section-garland', 'section-garland.jpg', (187, 18, 118), 1200, (26, 64), 2, False, (0, 0.28, 1, 0.72)),
            ('monogram-wreath', 'monogram-wreath.jpg', (186, 14, 116), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (186, 11, 114), 360, (26, 64), 2, False, (0.06, 0.06, 0.72, 0.72)),
            # Depth: far hills over rice terraces (from ~71 %), hanging melati and bamboo (to ~63 %).
            # The hills' outline is a pale key-and-mist blend: a wide ramp makes it soft edge, so it despills.
            ('parallax-back', 'parallax-back.jpg', (185, 11, 115), 1080, (60, 150), 2, False, (0, 0.68, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (183, 11, 114), 1080, (26, 64), 2, False, (0, 0, 1, 0.66)),
            # Scene art (prompts/scenes): the siger on its stand, the groom's bendo.
            ('attire-bride', 'attire-bride.jpg', (190, 31, 128), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (187, 33, 121), 640, (26, 64), 2, False),
        ],
        # the sheet's lower 45 % is a painted mist, not flat magenta: the sprites end ~55 %
        # Scene art (prompts/scenes/PROMPT-SUNDA-SCENES.md). The terraces' calm centre is ~26-74 %
        # wide, 20-78 % high, inside the melati strings; the night closing's ~30-70 %, 25-72 %.
        # The view's paper is a shade darker than the page: lifted out, like Gebyok Sogan's.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.03, 0.05, 0.03), (243, 239, 227)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # angklung, boboko / bokor for saweran, kendi
        'props': ('props-sheet.jpg', (200, 31, 129), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (203, 31, 133), 'petal', 96, (26, 64), (2, 3, 2, 3, 2, 2), False),
        'sprites_crop': (0, 0, 1, 0.57),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-SUNDA-OPENING.md), on magenta: mega mendung clouds
        # with strings of jasmine, a gold medallion with an indigo centre, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (188, 30, 126), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (196, 30, 132), 512, (26, 64), 2),
            # repainted without the sticker outlines (the first, scatter-sheet-v1, had them)
            'scatter': ('scatter-sheet.jpg', (190, 42, 126), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False,
        },
    },
    'rustic': {
        'figures': [('', 'figures.jpg', (42, 76, 182), 900), ('-hijab', 'figures-hijab.jpg', (43, 77, 176), 900)],
        # Cut-outs on cobalt (~#2344BD delivered); the palette has no blues -> despill.
        # No hole filling: the wreath's opening and the gaps in the pampas must stay open.
        # Edge fill: the pampas hairs unmix to a dark fringe; recolour them from the plume.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: centre clear ~24-78 % (the swag and bow end ~24 %); the side pampas
        # reach ~38 % (top) and rise from ~62 % (bottom).
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.42, 'bottom', 0.12, 1080),
            ('hero-bottom', 'hero.jpg', 0.58, 1.0, 'top', 0.14, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (35, 68, 191), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (36, 67, 185), 720, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            # Prompt S5's far meadow sits from ~63 % to the bottom; S6's pampas in the top ~46 %.
            ('section-edge', 'section-edge.jpg', (33, 71, 179), 720, (26, 64), 2, False, (0, 0, 0.58, 1)),
            ('section-garland', 'section-garland.jpg', (33, 70, 177), 1200, (26, 64), 2, False, (0, 0.23, 1, 0.75)),
            ('monogram-wreath', 'monogram-wreath.jpg', (33, 70, 176), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (33, 70, 173), 360, (26, 64), 2, False, (0, 0, 0.67, 0.67)),
            ('parallax-back', 'parallax-back.jpg', (32, 67, 190), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (35, 69, 184), 1080, (26, 64), 2, False, (0, 0, 1, 0.5)),
        ],
        # Patches of the key that Gemini smudged (x0, y0, x1, y1 fractions), painted
        # back to flat key before cutting: the corner's lower right is a faint blur.
        'clear': {'corner-tl': [(0.4, 0.74, 1, 1)]},
        # the sheet's lower third is a painted haze, not flat cobalt: the sprites end ~60 %
        # Scene art (prompts/scenes/PROMPT-RUSTIC-SCENES.md). The meadow's calm centre is ~18-82 %
        # wide, 20-68 % high; the dusk closing's ~38-94 %, 40-76 %, right of the bottom-left
        # bouquet. The meadow's kraft is darker than the page: lifted out.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04), (208, 184, 157)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # jar candle, kraft envelopes / kraft gift box, basket of dried flowers
        'props': ('props-sheet.jpg', (38, 70, 182), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (38, 69, 189), 'petal', 96, (26, 64), (2, 2, 3, 3, 2, 2), False),
        'sprites_crop': (0, 0, 1, 0.66),
        'texture': ('texture.jpg', 512, 70),
        # the painted kraft is yellower than the paintings' paper (~#E9D5BB): match it
        'texture_tint': (233, 213, 187),
        # Opening art (prompts/openings/PROMPT-RUSTIC-OPENING.md), the repaint: pampas walls tied
        # with jute that meet over the top (cut down the middle there), a wood slice with jute, a
        # rose and a plume. The scatter's lower third is a paler key (~#3356BA): within the ramp.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 72, 183), (26, 64), 2, (0.40, 0.60), (0, 0, 1, 1)),
            # the plume tips blend into the key: fade strokes bluer than green
            'curtain_warm_hair': (1.0, -2, 16),
            'seal': ('opening-seal.jpg', (39, 73, 179), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 72, 177), 256, (26, 64), 2),
        },
    },
    'batak': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only batak
        'figures': [('', 'figures.jpg', (42, 75, 186), 900)],
        # Cut-outs on cobalt (~#2546BE delivered). The ornament has no blues -> despill, and
        # edge_fill keeps the ulos fringe threads free of a cobalt outline.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: centre clear ~32-75 % (the ulos fringe hangs to ~31 %, deeper than asked);
        # the runner, tandok and leaves start ~75 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.36, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.12, 1080),
            # Prompt 8's far layer: the lake came as a strip at ~68-83 % on cobalt (not the
            # bottom 30 % asked), its haze a gradient out of the key. Cut below the gradient
            # (~74.5 %) to the lake's straight lower edge (~82.6 %) and fade both edges, so it
            # can rise out from behind the runner as the hero scrolls (overrides.css).
            ('parallax-back', 'parallax-back.jpg', 0.745, 0.826, 'both', 0.4, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (38, 70, 191), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (33, 68, 186), 720, (26, 64), 2, False),
            # Prompt 8's near layer: fig leaves and ulos fringe at the side edges.
            ('parallax-front', 'parallax-front.jpg', (38, 69, 192), 1080, (26, 64), 2, False),
            # Section art (prompts/sections). The card corner came with a leftover half
            # wreath below it, separate from the bracket: cleared, then cropped.
            ('section-edge', 'section-edge.jpg', (33, 69, 186), 720, (26, 64), 2, False, (0, 0.02, 0.68, 0.99)),
            ('section-garland', 'section-garland.jpg', (33, 70, 184), 1200, (26, 64), 2, False, (0, 0.24, 1, 0.77)),
            ('monogram-wreath', 'monogram-wreath.jpg', (34, 70, 184), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (35, 70, 182), 360, (26, 64), 2, False, (0, 0, 0.6, 0.6)),
            # Scene art (prompts/scenes): the bride's sortali and the groom's tali-tali, each on a folded ulos.
            ('attire-bride', 'attire-bride.jpg', (42, 75, 185), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (42, 75, 184), 640, (26, 64), 2, False),
        ],
        'clear': {'card-corner': [(0.08, 0.49, 1, 1)]},
        # the sheet's lower third is a painted haze again: the sprites end ~62 %
        # Scene art (prompts/scenes/PROMPT-BATAK-SCENES.md). The lake view's calm centre is
        # ~20-80 % wide, 32-78 % high, below the slanting eave; the night closing's ~14-86 %,
        # 33-78 %. The view's paper is a shade darker than the page: lifted out.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04), (243, 237, 225)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # taganing / tandok, folded ulos / carved gorga box
        'props': ('props-sheet.jpg', (39, 74, 188), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (37, 69, 190), 'petal', 96, (26, 64), (2, 3, 2, 2, 2, 2), False),
        'sprites_crop': (0, 0, 1, 0.63),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-BATAK-OPENING.md): gorga-carved rumah bolon doors
        # with ulos across their tops, painted on cream paper with the gap in cobalt: cropped
        # to the doors (6.5-94.7 % high); a carved gorga boss, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 89, 163), (26, 64), 2, (0.40, 0.60), (0.04, 0.065, 0.961, 0.947)),
            'seal': ('opening-seal.jpg', (36, 85, 158), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (44, 92, 172), 256, (26, 64), 2),
        },
    },
    'lavender': {
        'figures': [('', 'figures.jpg', (233, 135, 13), 900, {'edge_fill': False}), ('-hijab', 'figures-hijab.jpg', (230, 133, 21), 900, {'edge_fill': False})],   # skin leans orange: no hue fade
        # the painted couple: both paintings (5 Dec) have the figures touching; waiting for a repaint with a clear gap
        # Cut-outs on orange (#F08A00 asked; ~#EA7E00 delivered): lilac and violet carry
        # more blue than red, so a blue key's despill would grey them. No despill at all;
        # edge_fill recolours the soft edge from the petals instead.
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the centre racemes end ~31 %, the side ones ~46 %; the lavender bed
        # rises from ~68 % at the sides, ~80 % in the centre.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.5, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.64, 1.0, 'top', 0.12, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (234, 126, 0), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (230, 128, 4), 720, (26, 64), 2, False),
            # Prompt 8. The far field came mid-frame again (~62.5-79 %), but with a clean top
            # outline, so it is a cut-out; faint ghost racemes above ~55 % are cropped off,
            # and overrides.css fades its straight lower edge.
            ('parallax-back', 'parallax-back.jpg', (234, 126, 0), 1080, (26, 64), 2, False, (0, 0.58, 1, 0.795)),
            ('parallax-front', 'parallax-front.jpg', (236, 129, 0), 1080, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            ('section-edge', 'section-edge.jpg', (234, 130, 1), 720, (26, 64), 2, False, (0, 0, 0.62, 1)),
            ('section-garland', 'section-garland.jpg', (230, 128, 0), 1200, (26, 64), 2, False, (0, 0.18, 1, 0.85)),
            # The wreath is painted on a paper band (~#F6F1F8): kept, it matches both
            # section tones (#FDF8FD and its 4 % violet wash).
            ('monogram-wreath', 'monogram-wreath.jpg', (229, 127, 0), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (230, 129, 0), 360, (26, 64), 2, False, (0, 0, 0.62, 0.62)),
        ],
        # Scene art (prompts/scenes/PROMPT-LAVENDER-SCENES.md). The arbour's calm centre is
        # ~20-80 % wide, 40-84 % high, below the hanging racemes; the twilight closing's
        # ~15-85 %, 32-64 %.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # rings on a rose, tied envelopes / gift box, jar of lavender (no flames: orange key)
        'props': ('props-sheet.jpg', (233, 130, 0), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (230, 124, 1), 'petal', 96, (26, 64), (2, 2, 3, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # the painted paper is a touch greyer than the paintings' (~#FDF8FD)
        'texture_tint': (253, 248, 253),
        # Opening art (prompts/openings/PROMPT-LAVENDER-OPENING.md), on orange: hanging wisteria
        # (an orange band above: cropped; white paper painted behind the lower strands: lifted
        # out with curtain_white, and the peach seams with curtain_no_warm, as the palette has
        # no warm colours), a frosted glass medallion, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (204, 150, 99), (26, 64), 2, (0.40, 0.60), (0, 0.105, 1, 1)),
            'seal': ('opening-seal.jpg', (242, 167, 100), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (239, 169, 104), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True,
            'curtain_white': (247, 246, 241), 'curtain_no_warm': True,
        },
    },
    'bali': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only bali
        'figures': [('', 'figures.jpg', (39, 73, 185), 900)],
        # Cut-outs on cobalt (~#2443BB delivered); the palette is warm (brick, paras,
        # prada gold, cream, green) with no blues -> despill, and edge_fill for the janur
        # strips and petal edges.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the lintel, prada swags and garland end ~22 %; the steps, leaves and
        # janur start ~79 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.27, 'bottom', 0.14, 1080),
            ('hero-bottom', 'hero.jpg', 0.75, 1.0, 'top', 0.16, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (37, 67, 187), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (34, 66, 187), 720, (26, 64), 2, False),
            # Prompt 8. The terraces touch the bottom edge this time (the firmer wording
            # worked); cut the strip from just above the palms.
            ('parallax-back', 'parallax-back.jpg', (36, 68, 189), 1080, (26, 64), 2, False, (0, 0.58, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 70, 185), 1080, (26, 64), 2, False),
            # Section art (prompts/sections). The card corner came with a leftover half
            # wreath below it, cleared back to key: the bracket's leg ends ~55 %.
            ('section-edge', 'section-edge.jpg', (34, 70, 188), 720, (26, 64), 2, False, (0, 0.02, 0.68, 0.99)),
            ('section-garland', 'section-garland.jpg', (32, 69, 187), 1200, (26, 64), 2, False, (0, 0.29, 1, 0.79)),
            ('monogram-wreath', 'monogram-wreath.jpg', (33, 70, 187), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (34, 69, 185), 360, (26, 64), 2, False, (0, 0, 0.62, 0.6)),
            # Scene art (prompts/scenes): the payas agung headdress, the groom's udeng prada.
            ('attire-bride', 'attire-bride.jpg', (33, 69, 185), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (35, 72, 180), 640, (26, 64), 2, False),
        ],
        'clear': {'card-corner': [(0.1, 0.41, 1, 1), (0, 0.555, 0.1, 1)]},
        # the sheet's lower third is painted steps again: the sprites end ~66 %
        # Scene art (prompts/scenes/PROMPT-BALI-SCENES.md). The gate view's calm centre is
        # ~22-78 % wide, 22-80 % high, between the gate halves; the night closing's ~22-78 %, 27-80 %.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
        ],
        # oil lamp, folded prada / sokasi, stone bowl of jepun
        'props': ('props-sheet.jpg', (34, 71, 194), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (39, 72, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 3, 2), False),
        'sprites_crop': (0, 0, 1, 0.68),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (253, 243, 228),   # the painted paper is a shade darker than the paintings'
        # Opening art (prompts/openings/PROMPT-BALI-OPENING.md): gilded red kori doors (a blue
        # margin left round them: cropped to the doors), a gold prada medallion, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 88, 168), (26, 64), 2, (0.40, 0.60), (0.04, 0.026, 0.96, 0.977)),
            'seal': ('opening-seal.jpg', (41, 84, 160), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 80, 164), 256, (26, 64), 2),
        },
    },
    'navy': {
        'figures': [('', 'figures.jpg', (199, 40, 127), 900, {'edge_fill': False}), ('-hijab', 'figures-hijab.jpg', (194, 41, 123), 900, {'edge_fill': False})],   # blush leans magenta: no hue fade
        # Cut-outs on magenta (#D01C8B asked; ~#C61E85 delivered): the palette is navy and
        # dusty blue, so cobalt can't be keyed or despilled, and it has no pinks. No despill;
        # edge_fill recolours white petal edges from the petals and fades magenta-leaning strokes;
        # tighter than the default, so the shrubs' mist (a gradient into the key) loses its pink.
        'edge_fill': True,
        'spill': (8, 24),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the centre garland ends ~30 %, the side roses ~40 % (left) and ~52 %
        # (right edge); the bottom bed starts ~77 %, its side leaves ~57 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.54, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.56, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (199, 30, 131), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (195, 31, 130), 720, (26, 64), 2, False),
            # Prompt 8: moonlit shrubs from ~62 % to the bottom edge (it touched the edge again)
            ('parallax-back', 'parallax-back.jpg', (198, 28, 134), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            # the near layer also has a rose cluster at the bottom left (not asked), which
            # floats over the text as it moves: keep the hanging roses (top 55 %) only
            ('parallax-front', 'parallax-front.jpg', (197, 25, 132), 1080, (26, 64), 2, False, (0, 0, 1, 0.55)),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            ('section-edge', 'section-edge.jpg', (191, 29, 128), 720, (26, 64), 2, False, (0, 0, 0.64, 1)),
            ('section-garland', 'section-garland.jpg', (193, 25, 125), 1200, (26, 64), 2, False, (0, 0.22, 1, 0.77)),
            ('monogram-wreath', 'monogram-wreath.jpg', (190, 22, 122), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (189, 18, 119), 360, (26, 64), 2, False, (0, 0, 0.63, 0.63)),
        ],
        # the sheet's lower third is a painted haze, a sixth time: the sprites end ~63 %
        'sprites': ('petals-sheet.jpg', (200, 31, 134), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'sprites_crop': (0, 0, 1, 0.7),
        # Scene art (prompts/scenes/PROMPT-NAVY-SCENES.md). The arch's calm centre is ~30-70 %
        # wide, 24-86 % high (the misty garden is lighter than the page); the closing's ~18-74 %,
        # 20-58 %, between the top garland and the lanterns. Both grounds are near the page's navy.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # lantern, rings / gift box, open envelope and pen. The lantern's glass shows the magenta
        # through it and edge_fill blotched it and the gold rings: the plain key, then demagenta.
        'props': ('props-sheet.jpg', (196, 38, 129), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_key': {'edge_fill': False, 'spill': (14, 40)},
        'props_demagenta': True,
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (30, 43, 66),
        # Opening art (prompts/openings/PROMPT-NAVY-OPENING.md), on magenta: midnight velvet
        # drapes with white roses (gap 47-53 %, the outer 3 % left as key: cropped), a pearl
        # brooch with a navy centre, nine loose pieces. The pack's own magenta keying.
        'opening': {
            'curtain': ('opening-curtain.jpg', (188, 31, 127), (26, 64), 2, (0.40, 0.60), (0.03, 0, 0.97, 1)),
            'seal': ('opening-seal.jpg', (195, 42, 134), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (196, 36, 132), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True, 'spill': (8, 24),
        },
    },
    'palembang': {
        'figures': [('', 'figures.jpg', (39, 72, 177), 900), ('-hijab', 'figures-hijab.jpg', (40, 72, 172), 900)],
        # Cut-outs on cobalt (~#2444BB delivered); the ornament (maroon, red, gold, ivory,
        # green) has no blues -> despill + edge_fill. The river (parallax-back) is truly
        # blue-grey water, so it is keyed plain.
        'despill': True,
        'edge_fill': True,
        'plain': ('parallax-back',),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the songket fringe ends ~30 % in the centre, the side drapes ~37 %;
        # the floor step and cempaka start ~78 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.4, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.74, 1.0, 'top', 0.14, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (36, 68, 183), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (32, 64, 185), 720, (26, 64), 2, False),
            # Prompt 8: the Musi river from ~73 % to the bottom edge (it touched the edge),
            # and the near songket drapes at the top only (the top-only wording worked)
            ('parallax-back', 'parallax-back.jpg', (35, 69, 191), 1080, (26, 64), 2, False, (0, 0.7, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (36, 66, 188), 1080, (26, 64), 2, False, (0, 0, 1, 0.42)),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            # The edge's songket panel stands ~11 % in from the left: cropped to meet the edge.
            ('section-edge', 'section-edge.jpg', (31, 66, 189), 720, (26, 64), 2, False, (0.09, 0, 0.58, 1)),
            ('section-garland', 'section-garland.jpg', (31, 66, 188), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.7)),
            ('monogram-wreath', 'monogram-wreath.jpg', (29, 65, 188), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (33, 71, 183), 360, (26, 64), 2, False, (0, 0, 0.65, 0.65)),
        ],
        # the first sheet with no haze band: the bottom third really is flat key
        # Scene art (prompts/scenes/PROMPT-PALEMBANG-SCENES.md). The hall's calm centre is ~22-78 %
        # wide, 30-86 % high, between the gilded panels; the night closing's ~15-85 %, 33-78 %.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # candle lamp, tepak sirih / folded songket limar, tenong
        'props': ('props-sheet.jpg', (39, 70, 183), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (37, 73, 193), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening art (prompts/openings/PROMPT-PALEMBANG-OPENING.md): two carved gold-on-maroon
        # lacquer screens (a gate, solid), a gold medallion with a maroon centre, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (41, 70, 191), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 70, 190), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 70, 190), 256, (26, 64), 2),
        },
    },
    'tropis': {
        # the figures overlap (her bouquet and arm over his arm): split along the painted outlines
        'figures': [('', 'figures.jpg', (40, 73, 181), 900, {'split': 'outlines'}), ('-hijab', 'figures-hijab.jpg', (40, 73, 177), 900, {'split': 'outlines'})],
        # Cut-outs on cobalt (~#2444BA delivered); greens, white, blush, coral and gold
        # have no blues -> despill, and edge_fill for the palm leaflets and monstera holes.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the canopy runs deeper than asked, ~34 % in the centre and ~40 % at
        # the sides; the bed starts ~69 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.43, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.09, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (36, 68, 185), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (36, 70, 188), 720, (26, 64), 2, False),
            # Section art (prompts/sections), saved from Gemini's preview (572-1024 px).
            ('section-edge', 'section-edge.jpg', (34, 69, 191), 720, (26, 64), 2, False, (0.04, 0, 0.74, 1)),
            ('section-garland', 'section-garland.jpg', (34, 70, 189), 1200, (26, 64), 2, False, (0, 0.24, 1, 0.8)),
            ('monogram-wreath', 'monogram-wreath.jpg', (31, 70, 189), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (33, 70, 187), 360, (26, 64), 2, False, (0.02, 0.02, 0.69, 0.69)),
            # Prompt 8. The palms end in a torn-paper edge above more key, not at the image
            # edge: cut the strip out whole (~81-97 %) and tuck that edge under the bed.
            # The near layer is a canopy across the top, ending ~40 %.
            ('parallax-back', 'parallax-back.jpg', (37, 68, 190), 1080, (26, 64), 2, False, (0, 0.78, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (36, 69, 186), 1080, (26, 64), 2, False, (0, 0, 1, 0.42)),
        ],
        # the sheet's lower third is flat key again (the elements end ~69 %)
        # Scene art (prompts/scenes/PROMPT-TROPIS-SCENES.md). The garden's calm centre is ~22-78 %
        # wide, 24-82 % high; the night closing's ~10-72 %, 40-72 %, left of the bottom-right cluster.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # hurricane lantern, envelopes tied with palm leaf / white gift box, basket of orchids
        'props': ('props-sheet.jpg', (38, 70, 180), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (36, 67, 189), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        # no painted texture was delivered: warm white paper, the paintings' own
        'texture_synth': {'size': 512, 'rgb': (252, 251, 246), 'grain': 1.3, 'weave': 0, 'mottle': 0.5},
        # Opening art (prompts/openings/PROMPT-TROPIS-OPENING.md): monstera, banana and orchids in
        # two masses (a white frame round the picture: cropped), a woven rattan disc. The scatter
        # came as white-outlined stickers (scatter-sheet-v1): none until it's repainted.
        'opening': {
            'curtain': ('opening-curtain.jpg', (34, 71, 188), (26, 64), 2, (0.40, 0.60), (0.039, 0.025, 0.961, 0.978)),
            'seal': ('opening-seal.jpg', (34, 71, 188), 512, (26, 64), 2),
            # repainted straight on the cobalt (scatter-sheet-v1 came as white-outlined stickers)
            'scatter': ('scatter-sheet.jpg', (38, 73, 181), 256, (26, 64), 2),
        },
    },
    'betawi': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only betawi
        'figures': [('', 'figures.jpg', (39, 72, 182), 900), ('-hijab', 'figures-hijab.jpg', (41, 73, 175), 900)],
        # Cut-outs on cobalt (~#1E46BE delivered); jade, red, cerise, marigold and gold have
        # no blues -> despill, and edge_fill for the kembang kelapa's thin streamers.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg (the cover again, with a small kembang kelapa at each foot): the valance
        # and lamps end ~22 %; the tall kembang kelapa at the sides run ~24-55 % and are left
        # out; the small ones and the railing start ~61 %, so the band shows the tall ones'
        # poles rising behind.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.235, 'bottom', 0.08, 1080),
            # the paper is lifted out, so the far roofs show behind the railing
            ('hero-bottom', 'hero.jpg', 0.585, 1.0, 'top', 0.08, 1080, (252, 247, 228)),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (29, 70, 190), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (33, 72, 194), 720, (26, 64), 2, False),
            # Prompt 8: the kampung roofs from ~45 % to the bottom edge, kept down to ~78 %
            # (the rest stands behind the railing); the near kembang kelapa at both
            # sides, ~13-81 %.
            ('parallax-back', 'parallax-back.jpg', (30, 69, 192), 1080, (26, 64), 2, False, (0, 0.43, 1, 0.78)),
            ('parallax-front', 'parallax-front.jpg', (29, 70, 192), 1080, (26, 64), 2, False, (0, 0.1, 1, 0.84)),
            # Section art (prompts/sections): the spray fills ~58 % of the width, the
            # garland ~39-74 % of the height, the corner the top-left ~44 %.
            ('section-edge', 'section-edge.jpg', (35, 70, 186), 720, (26, 64), 2, False, (0, 0, 0.62, 0.95)),
            ('section-garland', 'section-garland.jpg', (33, 68, 185), 1200, (26, 64), 2, False, (0, 0.34, 1, 0.79)),
            ('monogram-wreath', 'monogram-wreath.jpg', (33, 68, 184), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (32, 71, 186), 360, (26, 64), 2, False, (0, 0, 0.48, 0.48)),
            # Scene art (prompts/scenes): the bride's crown and the groom's alpie on their stands.
            ('attire-bride', 'attire-bride.jpg', (30, 69, 186), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (28, 69, 186), 640, (26, 64), 2, False),
        ],
        # Scene art: full paintings. The kampung's sky is calm ~21-52 % high right of the
        # palm (~40-94 % wide); the night veranda the same.
        'scenes': [
            # the cream paper is the page's own: lifted out, so the page's texture shows through
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.05, 0.03, 0.05, 0.03), (252, 247, 228)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.04, 0.05, 0.04)),
        ],
        # kembang kelapa, tehyan, roti buaya, sirih dare (the tray's corner reaches into its quarter)
        'clear': {'prop-4': [(0, 0, 0.05, 1)]},
        'props': ('props-sheet.jpg', (34, 74, 195), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # painted 2 across x 3 down, on a flat key to the bottom edge
        'sprites': ('petals-sheet.jpg', (35, 70, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'sprites_grid': (3, 2),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (252, 246, 228),
        # Opening art (prompts/openings/PROMPT-BETAWI-OPENING.md): jade jalusi doors (a cream
        # band above and strips at the sides: cropped; the kembang kelapa garland crosses the
        # gap, cut where it is thinnest), a brass gigi-balang plate, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (39, 102, 169), (26, 64), 2, (0.40, 0.60), (0.026, 0.039, 0.975, 1)),
            'seal': ('opening-seal.jpg', (57, 93, 166), 512, (26, 64), 2),
            # repainted straight on the cobalt (the first, scatter-sheet-v1, sat on a cream square)
            'scatter': ('scatter-sheet.jpg', (40, 78, 189), 256, (26, 64), 2),
        },
    },
    'arch': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only arch
        'figures': [('', 'figures.jpg', (41, 73, 185), 900), ('-hijab', 'figures-hijab.jpg', (42, 74, 178), 900)],
        # Cut-outs on cobalt (~#2346BA delivered); sand, olive, terracotta and charcoal have
        # no blues -> despill, and edge_fill for the fine olive line work.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: one arch whose rim runs the full height. The arch top and its sprig end
        # ~36 %, the sill and vase start ~76 %. Between them the pack's CSS repeats hero-mid,
        # a slice of plain rim and plaster (~50-56 %), so the arch stays whole at any height.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.4, 'bottom', 0.04, 1080),
            ('hero-mid', 'hero.jpg', 0.5, 0.56, 'none', 0, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.04, 1080),
        ],
        'keyed': [
            ('photo-ring', 'photo-ring.jpg', (31, 70, 186), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (36, 74, 190), 720, (26, 64), 2, False),
            # Prompt 8: the colonnade from ~55 % (cypresses from ~41 %) to the bottom edge,
            # the near olive branches run down both sides, ~5-90 %.
            # kept down to ~80 %: below that is the colonnade's floor, hidden by the sill
            ('parallax-back', 'parallax-back.jpg', (35, 69, 186), 1080, (26, 64), 2, False, (0, 0.39, 1, 0.8)),
            ('parallax-front', 'parallax-front.jpg', (36, 68, 184), 1080, (26, 64), 2, False),
            # Section art (prompts/sections): the spray fills ~53 % of the width, the
            # garland ~36-65 % of the height, the corner the top-left half.
            ('section-edge', 'section-edge.jpg', (36, 72, 192), 720, (26, 64), 2, False, (0, 0.06, 0.58, 0.95)),
            ('section-garland', 'section-garland.jpg', (32, 70, 188), 1200, (26, 64), 2, False, (0, 0.31, 1, 0.69)),
            ('monogram-wreath', 'monogram-wreath.jpg', (31, 69, 187), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 72, 182), 360, (26, 64), 2, False, (0, 0, 0.54, 0.54)),
            # Scene art (prompts/scenes): a veil on a plaster plinth, a bow tie and folded linen on another.
            ('attire-bride', 'attire-bride.jpg', (32, 66, 189), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (36, 63, 203), 640, (26, 64), 2, False),
        ],
        # Scene art: full paintings, both calm inside the arch: the sunlit arcade
        # ~12-86 % wide, 30-64 % high; the candlelit arch ~18-84 %, 20-76 %.
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.04, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.05, 0.05, 0.05)),
        ],
        # bud vase, rings, envelope, candle
        'props': ('props-sheet.jpg', (36, 63, 202), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (36, 73, 191), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'sprites_grid': (3, 2),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (243, 237, 225),
        # Opening art (prompts/openings/PROMPT-ARCH-OPENING.md): the plaster arch split in two
        # (a gate, solid; gap ~47-52 %), a terracotta disc, nine pieces; all on cobalt.
        'opening': {
            'curtain': ('opening-curtain.jpg', (81, 118, 172), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (65, 102, 170), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (64, 112, 199), 256, (26, 64), 2),
        },
    },
    'lineart': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only lineart
        'figures': [('', 'figures.jpg', (43, 75, 185), 900), ('-hijab', 'figures-hijab.jpg', (44, 76, 179), 900)],
        # Cut-outs on cobalt (~#2448BE delivered, flat to the bottom edge); graphite, white,
        # sage and ochre have no blues -> despill, and edge_fill for the fine graphite line.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: a lily stem across a sage swatch ~6-27 %, eucalyptus, a lily and petals
        # ~77-97 %; between them plain paper, the same as the page, so no middle slice.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.31, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.73, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # the double-line rectangle: inner line ~x 18-80.5 %, y 17-82 %
            ('photo-ring', 'photo-ring.jpg', (37, 75, 194), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (36, 72, 192), 720, (26, 64), 2, False),
            # Prompt 8: the field of stems from ~50 % down; its lower part is a solid sage
            # wall, so only the top outline and the first stems are kept (~48-84 %).
            ('parallax-back', 'parallax-back.jpg', (35, 74, 193), 1080, (26, 64), 2, False, (0, 0.47, 1, 0.84)),
            ('parallax-front', 'parallax-front.jpg', (36, 76, 195), 1080, (26, 64), 2, False),
            # Section art: the spray ~5-70 % wide, 17-86 % high; the garland ~31-67 % high;
            # the eucalyptus L in the top-left ~56 %.
            ('section-edge', 'section-edge.jpg', (41, 72, 181), 720, (26, 64), 2, False, (0, 0.12, 0.76, 0.91)),
            ('section-garland', 'section-garland.jpg', (39, 72, 185), 1200, (26, 64), 2, False, (0, 0.27, 1, 0.71)),
            ('monogram-wreath', 'monogram-wreath.jpg', (41, 74, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 72, 184), 360, (26, 64), 2, False, (0, 0, 0.62, 0.62)),
        ],
        # Scene art: the eucalyptus arc over a lily field (calm ~27-73 % wide, 19-46 % high);
        # the stems in white on graphite at night (calm ~10-90 %, 32-66 %).
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.04, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.05, 0.05, 0.05)),
        ],
        # rings on a lily stem, sketchbook, parcel, ink bottle and card
        'props': ('props-sheet.jpg', (36, 73, 195), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # three rows of 3, 1 and 3: two petals and a bud, then four eucalyptus leaves
        'sprites': ('petals-sheet.jpg', (35, 71, 193), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2, 2), False),
        'sprites_grid': (3, 3),
        # The painted texture came almost flat (std ~0.3): a code-made paper grain instead.
        'texture_synth': {'size': 512, 'rgb': (249, 249, 243), 'grain': 1.3, 'weave': 0, 'mottle': 0.6},
        # Opening art (prompts/openings/PROMPT-LINEART-OPENING.md), on cobalt: two panels of
        # paper drawn in ink (a gate; deckled inner edges), an embossed paper medallion, nine
        # pieces drawn on torn paper.
        'opening': {
            'curtain': ('opening-curtain.jpg', (35, 71, 186), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (35, 74, 193), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (34, 71, 190), 256, (26, 64), 2),
        },
    },
    'pinisi': {
        'figures': [('', 'figures.jpg', (197, 40, 129), 900), ('-hijab', 'figures-hijab.jpg', (190, 41, 123), 900)],
        # Pinisi Nila (prompts/assets/to-do/PROMPT-PINISI-ASSETS.md): sea blue and silver, so every
        # cut-out is on magenta (#D01C8B asked, ~#C3227F delivered); each piece keys off its own
        # measured colour, with the magenta despill in the soft edge only (as dayak), and then
        # demagenta over every piece: the palette has no pinks, and the key tinted the fine detail.
        # The first chat swapped Prompts 1 and 3: cover-bg-portrait is the sabbe band and the
        # pinisi on the sea (the cover brief), hero the close sails and the shore (the hero brief).
        'despill': 'magenta',
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        'demagenta': True,
        # hero.jpg: the close sails ~0-30 %; a pandan spray at the right edge ~52-72 % (dropped
        # between the bands); the sea and shore from ~76 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.34, 'bottom', 0.22, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.24, 1080),
        ],
        'keyed': [
            # the clipped-corner sabbe frame; opening ~x 26-74 %, y 17-83 %
            ('photo-ring', 'photo-ring.jpg', (197, 41, 128), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (195, 30, 130), 720, (26, 64), 2, False),
            # depth: the far sea and islands from ~66 % down; near pandan and tanjung at both edges
            ('parallax-back', 'parallax-back.jpg', (193, 30, 129), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (194, 33, 129), 1080, (26, 64), 2, False),
            # section art: a sabbe band with tanjung (~2-62 % wide), a tanjung garland (~37-62 %
            # high), the rope-and-pandan wreath, a small sabbe L
            ('section-edge', 'section-edge.jpg', (197, 37, 126), 720, (26, 64), 2, False, (0, 0, 0.64, 1)),
            ('section-garland', 'section-garland.jpg', (196, 38, 127), 1200, (26, 64), 2, False, (0, 0.33, 1, 0.65)),
            ('monogram-wreath', 'monogram-wreath.jpg', (196, 43, 128), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (199, 34, 128), 360, (26, 64), 2, False, (0, 0, 0.6, 0.63)),
        ],
        # scene art: a calm sea with a far pinisi (calm water ~22-78 % wide, 30-58 % high) and the
        # cover's sea at night (calm ~16-84 %, 24-66 %)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.06, 0.05, 0.08, 0.05)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.06, 0.04, 0.05, 0.04)),
        ],
        # a pinisi model / folded sabbe with cowries and pearls / a pandan-woven gift box / a silver kettle
        'props': ('props-sheet.jpg', (193, 32, 132), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_demagenta': True,
        'sprites': ('petals-sheet.jpg', (195, 39, 136), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (42, 74, 103),   # the paintings' silk, lighter than the tile Gemini painted
        # Opening art (prompts/openings/to-do/PROMPT-PINISI-OPENING.md), delivered with the
        # sections: two pearl sails, a silver rope ring, nine pieces (white grid lines painted
        # between the cells: inset).
        'opening': {
            'curtain': ('opening-curtain.jpg', (197, 32, 127), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (187, 39, 126), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (194, 24, 130), 256, (26, 64), 2),
            'scatter_inset': 0.04,
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True,
        },
    },
    'melayu': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only melayu
        'figures': [('', 'figures.jpg', (41, 74, 183), 900), ('-hijab', 'figures-hijab.jpg', (42, 74, 177), 900)],
        # Tepak Kuning (prompts/assets/PROMPT-MELAYU-ASSETS.md): butter-ivory paper, royal-yellow
        # satin, deep green tekat velvet and gold; cut-outs on cobalt (~#2244BB delivered), and the
        # palette has no blues -> despill, with edge_fill for the tassel fringe and gold thread.
        # Gemini lettered the cover ("TOP", "CENTRE") and the hero ("TOP BAND", ...): painted out
        # (cover-bg-portrait-raw.jpg, hero-raw.jpg are the deliveries). Alternatives kept unused:
        # scene-interlude-v1..v3, opening-curtain-v2.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the valance and its tassels ~0-30 %; the pahar of bunga telur and the runner
        # from ~73 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.33, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.71, 1.0, 'top', 0.24, 1080),
        ],
        'keyed': [
            # the green tekat oval; its opening ~x 27-74 %, y 22-75 %
            ('photo-ring', 'photo-ring.jpg', (42, 75, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (33, 69, 187), 720, (26, 64), 2, False),
            # depth: the far kampung from ~62 % down (key between the stilts); near kenanga at both edges
            ('parallax-back', 'parallax-back.jpg', (34, 70, 193), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 79, 181), 1080, (26, 64), 2, False),
            # section art: the tabir with kenanga and melur strands (~0-75 % wide), a melur garland
            # (~39-74 % high), the tekat wreath, a fine gold-thread L
            ('section-edge', 'section-edge.jpg', (38, 72, 182), 720, (26, 64), 2, False, (0, 0, 0.78, 1)),
            ('section-garland', 'section-garland.jpg', (39, 72, 181), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.77)),
            ('monogram-wreath', 'monogram-wreath.jpg', (41, 73, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (35, 74, 184), 360, (26, 64), 2, False, (0, 0, 0.62, 0.64)),
            # attire as objects: the bride's gold headpiece on a tekat cushion; the groom's tanjak
            ('attire-bride', 'attire-bride.jpg', (32, 68, 188), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (34, 70, 180), 640, (26, 64), 2, False),
        ],
        # the far kampung came pale blue-white: warmed to the paper, darker for depth
        'warm': {'parallax-back': (250, 232, 196)},
        # scene art: the veranda over the river (calm paper and water in the middle) and the
        # pelaminan at night on deep green
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.02, 0.03, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # tepak sirih on tekat / tepak with cembul cups / a songket gift on a pahar / bunga telur
        'props': ('props-sheet.jpg', (29, 68, 189), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (36, 76, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (246, 237, 208),   # the paintings' paper (#F6EDD0)
        # Opening art (prompts/openings/PROMPT-MELAYU-OPENING.md): the yellow tabir in two panels
        # with green tekat borders (a clear gap), a brass plate with a green velvet centre, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (32, 67, 179), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (32, 68, 186), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (33, 73, 194), 256, (26, 64), 2),
        },
    },
    'meadow': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only meadow
        'figures': [('', 'figures.jpg', (42, 74, 183), 900), ('-hijab', 'figures-hijab.jpg', (43, 75, 177), 900)],
        # Padang Kosmos (prompts/assets/PROMPT-MEADOW-ASSETS.md): a cosmos field at golden hour on
        # warm cream; cut-outs on cobalt (~#2246C0 delivered), and the palette has no blues ->
        # despill, with edge_fill for the feathery leaves and grasses.
        # corner-tl-raw.jpg came with a cream paper wedge behind the stems: flattened to the key
        # (corner-tl.jpg). photo-ring-v1.jpg had cream outside the wreath: repainted.
        # closing-scene-raw.jpg: the calm night came as a flat dark block with a hard edge under the
        # hills; closing-scene.jpg fades the hills into it as dusk mist.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the clouds ~0-20 %; the cosmos field from ~76 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.25, 'bottom', 0.22, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.26, 1080),
        ],
        'keyed': [
            # the open cosmos oval; its opening ~x 27-74 %, y 20-75 %
            ('photo-ring', 'photo-ring.jpg', (33, 72, 193), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (34, 70, 192), 720, (26, 64), 2, False),
            # depth: the far hills and meadow, inside a cream border (cropped); near cosmos at both edges
            ('parallax-back', 'parallax-back.jpg', (27, 66, 189), 1080, (26, 64), 2, False, (0.035, 0.6, 0.965, 0.975)),
            ('parallax-front', 'parallax-front.jpg', (33, 72, 191), 1080, (26, 64), 2, False),
            # section art: tall cosmos stems from the left (~0-73 % wide), a cosmos garland (~31-69 %
            # high), the cosmos wreath, a grass-and-cosmos L
            ('section-edge', 'section-edge.jpg', (35, 76, 190), 720, (26, 64), 2, False, (0, 0, 0.78, 1)),
            ('section-garland', 'section-garland.jpg', (35, 71, 190), 1200, (26, 64), 2, False, (0, 0.28, 1, 0.72)),
            ('monogram-wreath', 'monogram-wreath.jpg', (40, 76, 191), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (35, 71, 185), 360, (26, 64), 2, False, (0, 0, 0.62, 0.66)),
        ],
        # scene art: the path into the meadow at golden hour, and the meadow at dusk with fireflies
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a cosmos bouquet / rings on a white cosmos / a hatbox gift with a cosmos / a sealed envelope
        # the bouquet's stem tips cross into the gift's quarter (its top 6 %): cleared
        'clear': {'prop-3': [(0.44, 0, 0.62, 0.08)]},
        'props': ('props-sheet.jpg', (43, 77, 187), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # nine pieces (3 x 3, not the 3 x 2 asked): petals, a small cosmos, a seed tuft, leaves
        'sprites': ('petals-sheet.jpg', (36, 72, 194), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2, 2, 2, 2), False),
        'sprites_grid': (3, 3),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (251, 245, 236),   # the brief's paper (#FBF5EC)
        # Opening art (prompts/openings/PROMPT-MEADOW-OPENING.md): two walls of cosmos and grasses
        # with a gap, a woven straw disc with a sage centre, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (33, 82, 186), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (36, 70, 193), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (34, 72, 197), 256, (26, 64), 2),
        },
    },
    'lotus': {
        # Teratai Biru (prompts/assets/PROMPT-LOTUS-ASSETS.md): a still water-lily pond at dawn, blue and
        # white water lilies, pink lotus buds, lily pads, mist and dragonflies on cool pearl paper; cut-outs
        # on orange (#F08A00 asked, ~#EB8A08 delivered): the palette has blue (cobalt's despill would grey
        # the lilies) and pink (magenta's would eat the buds). No despill; edge_fill recolours soft edges.
        # Fixed from the deliveries (the -raw.jpg files): the sprites and the berhijab couple came as
        # white-outlined stickers; the key was grown over the band up to the pieces' ink line, and the
        # band's thin outer seam dropped. figures-v1 / figures-hijab-v1 (and -alt, -v2) are earlier takes
        # with the couple standing too close.
        'figures': [('', 'figures.jpg', (234, 139, 13), 900, {'edge_fill': False}),
                    ('-hijab', 'figures-hijab.jpg', (236, 138, 9), 900, {'edge_fill': False})],   # skin leans orange
        'edge_fill': True,
        # the lily stamens are pale lemon and the buds blush pink, both leaning toward the key's hue:
        # the lean fade starts late (the default faded the stamens out and left the pink see-through)
        'spill': (70, 40),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the dawn clouds and two dragonflies ~0-25 %; the pond's edge rises from ~68 % (a bud
        # and reeds at the corners), the water from ~76 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.28, 'bottom', 0.22, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.24, 1080),
        ],
        'keyed': [
            # the lily-pad oval with reeds, lilies below and a lotus leaf above; opening ~x 18-82 %, y 20-75 %
            ('photo-ring', 'photo-ring.jpg', (237, 138, 8), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (235, 137, 7), 720, (26, 64), 2, False),
            # depth: the far shore of reeds and trees over still water from ~65 %; near lotus at both edges
            ('parallax-back', 'parallax-back.jpg', (234, 136, 6), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (235, 138, 5), 1080, (26, 64), 2, False),
            # section art: lotus leaves, buds and lilies from the left (~1-82 % wide), a lily-pad garland
            # with a lily at its centre (~37-60 % high), the lily-pad wreath, a reed-and-pad L
            ('section-edge', 'section-edge.jpg', (233, 134, 5), 720, (26, 64), 2, False, (0, 0, 0.84, 1)),
            ('section-garland', 'section-garland.jpg', (233, 134, 5), 1200, (26, 64), 2, False, (0, 0.33, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (235, 138, 6), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (232, 135, 5), 360, (26, 64), 2, False, (0, 0, 0.62, 0.69)),
        ],
        # scene art: the pond from the end of the jetty in the morning mist; the cover's pond at night,
        # lanterns on the jetty posts and fireflies
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a woven basket of lilies / rings on a lily pad / a gift wrapped in pale blue cloth / a sealed envelope
        'props': ('props-sheet.jpg', (232, 137, 9), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # white, blue and lotus petals / a lily pad, a blue bud, a dragonfly
        'sprites': ('petals-sheet.jpg', (235, 140, 14), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (243, 245, 241),   # the brief's pearl paper #F3F5F1
        # Opening (prompts/openings/PROMPT-LOTUS-OPENING.md): two walls of lotus leaves, lilies and reeds,
        # the gap ~43-57 %; a ring of lily pads round a deep pond-teal centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (240, 139, 9), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (235, 138, 8), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (233, 135, 2), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True, 'spill': (70, 40),
        },
    },
    'citrus': {
        # Bunga Limau (prompts/assets/PROMPT-CITRUS-ASSETS.md): orange blossom on its glossy dark branches with
        # limes, lemons and a few kumquats at bright midday, a sunlit linen table with a white fruit bowl, on
        # warm cream paper. Cut-outs on cobalt (~#2949B8 delivered); the palette has no blues -> despill, with
        # edge_fill for the fine stamens and twigs.
        # Fixed from the deliveries (the -raw.jpg files): petals-sheet-raw.jpg came as stickers, each piece in
        # a white or pale-green band; design/packs/citrus/destick.py grows the key over the band up to the
        # painted edge (the lime's band is trimmed by its width), and the open blossom, as bright as its band,
        # is the scatter sheet's clean blossom instead. scene-interlude-raw.jpg came inside a cream margin
        # (cropped). parallax-front-raw.jpg painted its sprigs ~52 % into the picture from the left and from
        # 58 % on the right: parallax-front.jpg slides the halves out by 30 % and 24 % of the width.
        'figures': [('', 'figures.jpg', (40, 73, 181), 900), ('-hijab', 'figures-hijab.jpg', (42, 74, 176), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the slender branch with blossom, limes and lemons ~0-21 %; the row of fruit and blossom
        # on a strip of linen from ~72 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.25, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.69, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            # the oval of citrus branches, blossom and fruit gathered below; opening ~x 13-87 %, y 17-72 %
            ('photo-ring', 'photo-ring.jpg', (43, 75, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (39, 73, 187), 720, (26, 64), 2, False, (0.03, 0.02, 1, 1)),
            # depth: the far orchard of clipped citrus crowns from ~64 %; near sprigs at both edges
            ('parallax-back', 'parallax-back.jpg', (36, 69, 180), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (40, 71, 183), 1080, (26, 64), 2, False),
            # section art: a flowering bough from the left (~0-73 % wide), a leafy garland with blossom and a
            # lemon (~37-61 % high), the citrus wreath, a sprig L
            ('section-edge', 'section-edge.jpg', (40, 73, 182), 720, (26, 64), 2, False, (0, 0, 0.76, 1)),
            ('section-garland', 'section-garland.jpg', (38, 73, 179), 1200, (26, 64), 2, False, (0, 0.34, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (40, 75, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 75, 186), 360, (26, 64), 2, False, (0.03, 0.04, 0.62, 0.66)),
        ],
        # scene art: an orchard of citrus trees in sun under a bough of blossom; the cover's table at night,
        # lanterns among the leaves
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a bowl of lemons and limes / two rings on a citrus leaf / a gift tied with ivory ribbon / an envelope
        # with a green seal
        'props': ('props-sheet.jpg', (37, 70, 184), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # an open blossom, a curled petal, a bud / a leaf, a petal, a lime
        'sprites': ('petals-sheet.jpg', (41, 73, 184), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (249, 247, 235),   # the paintings' sunlit cream
        # Opening (prompts/openings/PROMPT-CITRUS-OPENING.md): two curtains of low citrus boughs heavy with
        # lemons, limes and blossom, the gap ~43-56 %; a deep-green glazed dish ringed with leaves; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 74, 180), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 72, 186), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 73, 180), 256, (26, 64), 2),
        },
    },
    'edelweiss': {
        # Edelweis Abadi (prompts/assets/PROMPT-EDELWEISS-ASSETS.md): Javanese edelweiss growing wild on a high
        # slope at dawn, cantigi with crimson young leaves, mountain grasses and lichen-grey rocks above a sea of
        # clouds, the far ridges in slate haze, on silver-white paper. Never picked: no bouquet, vase or cut
        # wreath. Cut-outs on cobalt (~#2848B6 delivered); the keyed pieces have no blue (the slate ridges are
        # only in the opaque paintings) -> despill, with edge_fill for the grass awns and felted leaves.
        # Fixed from the deliveries (the -raw.jpg files): the sprites came as white-banded stickers; their six
        # kinds are taken from the clean scatter sheet instead (design/packs/edelweiss/petals-from-scatter.py).
        # photo-ring-raw.jpg grew its edelweiss on a rock inside the oval, over the photo: ring-foot.py moves it
        # below the oval and redraws the line it hid. parallax-front-raw.jpg reached ~42 % in from the left and
        # from 62 % on the right: its halves slide out by 27 % and 22 %. scene-interlude-raw.jpg came with pale
        # margins top and bottom (cropped). The phone cover put the ridges and the cloud sea high (to ~40 %),
        # not low as asked: the text sits on the pale clouds and the sky below them.
        'figures': [('', 'figures.jpg', (39, 73, 181), 900), ('-hijab', 'figures-hijab.jpg', (42, 75, 180), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the band of dawn clouds ~0-19 %; rocks, cantigi and edelweiss from ~69 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.24, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            # the silver oval with cantigi and grasses, the edelweiss on its rock below; the oval's inside
            # ~x 14-86 %, y 8-71 % of the moved canvas
            ('photo-ring', 'photo-ring.jpg', (40, 75, 181), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (39, 73, 181), 720, (26, 64), 2, False, (0.02, 0.02, 1, 1)),
            # depth: the far cloud sea and ridges from ~62 %; near edelweiss and cantigi at both edges
            ('parallax-back', 'parallax-back.jpg', (36, 69, 176), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (35, 71, 185), 1080, (26, 64), 2, False),
            # section art: an edelweiss shrub from a rock at the left (~0-91 % wide), a ledge with edelweiss and
            # cantigi (~33-66 % high), the silver wreath with edelweiss on its rock, a rock-and-grass L
            ('section-edge', 'section-edge.jpg', (40, 72, 182), 720, (26, 64), 2, False, (0, 0.03, 0.93, 0.99)),
            ('section-garland', 'section-garland.jpg', (40, 73, 181), 1200, (26, 64), 2, False, (0, 0.31, 1, 0.68)),
            ('monogram-wreath', 'monogram-wreath.jpg', (40, 74, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 71, 177), 360, (26, 64), 2, False, (0.07, 0.08, 0.81, 0.72)),
        ],
        # scene art: the sea of clouds from the crest at sunrise; the cover's slope at night, lanterns and stars
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a compass / edelweiss on a rock with two rings / a gift in cloth with a grass sprig / a sealed envelope
        'props': ('props-sheet.jpg', (38, 71, 181), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a felted puff, a cantigi leaf, a grass head / a curled leaf, a dark leaf, a small fluff
        'sprites': ('petals-sheet.jpg', (39, 73, 182), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (240, 241, 235),   # the paintings' silver-white paper
        # Opening (prompts/openings/PROMPT-EDELWEISS-OPENING.md): two rock faces with edelweiss and cantigi, the
        # path between them ~43-55 % (a gate); a lichen-stone clasp with a slate centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 75, 185), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 72, 181), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 73, 182), 256, (26, 64), 2),
        },
    },
    'maluku': {
        # Pala Mutiara (prompts/assets/PROMPT-MALUKU-ASSETS.md): a Maluku wedding, Ambon and Banda: nutmeg split
        # open on its crimson mace, cloves, South Sea pearls and mother-of-pearl, the baileo under its thatch, sago
        # palms, the turquoise sea on white sand, a cloth in deep-red checks; warm pearl-white paper. Cut-outs on
        # cobalt (~#2848B6 delivered). The turquoise sea is only in the opaque paintings and the far shore
        # (parallax-back), whose pale aqua sits far enough from the key; the rest has no blue -> despill.
        # Fixed from the deliveries (the -raw.jpg files): parallax-front-raw.jpg reached ~35 % in from each side:
        # its halves slide out by 14 %. The mid-page scene (scene-interlude, C1) hasn't been painted yet.
        'figures': [('', 'figures.jpg', (40, 73, 181), 900), ('-hijab', 'figures-hijab.jpg', (42, 74, 178), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the nutmeg garland and pearl swags ~0-21 %; palms, the sea and the sand from ~69 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.25, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            # the mother-of-pearl oval edged with pearls, nutmeg and cloves at the foot; opening ~x 17-82 %, y 17-78 %
            ('photo-ring', 'photo-ring.jpg', (40, 73, 183), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (42, 74, 185), 720, (26, 64), 2, False, (0.03, 0.03, 1, 1)),
            # depth: the far green islands and the white beach from ~76 %; near nutmeg and sago fronds at the edges
            ('parallax-back', 'parallax-back.jpg', (38, 70, 183), 1080, (26, 64), 2, False, (0, 0.72, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (42, 75, 182), 1080, (26, 64), 2, False),
            # section art: a nutmeg bough with a pearl strand from the left (the palm fronds at its foot on the
            # right cropped), a pearl-and-nutmeg garland (~39-60 % high), the nutmeg wreath with pearls, a pearl L
            ('section-edge', 'section-edge.jpg', (40, 72, 180), 720, (26, 64), 2, False, (0, 0, 0.62, 1)),
            ('section-garland', 'section-garland.jpg', (38, 70, 176), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.63)),
            ('monogram-wreath', 'monogram-wreath.jpg', (38, 73, 180), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 69, 174), 360, (26, 64), 2, False),
            # attire as objects: the bride's kebaya, kain salele, gold pins and pearls on a low stand; the groom's
            # baju cele with its sash and a white shirt, folded (no weapon)
            ('attire-bride', 'attire-bride.jpg', (40, 73, 181), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (40, 73, 181), 640, (26, 64), 2, False),
        ],
        # scene art: the cover's shore at night, lamps along the sand under the nutmeg canopy
        'scenes': [
            # the mid-page scene (C1, 7 December 2026, the repaint): the baileo at the left edge, palms at the right,
            # the sea and islands below, nutmeg and cloves at the foot; the sky above them calm (~6-94 %, 3-34 %).
            # The first C1 (scene-interlude-v1-house-in-calm.jpg) put the baileo and palms in the calm.
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a clay pitcher and cups with spices / an oyster with a pearl / a gift in checked cloth / a tied scroll
        'props': ('props-sheet.jpg', (38, 71, 184), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a nutmeg leaf, a nutmeg flower, cloves / a twist of mace, a pearl, a clove flower
        'sprites': ('petals-sheet.jpg', (41, 74, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        # the painted paper (texture.jpg, kept) has long brown fibres that read as pink blotches behind text:
        # a generated pearl-white paper instead
        'texture_synth': {'size': 512, 'rgb': (242, 238, 229), 'grain': 1.1, 'weave': 0, 'mottle': 0.5},
        # Opening (prompts/openings/PROMPT-MALUKU-OPENING.md): two walls of gaba-gaba, sago-frond stalks lashed in
        # rows with nutmeg above and pearl strands, the gap ~42-58 % (a gate); a pearl-ringed mother-of-pearl clasp
        # with a deep-red centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (48, 76, 186), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 70, 181), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 74, 178), 256, (26, 64), 2),
        },
    },
    'minahasa': {
        # Bentenan Merah (prompts/assets/PROMPT-MINAHASA-ASSETS.md): a Minahasa wedding in the North Sulawesi
        # highlands: kain bentenan (hexagon nets, star-flower lattices, stripes, stepped zigzags) in deep red,
        # ochre and black, cloves, cempaka and ylang, the Woloan house on posts with its two stairs, Lake
        # Tondano in mist and a far volcano, on pale mist-ivory paper. Cut-outs on cobalt (~#2849B6
        # delivered); no blue in the art -> despill.
        # Fixed from the deliveries (design/packs/minahasa/fix-masters.py; originals as -raw.jpg): the clasp
        # came over a paler cobalt ground band across its lower fifth (set to the key); the groom's attire came
        # as a white-banded sticker (the key grown over the band); the sprites came as stickers, so their six
        # kinds are laid out from the clean scatter sheet. parallax-front-raw.jpg reached ~38 % in from each
        # side: its halves slide out by 20 %. No texture was delivered: it is generated.
        'figures': [('', 'figures.jpg', (44, 78, 183), 900), ('-hijab', 'figures-hijab.jpg', (45, 79, 179), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the bentenan band with its zigzag edge and the clove sprays ~0-30 %; cempaka, ylang and
        # cloves before the misty lake from ~69 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.33, 'bottom', 0.12, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.22, 1080),
        ],
        'keyed': [
            # the bentenan oval with cempaka at the top and cloves at the foot; opening ~x 20-80 %, y 17-83 %
            ('photo-ring', 'photo-ring.jpg', (41, 75, 180), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (40, 73, 185), 720, (26, 64), 2, False, (0.05, 0.05, 1, 1)),
            # depth: the far volcano, the lakeside village and the water from ~69 %; near cloves and cempaka
            ('parallax-back', 'parallax-back.jpg', (39, 71, 180), 1080, (26, 64), 2, False, (0, 0.66, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (40, 74, 182), 1080, (26, 64), 2, False),
            # section art: a hanging length of bentenan with cempaka, ylang and cloves from the left; a woven
            # band with flowers (~40-62 % high); the bentenan wreath; a bentenan L
            ('section-edge', 'section-edge.jpg', (41, 75, 182), 720, (26, 64), 2, False, (0, 0, 0.64, 0.9)),
            ('section-garland', 'section-garland.jpg', (40, 71, 180), 1200, (26, 64), 2, False, (0, 0.37, 1, 0.65)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 73, 180), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 71, 178), 360, (26, 64), 2, False, (0.02, 0.02, 0.54, 0.56)),
            # attire as objects: the bride's white lace kebaya and gown, a gold crown of flowers, pearls and a
            # red cloth on a low stand; the groom's black jacket with gold embroidery, a bentenan sash and a
            # twisted red-and-black headband on the same stand (no weapon)
            ('attire-bride', 'attire-bride.jpg', (37, 72, 173), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (40, 74, 181), 640, (26, 64), 2, False),
        ],
        # scene art: the Woloan house by the lake under the volcano in morning mist; the cover at night, the
        # house lit and lamps by the water
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a basket of clove buds with a cempaka / a model of the house with its two stairs / a gift in bentenan
        # tied with black cord / a tan envelope tied with a bentenan ribbon and a kenanga
        'props': ('props-sheet.jpg', (41, 75, 188), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a cempaka, a petal, ylang / cloves, a leaf, a bentenan square
        'sprites': ('petals-sheet.jpg', (39, 69, 179), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture_synth': {'size': 512, 'rgb': (233, 229, 218), 'grain': 1.1, 'weave': 0, 'mottle': 0.5},
        # Opening (prompts/openings/PROMPT-MINAHASA-OPENING.md): the house's double door of carved wood with
        # bentenan panels and rattan, the gap ~46-54 % (doors); a wooden bowl clasp ringed with bentenan, a dark
        # centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (41, 66, 182), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (39, 74, 189), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 72, 181), 256, (26, 64), 2),
        },
    },
    'papercut': {
        # Kertas Lapis (prompts/assets/PROMPT-PAPERCUT-ASSETS.md): a modern landscape of layered cut card, rolling
        # hills stacked from pale sand to deep sage, slim branches with almond leaves, two-layer five-petal flowers
        # with rosewood centres, flat-based paper clouds, soft warm shadows between the layers; warm off-white
        # card. No adat, no religion. Cut-outs on cobalt (~#2748B6 delivered); no blue in the art -> despill.
        # Fixed from the deliveries: scene-interlude-raw.jpg ended in a hard strip of plain paper below the hills
        # (~92 %) and a faint line near the top: cropped to 3.5-92 % and faded at the foot. section-edge came with
        # a faint backing-strip line down its left edge (~7 %): cropped off. The gate panels sit in a thin cobalt
        # margin: cropped to the panels. parallax-front-raw.jpg reached ~40 % in from the left, over the photo:
        # its halves slide out by 16 % (design/packs/papercut/fix-masters.py).
        'figures': [('', 'figures.jpg', (42, 74, 180), 900), ('-hijab', 'figures-hijab.jpg', (43, 75, 175), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: clouds, a level stem with leaves and flowers ~0-26 %; the stacked hills from ~64 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.3, 'bottom', 0.14, 1080),
            ('hero-bottom', 'hero.jpg', 0.62, 1.0, 'top', 0.12, 1080),
        ],
        'keyed': [
            # three stacked oval rings (sage, blush, off-white) with flowers top right and bottom left;
            # opening ~x 22-79 %, y 21-80 %
            ('photo-ring', 'photo-ring.jpg', (38, 70, 179), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (40, 72, 183), 720, (26, 64), 2, False),
            # depth: two far pale hill sheets from ~52 %; near sprigs at both edges (the middle ~40-70 % empty)
            ('parallax-back', 'parallax-back.jpg', (39, 72, 180), 1080, (26, 64), 2, False, (0, 0.5, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (36, 70, 181), 1080, (26, 64), 2, False),
            # section art: a flowering branch rising from the lower left, a level leafy garland (~38-64 % high),
            # a leafy wreath on a taupe card ring with blush flowers, a sprig L for cards (~8-55 %)
            ('section-edge', 'section-edge.jpg', (41, 72, 178), 720, (26, 64), 2, False, (0.09, 0, 0.64, 0.93)),
            ('section-garland', 'section-garland.jpg', (37, 70, 191), 1200, (26, 64), 2, False, (0, 0.35, 1, 0.67)),
            ('monogram-wreath', 'monogram-wreath.jpg', (38, 72, 180), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (35, 71, 186), 360, (26, 64), 2, False, (0.06, 0.07, 0.57, 0.57)),
        ],
        # scene art: a paper valley in layers with a sand path winding to far hills and four small round trees
        # (calm sky ~22-46 %); the cover's diorama at nightfall, the hills edged with the last warm light
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.04, 0.02, 0.1, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a posy tied with a rosewood ribbon / two paper trees on a round hill / a blush gift with an off-white
        # ribbon and a leaf / an envelope with a paper flower
        'props': ('props-sheet.jpg', (40, 73, 180), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a flower, a petal, a veined leaf / a deep leaf, a white flower, a sprig
        'sprites': ('petals-sheet.jpg', (42, 74, 185), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        # card is more even than any painted paper: a generated off-white card (the delivered texture.jpg is kept)
        'texture_synth': {'size': 512, 'rgb': (242, 238, 229), 'grain': 1.0, 'weave': 0, 'mottle': 0.4},
        # Opening (prompts/openings/PROMPT-PAPERCUT-OPENING.md): two thick panels of stacked card, one blush sky and
        # landscape cut across both, the gap ~47-52 % (a gate); a paper rosette with an off-white centre; nine
        # pieces (flowers, leaves, a petal, berries, a cloud).
        'opening': {
            'curtain': ('opening-curtain.jpg', (39, 71, 182), (26, 64), 2, (0.40, 0.60), (0.05, 0.056, 0.951, 0.943)),
            'seal': ('opening-seal.jpg', (39, 72, 181), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 74, 182), 256, (26, 64), 2),
        },
    },
    'bougainvillea': {
        # Bugenvil Kapur (prompts/assets/PROMPT-BOUGAINVILLEA-ASSETS.md): bougainvillea in afternoon bloom spilling over
        # a whitewashed lime-plaster wall, papery magenta, pink, white and coral bracts on arching canes, a pale
        # limestone ledge with fallen bracts; gouache and watercolour. No adat, no religion. Cut-outs on cobalt
        # (~#2949B4 delivered); the palette has no blue -> despill.
        # Fixed from the deliveries: figures-hijab came back as a white-outlined half-length sticker in another
        # dress (kept as figures-hijab-v1-sticker.jpg, F2 waits for a repaint); parallax-front's right canes hung
        # over the photo: slid out (design/packs/bougainvillea/fix-masters.py); section-edge has a pale backing
        # strip down its left ~9 %: cropped off.
        'figures': [('', 'figures.jpg', (42, 73, 180), 900),
                    ('-hijab', 'figures-hijab.jpg', (42, 75, 190), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the cascade over the wall top ~0-38 %; the ledge with fallen bracts from ~82 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.41, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.77, 1.0, 'top', 0.14, 1080),
        ],
        'keyed': [
            # a woven cane oval with bougainvillea top left and bottom right; opening ~x 18-80 %, y 14-84 %
            ('photo-ring', 'photo-ring.jpg', (40, 73, 177), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 71, 180), 720, (26, 64), 2, False),
            # depth: the far wall with a low bougainvillea hedge and two soft trees from ~60 %; near canes at the edges
            ('parallax-back', 'parallax-back.jpg', (41, 72, 178), 1080, (26, 64), 2, False, (0, 0.55, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (41, 71, 179), 1080, (26, 64), 2, False),
            # section art: a cascade from the upper left, a level garland of bracts, a cane wreath, a sprig L
            ('section-edge', 'section-edge.jpg', (44, 73, 181), 720, (26, 64), 2, False, (0.1, 0, 1, 0.9)),
            ('section-garland', 'section-garland.jpg', (41, 74, 180), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.7)),
            ('monogram-wreath', 'monogram-wreath.jpg', (41, 72, 179), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (40, 73, 180), 360, (26, 64), 2, False, (0.03, 0.03, 0.6, 0.57)),
        ],
        # scene art: a walled garden lane under bougainvillea, the far white wall calm ~30-95 % wide, 46-66 % high;
        # the wall at night, lanterns on the ledge, the cascade above (calm ~12-88 %, 20-60 %)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.02, 0.06, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a straw hat with a bougainvillea band / two gold rings on a magenta bract / a pink gift with a ribbon and
        # bracts / an envelope with a wax seal and a bract
        'props': ('props-sheet.jpg', (42, 76, 185), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a magenta bract, a pink bract cluster, a pink bract / a leaf, a white bract, a coral bract
        'sprites': ('petals-sheet.jpg', (40, 74, 182), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-BOUGAINVILLEA-OPENING.md): two hanging curtains of bougainvillea, the gap
        # ~46-54 % (a curtain); a lime-plaster plate with a wine centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (40, 72, 180), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (40, 72, 182), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 72, 182), 256, (26, 64), 2),
        },
    },
    'cyanotype': {
        # Cetak Biru (prompts/assets/PROMPT-CYANOTYPE-ASSETS.md): cyanotype sun prints of wild plants (Queen Anne's
        # lace, grasses, slim sprigs, daisies, a dandelion clock) as paper-white silhouettes in hand-brushed Prussian
        # blue, on cream cotton rag paper; a faint ochre tide line. No adat, no religion. The palette is blue, so
        # every cut-out is on magenta (#D01C8B asked, ~#C6237D delivered), keyed off its own measured colour,
        # magenta despill in the soft edge, then demagenta: the palette has no pink, red or purple.
        # Fixed from the deliveries (design/packs/cyanotype/fix-masters.py): parallax-front's lower print reached
        # over the photo (slid out); the gate's paper picked up a pink glow from the key (recoloured cream), and
        # sits under a magenta band at the top (cropped).
        'figures': [('', 'figures.jpg', (197, 39, 123), 900), ('-hijab', 'figures-hijab.jpg', (198, 37, 124), 900)],
        'despill': 'magenta',
        'demagenta': True,
        'magenta_fade': (6, 22),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the top print ~5-29 %, the bottom print ~70-96 %; the prints' own brushed edges end them
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.31, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.68, 1.0, 'top', 0.05, 1080),
        ],
        'keyed': [
            # a brushed blue oval print with daisies and lace on a pale-blue rim; opening ~x 22-78 %, y 17-83 %
            ('photo-ring', 'photo-ring.jpg', (195, 38, 125), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (199, 34, 126), 720, (26, 64), 2, False),
            # depth: a far pale meadow from ~68 %; near prints cropped at the side edges
            ('parallax-back', 'parallax-back.jpg', (197, 38, 127), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (198, 35, 123), 1080, (26, 64), 2, False),
            # section art: a tall brushed print of lace and grasses, a long brushed garland, a print wreath, a print L
            ('section-edge', 'section-edge.jpg', (198, 38, 128), 720, (26, 64), 2, False, (0.07, 0.01, 0.72, 0.99)),
            ('section-garland', 'section-garland.jpg', (198, 35, 125), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.75)),
            ('monogram-wreath', 'monogram-wreath.jpg', (200, 34, 124), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (197, 35, 123), 360, (26, 64), 2, False, (0.03, 0.03, 0.61, 0.6)),
        ],
        # scene art: a cream sheet with a print in the top right and the bottom left corners (calm ~5-95 %,
        # 34-66 %); a fully exposed deep-blue sheet with lace above and a meadow below (calm ~6-94 %, 17-65 %)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a tied posy of lace and sprigs / two crossed dandelion clocks / a blue-print gift with a cream ribbon / a
        # blue envelope tied with a cream ribbon
        'props': ('props-sheet.jpg', (192, 36, 123), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a fan-shaped petal, a lace umbel, a daisy / grass heads, a long leaf, a slim-leaved sprig
        'sprites': ('petals-sheet.jpg', (201, 37, 129), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-CYANOTYPE-OPENING.md): two printed cream sheets, the gap ~46-54 % (a gate);
        # a round cream tag with a blue print ring as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (198, 35, 124), (26, 64), 2, (0.40, 0.60), (0.012, 0.031, 0.988, 1)),
            'seal': ('opening-seal.jpg', (198, 35, 122), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (194, 33, 123), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True, 'magenta_fade': (6, 22),
        },
    },
    'dapple': {
        # Bayang Daun (prompts/assets/PROMPT-DAPPLE-ASSETS.md): leaf shadows on a sunlit limewash wall in late
        # morning, soft gouache and thin oil wash: the shadows of a coconut frond, kersen twigs and ketapang kencana
        # rosettes in warm taupe and olive-grey, sun-flecks and honey sun patches, a few real sprigs at the edges.
        # No adat, no religion. Cut-outs on cobalt (~#2949B6 delivered); no blue in the art -> despill.
        # Fixed from the deliveries (design/packs/dapple/fix-masters.py): the hero's top came as stacked flat bands,
        # a taupe strip like a beam across the top ~8 % (cropped here) and a warmer band with a hard level edge at
        # ~30 % (melted into the wall below). Prompt 6 (the sprites) wasn't delivered: six cells of the scatter
        # sheet are laid out as the sprite sheet (design/packs/dapple/petals-from-scatter.py). parallax-front's sprigs
        # crowded the hero's frame: slid out.
        'figures': [('', 'figures.jpg', (41, 75, 178), 900), ('-hijab', 'figures-hijab.jpg', (43, 76, 172), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: kersen sprigs and the frond's shadow to ~42 % (below the cropped strip); the sunlit kersen and
        # ketapang hedge from ~70 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.085, 0.44, 'bottom', 0.12, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.12, 1080),
        ],
        'keyed': [
            # a limewash oval frame with a kersen sprig at the lower left and leaf shadows across it;
            # opening ~x 25-75 %, y 25-75 %
            ('photo-ring', 'photo-ring.jpg', (42, 75, 182), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 74, 183), 720, (26, 64), 2, False),
            # depth: far pale ketapang crowns from ~63 %; near sprigs at the edges
            ('parallax-back', 'parallax-back.jpg', (41, 73, 181), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 71, 183), 1080, (26, 64), 2, False),
            # section art: kersen sprigs and a ketapang rosette, a level kersen garland with a linen bow, a limewash
            # wreath with kersen leaves, a kersen L for cards
            ('section-edge', 'section-edge.jpg', (39, 71, 178), 720, (26, 64), 2, False, (0, 0.17, 0.68, 0.86)),
            ('section-garland', 'section-garland.jpg', (39, 72, 180), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.74)),
            ('monogram-wreath', 'monogram-wreath.jpg', (41, 74, 181), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 72, 180), 360, (26, 64), 2, False, (0.03, 0.03, 0.56, 0.56)),
        ],
        # scene art: the wall under a ketapang's tiers, a broad honey sun patch in the calm ~10-90 %, 38-64 %, a
        # flowering kersen hedge below; the wall at evening, one strip of last light, the hedge in silhouette
        # (calm ~8-92 %, 32-60 %, above the hedge)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.03, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a frosted bottle with a kersen stem / a kersen sprig tied with linen / a linen-wrapped gift with a sprig /
        # an envelope under leaf shadow
        'props': ('props-sheet.jpg', (39, 72, 180), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a small kersen leaf, a white kersen flower, a ketapang rosette / a sun-dried leaf, a kersen sprig, a pale leaf
        'sprites': ('petals-sheet.jpg', (40, 73, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        # the delivered texture.jpg is loud cloudy mottling behind every section: a generated quiet limewash instead
        'texture_synth': {'size': 512, 'rgb': (242, 234, 217), 'grain': 1.0, 'weave': 0, 'mottle': 0.6},
        # Opening (prompts/openings/PROMPT-DAPPLE-OPENING.md): two oatmeal linen curtains in leaf shadow, the gap
        # ~45-54 % (a curtain); a limewash ring with a deep olive centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (39, 69, 190), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (40, 73, 184), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 73, 184), 256, (26, 64), 2),
        },
    },
    'gorontalo': {
        # Karawo Ungu (prompts/assets/PROMPT-GORONTALO-ASSETS.md): a Gorontalo wedding on the shore of Lake Limboto:
        # karawo openwork (ivory cloth with violet and gold-thread flowers, purple silk with ivory karawo windows),
        # royal purple and gold, the Dulohupa on stilts, jasmine, corn and coconut palms, on pale lilac-ivory paper.
        # Adat: gorontalo. Cut-outs on orange (#F08A00 asked, ~#E98A0A delivered): the palette is led by purple and
        # violet, which a cobalt despill would grey and a magenta key would eat. No despill; the gold leans toward
        # the key's hue, so the lean fade starts late (as Teratai Biru).
        # Fixed from the deliveries: figures-hijab came as a sticker (a white band round each figure): the band is
        # grown over from the key (design/packs/gorontalo/destick.py); the sprites came on cream cards
        # (petals-sheet-v1-cards.jpg): six cells of the scatter sheet serve instead (petals-from-scatter.py);
        # parallax-front's sprays were slid out from the photo (fix-masters.py).
        'figures': [('', 'figures.jpg', (231, 137, 14), 900, {'edge_fill': False}),
                    ('-hijab', 'figures-hijab.jpg', (234, 137, 7), 900, {'edge_fill': False})],   # skin leans orange
        'edge_fill': True,
        'spill': (70, 40),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the purple karawo valance with jasmine ~5-21 %; jasmine, corn and the lake from ~78 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.24, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.74, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # a purple silk oval with ivory karawo windows and jasmine at the foot
            ('photo-ring', 'photo-ring.jpg', (234, 139, 12), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (230, 136, 8), 720, (26, 64), 2, False),
            # depth: the far lake, hills and a stilt house on a pale band from ~59 %; near palm and jasmine
            ('parallax-back', 'parallax-back.jpg', (234, 136, 12), 1080, (26, 64), 2, False, (0, 0.56, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (229, 137, 16), 1080, (26, 64), 2, False),
            # section art: a hanging purple karawo cloth with jasmine, a karawo garland with a diamond centre, the
            # purple karawo wreath, a karawo L for cards
            ('section-edge', 'section-edge.jpg', (227, 134, 14), 720, (26, 64), 2, False, (0.04, 0, 0.66, 0.94)),
            ('section-garland', 'section-garland.jpg', (229, 136, 13), 1200, (26, 64), 2, False, (0, 0.32, 1, 0.68)),
            ('monogram-wreath', 'monogram-wreath.jpg', (236, 139, 9), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (232, 139, 10), 360, (26, 64), 2, False, (0.02, 0.02, 0.52, 0.48)),
            # attire as objects: the bride's gold bili'u on a purple velvet cushion with folded cloth and gold
            # jewellery; the groom's purple makuta on a cushion with gold rings
            ('attire-bride', 'attire-bride.jpg', (233, 139, 11), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (234, 140, 12), 640, (26, 64), 2, False),
        ],
        # scene art: the Dulohupa on stilts at the left, palms and corn at the right, Lake Limboto in morning mist
        # (calm ~18-80 %, 4-44 %); the cover at night, the curtain over a dark lake and a lit stilt house
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.03, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # corn with a karawo band / a karawo hoop / a purple gift / a lilac envelope with jasmine
        'props': ('props-sheet.jpg', (233, 139, 9), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (232, 136, 5), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-GORONTALO-OPENING.md): two hanging panels of purple silk with ivory karawo
        # windows (a curtain); a purple karawo plate with a deep centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (229, 137, 5), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (231, 138, 11), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (232, 136, 5), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True, 'spill': (70, 40),
        },
    },
    'manggarai': {
        # Songke Lingko (prompts/assets/PROMPT-MANGGARAI-ASSETS.md): a Manggarai wedding in the highlands of western
        # Flores: kain songke (warm black with small red, gold, green and white motifs in bands), coffee branches,
        # the spider-web lingko fields, the cone houses of Wae Rebo in mist, on pale rice-mist paper. Adat:
        # manggarai. Cut-outs on cobalt (~#2949B7 delivered); the palette has no blue -> despill.
        # Fixed from the deliveries: the sprites came as white-outlined stickers (petals-sheet-v1-stickers.jpg):
        # six cells of the scatter sheet serve instead (design/packs/manggarai/petals-from-scatter.py);
        # parallax-front's branches were slid out from the photo (fix-masters.py).
        'figures': [('', 'figures.jpg', (44, 76, 181), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: a straight band of songke under coffee branches ~0-24 %; the valley, cones and lingko from ~62 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.26, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.58, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # a round frame of songke with coffee and a rice stalk at the lower left
            ('photo-ring', 'photo-ring.jpg', (41, 73, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (38, 71, 178), 720, (26, 64), 2, False),
            # depth: far ridges, cones and mist from ~62 %; near coffee and candlenut at the edges
            ('parallax-back', 'parallax-back.jpg', (39, 70, 175), 1080, (26, 64), 2, False, (0, 0.58, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (43, 74, 173), 1080, (26, 64), 2, False),
            # section art: a hanging strip of songke with coffee, a songke garland with coffee and rice, the songke
            # wreath, a songke L for cards
            ('section-edge', 'section-edge.jpg', (38, 71, 179), 720, (26, 64), 2, False, (0.01, 0, 0.62, 0.93)),
            ('section-garland', 'section-garland.jpg', (41, 74, 180), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (42, 76, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 70, 179), 360, (26, 64), 2, False, (0.01, 0.01, 0.67, 0.67)),
            # attire as objects, on a low wooden tray: the bride's gold headpiece on folded songke with rings; the
            # groom's headcloth with a feather on folded songke and a white shirt
            ('attire-bride', 'attire-bride.jpg', (40, 72, 179), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (40, 72, 172), 640, (26, 64), 2, False),
        ],
        # scene art: two cones of Wae Rebo at the left in mist, coffee at the right, the valley below (calm ~25-78 %,
        # 4-34 %; the countdown takes ~12-88 %, over the sky); the cover at night, lamps in the cones
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a basket of coffee cherries / a cone house / songke folded as a gift / a kraft envelope tied with red thread
        'props': ('props-sheet.jpg', (42, 73, 183), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (41, 73, 181), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-MANGGARAI-OPENING.md): a lingko field seen from above, split down its
        # centre (a gate); a round songke plate as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (47, 70, 181), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (39, 72, 183), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (41, 73, 181), 256, (26, 64), 2),
        },
    },
    'agam': {
        # Sulam Perak (prompts/assets/PROMPT-AGAM-ASSETS.md): the Minang adat's second look, Koto Gadang and Agam:
        # warm silver filigree, fine rose-and-emerald embroidery on ivory cloth, the green canyon of Ngarai Sianok in
        # morning mist, jasmine and rice, on warm ivory paper. Adat: minang. Cut-outs on cobalt (~#2848B2 delivered);
        # the palette has no blue -> despill. Kept from the deliveries but unused: a second couple
        # (figures-alt-v2-other-couple, figures-hijab-alt-v2-other-couple: other faces than the pair below), a second
        # door, clasp and scatter sheet (the scatter one as stickers).
        'figures': [('', 'figures.jpg', (44, 74, 179), 900),
                    ('-hijab', 'figures-hijab.jpg', (44, 74, 174), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the ivory cloth with its embroidered border and silver lace ~0-35 %; the terraces, jasmine and
        # rice from ~76 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.37, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an oval of silver filigree round an embroidered ivory band, jasmine and rice at the foot
            ('photo-ring', 'photo-ring.jpg', (39, 70, 178), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 73, 174), 720, (26, 64), 2, False),
            # depth: the far cliffs, terraces and two tiny rangkiang from ~61 %; near jasmine and rice at the edges
            ('parallax-back', 'parallax-back.jpg', (40, 72, 181), 1080, (26, 64), 2, False, (0, 0.58, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 71, 180), 1080, (26, 64), 2, False),
            # section art: a hanging embroidered shawl with a silver clasp, jasmine and rice; a silver filigree
            # garland with a rose; the filigree wreath with roses and jasmine; a filigree L for cards
            ('section-edge', 'section-edge.jpg', (37, 71, 179), 720, (26, 64), 2, False, (0.02, 0, 0.72, 0.96)),
            ('section-garland', 'section-garland.jpg', (36, 69, 172), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (41, 75, 181), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (40, 72, 177), 360, (26, 64), 2, False, (0.05, 0.05, 0.71, 0.73)),
            # attire as objects, on an embroidered ivory cushion: the bride's velvet tunic with the folded white
            # headcloth and silver brooches; the groom's velvet coat with the pleated headcloth and a silver buckle
            ('attire-bride', 'attire-bride.jpg', (38, 71, 178), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (36, 68, 177), 640, (26, 64), 2, False),
        ],
        # scene art: Ngarai Sianok from its rim, a cliff with vines at the left, the river below, the far volcano
        # (calm ~0-38 %, the sky); the cover at night, the embroidered cloth over the dark canyon
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a silver filigree box with jasmine / an embroidered handkerchief / a gift wrapped in embroidered cloth /
        # a blush envelope with a silver seal
        'props': ('props-sheet.jpg', (38, 70, 179), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (40, 74, 181), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-AGAM-OPENING.md): a pair of carved walnut doors set with silver filigree
        # roundels and embroidered panels (doors); a silver filigree brooch with an emerald centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (39, 72, 180), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (39, 71, 178), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 70, 178), 256, (26, 64), 2),
        },
    },
    'endek': {
        # Endek Sandat (prompts/assets/PROMPT-ENDEK-ASSETS.md): the Bali adat's second look: endek ikat in saffron,
        # maroon and leaf green, sandat (ylang-ylang) and cempaka, the terraces of Jatiluwih with a thatched bale
        # and palms, on warm ivory paper. Adat: bali. Cut-outs on cobalt (~#2848B4 delivered); the palette has no
        # blue -> despill. The figures and the opening came in a second delivery (two more F1 tries, square, unused).
        # Fixed from the deliveries (design/packs/endek/fix-masters.py): the hero's bands came as boxed panels inset
        # from the edges (widened to the full width); the photo ring's opening came pale blue (set to the key);
        # parallax-front had a lighter strip down both edges (set to the key). The sprites first came as stickers
        # (petals-sheet-v1-stickers.jpg); the second sheet is used.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg (widened): the endek band under sandat and cempaka ~0-33 %; the terraces from ~71 % (their
        # horizon ~78 %).
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.345, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.69, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # an oval of endek (maroon with saffron lozenges and white flowers), sandat at the top, cempaka below
            ('photo-ring', 'photo-ring.jpg', (40, 74, 188), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 77, 189), 720, (26, 64), 2, False),
            # depth: the far terraces, palms and a bale from ~53 %; near sandat and cempaka branches at the edges
            ('parallax-back', 'parallax-back.jpg', (37, 69, 180), 1080, (26, 64), 2, False, (0, 0.5, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 72, 187), 1080, (26, 64), 2, False),
            # section art: a hanging strip of endek with sandat, cempaka and rice; an endek garland with a cempaka
            # centre and hanging buds; an endek wreath; an endek L for cards
            ('section-edge', 'section-edge.jpg', (41, 73, 177), 720, (26, 64), 2, False, (0.02, 0, 0.84, 0.84)),
            ('section-garland', 'section-garland.jpg', (36, 70, 176), 1200, (26, 64), 2, False, (0, 0.35, 1, 0.68)),
            ('monogram-wreath', 'monogram-wreath.jpg', (38, 70, 179), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 70, 179), 360, (26, 64), 2, False, (0.02, 0.02, 0.5, 0.5)),
            # attire as objects, on a low wooden stand over folded endek: the bride's lace kebaya with gold sandat
            # pins; the groom's udeng, white shirt and endek saput
            ('attire-bride', 'attire-bride.jpg', (39, 71, 184), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (37, 71, 177), 640, (26, 64), 2, False),
        ],
        # scene art: a bale at the left, the terraces winding down, palms and the far mountain, sandat at the top
        # right (calm ~4-42 %, the sky); the cover at night, a lamp in the bale
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a woven basket of sandat / a carved wooden box / a gift wrapped in endek / a kraft envelope tied with thread
        'props': ('props-sheet.jpg', (38, 72, 179), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (38, 72, 185), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'figures': [('', 'figures.jpg', (40, 74, 181), 900)],
        # Opening (prompts/openings/PROMPT-ENDEK-OPENING.md): two hanging lengths of endek with fringes (a curtain);
        # a round woven plate of endek with a maroon centre and sandat as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 73, 189), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 70, 179), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 72, 185), 256, (26, 64), 2),
        },
    },
    'mandailing': {
        # Abit Godang (prompts/assets/PROMPT-MANDAILING-ASSETS.md): the Batak adat's second look, a Mandailing wedding
        # (horja godang): the woven ceremonial cloth (near-black ground, maroon bands, gold-thread lozenges, a knotted
        # fringe), gold, ripe rice, salak palms, sirih leaves and the Bagas Godang on its posts, on warm golden-cream
        # paper. Adat: batak. Cut-outs on cobalt (~#264AB4 delivered); the palette has no blue -> despill.
        # Fixed from the deliveries (design/packs/mandailing/fix-masters.py): the hero's rice band came as a boxed panel
        # (widened to the full width); the texture had a margin (cropped). The first near depth layer (a row of
        # plants across the middle, parallax-front-v1-mid-row.jpg) and F2 (cut at the shins, the groom on the left,
        # figures-hijab-v1-cropped-other-couple.jpg) were repainted; two more F2 tries are kept unused (-alt-*).
        'figures': [('', 'figures.jpg', (39, 71, 181), 900),
                    ('-hijab', 'figures-hijab.jpg', (39, 72, 176), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg (widened): the hanging cloth with its band and fringe under rice and sirih ~0-33 %; the rice, sirih
        # and the field's bund from ~61 % (the ears ~66 %).
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.35, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.6, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an oval of the woven cloth with gold lines, rice and sirih at the top, a fringe at the foot
            ('photo-ring', 'photo-ring.jpg', (38, 75, 186), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (42, 77, 193), 720, (26, 64), 2, False),
            # depth: the far volcano, rice fields, palms and houses from ~63 %
            ('parallax-back', 'parallax-back.jpg', (37, 69, 179), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            # near salak fronds from the top left, rice and sirih from the right lower down
            ('parallax-front', 'parallax-front.jpg', (36, 70, 178), 1080, (26, 64), 2, False),
            # section art: a hanging strip of the cloth with salak fronds, rice and sirih; a cloth garland tied at the
            # centre with jasmine; a wreath of rice and sirih bound with cloth; a cloth L for cards
            ('section-edge', 'section-edge.jpg', (38, 72, 180), 720, (26, 64), 2, False, (0.02, 0.02, 0.75, 0.94)),
            ('section-garland', 'section-garland.jpg', (38, 72, 180), 1200, (26, 64), 2, False, (0, 0.22, 1, 0.74)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 72, 179), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (37, 71, 179), 360, (26, 64), 2, False, (0.06, 0.06, 0.56, 0.54)),
            # attire as objects, on a dark velvet cushion: the bride's gold bulang over her velvet jacket with the
            # crossed maroon shawls and gold bracelets; the groom's black ampu faced with gold, his jacket, a gold belt
            # and rings
            ('attire-bride', 'attire-bride.jpg', (36, 70, 177), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (40, 73, 180), 640, (26, 64), 2, False),
        ],
        # scene art: the Bagas Godang at the left, the river through ripe rice to the far volcano, salak and sirih at
        # the foot (calm ~3-36 %, the sky); the cover at night, lamps on the cloth and in the house
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a brass plate of sirih / a basket of salak / a gift in the woven cloth / a cream envelope tied with cloth
        'props': ('props-sheet.jpg', (36, 70, 178), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (38, 75, 191), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-MANDAILING-OPENING.md): two hanging lengths of the woven cloth with maroon
        # bands and fringes (a curtain); a round gold plate with a dark centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (45, 73, 182), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (37, 69, 177), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (38, 75, 182), 256, (26, 64), 2),
        },
    },
    'priangan': {
        # Lereng Gumading (prompts/assets/PROMPT-PRIANGAN-ASSETS.md): the Sunda adat's second look: Batik Garutan's pastel
        # lereng (diagonal) bands on a gumading ivory ground, the Priangan tea slopes, a bilik hut, a shade tree and a
        # far volcano in mist, jasmine and tea, on pale ivory paper. Adat: sunda. Cut-outs on orange (~#EB8A08
        # delivered): the palette has blue-grey and rose, which cobalt and magenta would eat. No despill; the lean fade
        # starts late (as Karawo Ungu). Fixed from the deliveries: the scatter sheet came as stickers (a white band round
        # each piece): the band is grown over from the key and the rice cell takes the sprite sheet's jasmine petal
        # (design/packs/priangan/destick.py).
        'figures': [('', 'figures.jpg', (235, 138, 8), 900, {'edge_fill': False, 'split': 'outlines'}),
                    ('-hijab', 'figures-hijab.jpg', (235, 136, 13), 900, {'edge_fill': False, 'split': 'outlines'})],
        'edge_fill': True,
        'spill': (70, 40),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the lereng cloth hung in soft pleats with jasmine ~0-25 %; tea bushes and jasmine from ~77 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.28, 'bottom', 0.06, 1080),
            ('hero-bottom', 'hero.jpg', 0.72, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an oval of twisted lereng cloth, jasmine at the top and the foot
            ('photo-ring', 'photo-ring.jpg', (235, 136, 10), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (233, 138, 8), 720, (26, 64), 2, False),
            # depth: the far tea terraces, a hut, trees and the volcano from ~66 %; near tree leaves and tea with jasmine
            ('parallax-back', 'parallax-back.jpg', (236, 137, 11), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (235, 140, 9), 1080, (26, 64), 2, False),
            # section art: a hanging lereng cloth with tea and jasmine; a twisted lereng cord with jasmine and a tea tip;
            # a wreath of tea leaves round a lereng band; a lereng L for cards
            ('section-edge', 'section-edge.jpg', (238, 137, 5), 720, (26, 64), 2, False, (0.04, 0, 0.75, 0.95)),
            ('section-garland', 'section-garland.jpg', (237, 138, 8), 1200, (26, 64), 2, False, (0, 0.28, 1, 0.66)),
            ('monogram-wreath', 'monogram-wreath.jpg', (237, 140, 9), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (230, 135, 7), 360, (26, 64), 2, False, (0.04, 0.04, 0.69, 0.68)),
            # attire as objects, on a round woven tray: the bride's dusty-rose kebaya with lereng cloth, jasmine strings
            # and pins; the groom's dusty-rose beskap, the folded bendo and a jasmine string
            ('attire-bride', 'attire-bride.jpg', (237, 137, 7), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (233, 135, 8), 640, (26, 64), 2, False),
        ],
        # scene art: a bilik hut at the left, tea terraces to the far volcano, a tree at the right (calm ~3-32 %, the
        # sky); the cover at night, a lamp in the hut
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # the saweran bowl with yellow rice, coins and sweets / a paper parasol / a gift in lereng cloth / a mint envelope
        'props': ('props-sheet.jpg', (237, 139, 11), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_fill': ('prop-1',),   # the saweran's turmeric rice is close to the orange key: kept solid and its own colour
        'sprites': ('petals-sheet.jpg', (236, 139, 8), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-PRIANGAN-OPENING.md): two bilik screens woven of bamboo with lereng bands
        # (a gate); a round woven tray with a dark centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (229, 141, 15), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (234, 136, 11), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (237, 141, 18), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True, 'spill': (70, 40),
        },
    },
    'sirih': {
        # Sirih Dare (prompts/assets/PROMPT-SIRIH-ASSETS.md): the Betawi adat's second look: the procession's gifts, the
        # sirih dare bouquets and the roti buaya on batik Betawi with its tumpal, a swag of red silk with gold
        # embroidery and kembang goyang, by the still lake of Setu Babakan, on warm cream paper. Adat: betawi. Cut-outs
        # on cobalt (~#2848B4 delivered); the palette has no blue -> despill. The berhijab couple (F2) came twice (the
        # second kept unused); its bride's dark hair bun showed above the hijab and is repainted in the hijab's cream
        # (design/packs/sirih/fix-masters.py). F1 came later, from a self-contained repaint prompt.
        'figures': [('', 'figures.jpg', (38, 72, 182), 900),
                    ('-hijab', 'figures-hijab.jpg', (38, 73, 172), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: jasmine sprigs and a pleated red silk valance with kembang goyang and a tumpal hem ~0-37 %; a
        # folded batik cloth with betel leaves, jasmine and rose petals from ~75 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.39, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.73, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an oval of red silk with gold embroidery inside a tumpal band, betel leaves and jasmine top and foot
            ('photo-ring', 'photo-ring.jpg', (39, 71, 182), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (39, 72, 183), 720, (26, 64), 2, False),
            # depth: the far shore of the lake, palms and trees, from ~75 %; a near starfruit branch and a betel vine
            ('parallax-back', 'parallax-back.jpg', (40, 72, 182), 1080, (26, 64), 2, False, (0, 0.72, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 72, 187), 1080, (26, 64), 2, False),
            # section art: a hanging red silk with batik, betel leaves, jasmine and cempaka; a betel-and-jasmine garland
            # on a red cord; a wreath of betel leaves with jasmine and a red bow; a red-and-gold L for cards
            ('section-edge', 'section-edge.jpg', (43, 73, 180), 720, (26, 64), 2, False, (0.02, 0, 0.62, 0.96)),
            ('section-garland', 'section-garland.jpg', (39, 71, 177), 1200, (26, 64), 2, False, (0, 0.38, 1, 0.62)),
            ('monogram-wreath', 'monogram-wreath.jpg', (38, 74, 185), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 73, 179), 360, (26, 64), 2, False, (0.03, 0.03, 0.55, 0.56)),
            # attire as objects, on a brass tray over batik: the bride's red tuaki with the scalloped collar, a red
            # cushion and the kembang goyang; the groom's green robe and white shirt with the white headdress
            ('attire-bride', 'attire-bride.jpg', (39, 72, 178), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (40, 73, 182), 640, (26, 64), 2, False),
        ],
        # scene art: Setu Babakan, a Betawi house at the left, the lake, starfruit and a palm at the right, batik in
        # front (calm ~3-35 %, the sky); the cover at night, oil lamps by the gifts
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a sirih dare bouquet / the roti buaya pair on batik / a gift in batik with a red ribbon / a cream envelope
        # with a betel leaf
        'props': ('props-sheet.jpg', (39, 71, 179), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # the bouquet's foot hangs below the midline and the bread's head crosses it: each gets its own box
        'props_boxes': {'prop-1': (0.10, 0.02, 0.40, 0.58), 'prop-2': (0.44, 0.10, 0.97, 0.50),
                        'prop-3': (0.08, 0.60, 0.43, 0.95), 'prop-4': (0.50, 0.57, 0.95, 0.92)},
        'sprites': ('petals-sheet.jpg', (41, 72, 188), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-SIRIH-OPENING.md): the palang pintu as two flat panels of red silk with
        # gold embroidery and batik borders (a gate); a ring of betel leaves round a red silk disc; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (40, 72, 180), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 68, 172), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (41, 73, 175), 256, (26, 64), 2),
        },
    },
    'brush': {
        # Sapuan Tanah (prompts/assets/PROMPT-BRUSH-ASSETS.md): abstract brush washes in earth colours on warm
        # off-white cotton paper: broad flat-brush gouache strokes in terracotta, clay, sand and a yellowish sage, a few
        # flakes of gold leaf, one dried grass stem. No adat, no religion. Cut-outs on cobalt (~#2647B6 delivered);
        # no blue in the art -> despill.
        'figures': [('', 'figures.jpg', (38, 72, 180), 900), ('-hijab', 'figures-hijab.jpg', (40, 73, 176), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: a band of slanted strokes to ~29 %, a second from ~70 %
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.31, 'bottom', 0.06, 1080),
            ('hero-bottom', 'hero.jpg', 0.68, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # an oval of short strokes in four colours with a grass stem; opening ~x 23-76 %, y 21-77 %
            ('photo-ring', 'photo-ring.jpg', (37, 74, 190), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (40, 73, 183), 720, (26, 64), 2, False),
            # depth: far pale strokes from ~59 %; near strokes cropped at the sides
            ('parallax-back', 'parallax-back.jpg', (38, 71, 180), 1080, (26, 64), 2, False, (0, 0.56, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (41, 75, 182), 1080, (26, 64), 2, False),
            # section art: a tall curved sweep from the left edge, a level sweep with a grass stem, a ring of strokes,
            # an L of two strokes for cards
            ('section-edge', 'section-edge.jpg', (38, 70, 180), 720, (26, 64), 2, False, (0, 0.1, 0.86, 1)),
            ('section-garland', 'section-garland.jpg', (34, 71, 194), 1200, (30, 70), 2, False, (0.05, 0.3, 0.95, 0.72)),
            ('monogram-wreath', 'monogram-wreath.jpg', (40, 73, 186), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 69, 179), 360, (26, 64), 2, False, (0, 0, 0.6, 0.6)),
            # the events prop, repainted on its own (prompts/scenes/PROMPT-BRUSH-SCENES-C3.md): a clay bud vase with
            # three grass stems, replacing the first sheet's grass bundle whose hair-thin stems vanished in the key
            ('prop-1', 'prop-1.jpg', (34, 62, 201), 360, (26, 64), 2, False, (0.18, 0.1, 0.84, 0.92)),
        ],
        # scene art: the cover's sheet with strokes from the top right and bottom left (calm at the upper left);
        # the same at dusk on a deep umber ground
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # (a grass bundle tied with a bow: dropped, its hair-thin stems vanish in the key; prop-1 is keyed above) / two crossed brushes /
        # a gift tied with a painted ribbon / an envelope with one stroke
        'props': ('props-sheet.jpg', (37, 71, 183), 360, (26, 64), 2, (None, 'prop-2', 'prop-3', 'prop-4')),
        # dabs of terracotta, sage and clay, a sand dab with gold, a gold flake, a grass seed head
        'sprites': ('petals-sheet.jpg', (37, 72, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-BRUSH-OPENING.md): two hanging lengths of canvas with one painted sweep
        # across both. They came as two panels with cobalt round them, so the master is cropped to the panels
        # (x 16-84 %, y 12-88.5 %) and the halves fill the screen; a stoneware plate as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (38, 71, 182), (26, 64), 2, (0.38, 0.62), (0.163, 0.12, 0.837, 0.885)),
            'seal': ('opening-seal.jpg', (36, 71, 182), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 72, 185), 256, (26, 64), 2),
            # the grass seed head and the long stem cross the sheet's thirds: one box per piece
            'scatter_boxes': [(0.10, 0.05, 0.34, 0.28), (0.36, 0.03, 0.64, 0.27), (0.64, 0.05, 0.95, 0.29),
                              (0.10, 0.29, 0.36, 0.55), (0.38, 0.27, 0.62, 0.56), (0.64, 0.30, 0.92, 0.50),
                              (0.10, 0.55, 0.36, 0.80), (0.40, 0.565, 0.60, 0.80), (0.64, 0.51, 0.92, 0.82)],
        },
    },
    'deco': {
        # Deko Emas (prompts/assets/PROMPT-DECO-ASSETS.md): a 1920s Art Deco card, painted: champagne-gold line work
        # with a fine dark keyline on deep black-green lacquer, a fan crown, a stepped base, slender gold palms, cream
        # panels. The first dark Modern pack. No adat, no religion. Cut-outs on cobalt (~#2546B5 delivered); no blue in
        # the art -> despill.
        # Fixed from the deliveries (design/packs/deco/fix-masters.py): the phone cover came as a card lying on a
        # mottled backdrop; the card is cut out and its lacquer extended to 9:16. The hero came as three panels with
        # white gaps (~19-21 %, ~43-56 %): only the frieze and the base are cut from it. The texture is a gradient:
        # generated instead.
        'figures': [('', 'figures.jpg', (40, 74, 186), 900), ('-hijab', 'figures-hijab.jpg', (42, 75, 180), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
            # the desktop cover with its cream panel painted out (fix-masters.py): the wide hero's painting
            ('hero-desktop', 'hero-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the gold frieze with its fan to ~17 %; the stepped base from ~75 % (its panel starts ~57 %)
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.188, 'bottom', 0.03, 1080),
            ('hero-bottom', 'hero.jpg', 0.6, 1.0, 'top', 0.12, 1080),
        ],
        'keyed': [
            # a black-green lacquer oval with gold rims, pearls and a fan; opening ~x 18-82 %, y 18-83 %
            ('photo-ring', 'photo-ring.jpg', (42, 77, 187), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (35, 69, 177), 720, (26, 64), 2, False),
            # depth: far gold palms over pale stepped terraces from ~48 % (dimmed in CSS); near gold fronds at the sides
            ('parallax-back', 'parallax-back.jpg', (39, 71, 179), 1080, (26, 64), 2, False, (0, 0.45, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 70, 180), 1080, (26, 64), 2, False),
            # section art: a gold palm spray from the left edge, a stepped line with a fan and a pearl, a laurel ring
            # with a fan, a stepped gold L for cards
            ('section-edge', 'section-edge.jpg', (38, 70, 178), 720, (26, 64), 2, False, (0, 0.06, 0.76, 0.82)),
            ('section-garland', 'section-garland.jpg', (38, 70, 178), 1200, (26, 64), 2, False, (0.03, 0.3, 0.97, 0.62)),
            ('monogram-wreath', 'monogram-wreath.jpg', (36, 69, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (37, 68, 179), 360, (26, 64), 2, False, (0.08, 0.08, 0.92, 0.9)),
        ],
        # scene art: a lacquer stage under a gold fan with potted palms (calm in the middle); the card at night, a
        # glow at the foot of the steps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a Deco mantel clock / a bundle of cream letters tied with black ribbon / a cream gift with a gold bow /
        # an envelope with a gold seal
        'props': ('props-sheet.jpg', (38, 71, 182), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a gold fan, a chevron, a pearl / a gold leaf, a cream lozenge, a black-green lozenge in gold
        'sprites': ('petals-sheet.jpg', (33, 72, 190), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture_synth': {'size': 512, 'rgb': (16, 34, 29), 'grain': 0.8, 'weave': 0, 'mottle': 0.3},
        # Opening (prompts/openings/PROMPT-DECO-OPENING.md): two black-green lacquer door leaves with gold palms and
        # a sunburst rising from their foot, the gap ~47.5-52.5 % (doors); a gold plaque with a black-green centre as
        # the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (40, 72, 182), (26, 64), 2, (0.44, 0.56)),
            'seal': ('opening-seal.jpg', (36, 71, 182), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (46, 81, 185), 256, (26, 64), 2),
            # the rows sit high (~15-27 %, 34-49 %, 54-72 %): the third row crosses two thirds
            'scatter_cuts': ((0.37, 0.62), (0.30, 0.52)),
        },
    },
    'hydrangea': {
        # Hortensia Biru (prompts/assets/PROMPT-HYDRANGEA-ASSETS.md): a flagstone garden lane between borders of blue
        # mophead hydrangea running into morning mist, airy watercolour with gouache flowers on linen-white paper. No
        # adat, no religion. Cut-outs on orange (~#EA880A delivered): the palette is blue with a lilac edge tint, so no
        # despill; spill starts late, as on Teratai Biru.
        # Fixed from the deliveries: C1 came with a white paper margin (design/packs/hydrangea/fix-masters.py crops it);
        # the card corner carries a blurred ghost of the previous image (cleared); the far depth layer has a white
        # outline and a flat pale foot, which melt into the linen page.
        'figures': [('', 'figures.jpg', (232, 137, 9), 900, {'edge_fill': False}),
                    ('-hijab', 'figures-hijab.jpg', (232, 136, 13), 900, {'edge_fill': False})],   # skin leans orange
        'edge_fill': True,
        'spill': (70, 40),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: hydrangea heads across the top, lower at the sides, to ~26 %; a border on a stone kerb from ~66 %
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.28, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.64, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an oval of stems and leaves with a crescent of heads along the bottom; opening ~x 16-85 %, y 13-75 %
            ('photo-ring', 'photo-ring.jpg', (234, 137, 12), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (235, 136, 7), 720, (26, 64), 2, False),
            # depth: far misty bushes and trees from ~56 %; near heads cropped at the sides
            ('parallax-back', 'parallax-back.jpg', (232, 136, 8), 1080, (26, 64), 2, False, (0, 0.55, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (235, 140, 11), 1080, (26, 64), 2, False),
            # section art: a hydrangea spray from the left edge, a garland of florets and leaves (its hazy ground band
            # cropped off), a wreath, an L of a head on a stem for cards
            ('section-edge', 'section-edge.jpg', (236, 134, 7), 720, (26, 64), 2, False, (0, 0.12, 0.8, 0.95)),
            ('section-garland', 'section-garland.jpg', (238, 138, 8), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (233, 134, 11), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (233, 134, 7), 360, (26, 64), 2, False, (0, 0, 0.88, 0.88)),
        ],
        'clear': {'card-corner': [(0.22, 0.44, 1, 1)]},
        # scene art: the lane in mist on a lawn, the calm sky above; the lane at night with garden lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a watering can with a head / a hydrangea head with two rings / a powder-blue gift / a card with a sprig
        'props': ('props-sheet.jpg', (234, 135, 16), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (235, 137, 4), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-HYDRANGEA-OPENING.md): two weathered blue-grey garden doors with hydrangea
        # at their feet, the gap ~48-52 % (doors); a pewter plate with a slate centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (240, 139, 9), (26, 64), 2, (0.44, 0.56)),
            'seal': ('opening-seal.jpg', (238, 134, 8), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (233, 139, 13), 256, (26, 64), 2),
            'despill': False, 'edge_fill': True, 'spill': (70, 40),
        },
    },
    'jambi': {
        # Angso Duo (prompts/assets/PROMPT-JAMBI-ASSETS.md): a Jambi Malay wedding on the bank of the Batanghari, clear
        # gouache on warm cream cotton paper: batik Jambi in madder red, indigo, saffron and soga (angso duo only as a
        # flat motif in the cloth, durian pecah, tampuk manggis, bungo pauh), the river, a rumah panggung, pinang merah,
        # durian blossom, melur. Cut-outs on magenta (~#CB2682 delivered): the palette has indigo, so cobalt is out.
        # Fixed from the deliveries: the props sheet came as stickers (design/packs/jambi/fix-masters.py); the garland
        # came twice over a ground band (the upper one is cut); the side spray and the opening's curtains end in a
        # ground strip with a folded batik pile (cropped and cleared).
        'figures': [('', 'figures.jpg', (204, 42, 132), 900), ('-hijab', 'figures-hijab.jpg', (203, 39, 130), 900)],
        'despill': 'magenta',
        'demagenta': True,
        'magenta_fade': (6, 22),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: a hung batik panel with the angso duo across the top to ~31 %; melur, palms and a red batik
        # cloth across the bottom from ~60 %
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.33, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.58, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # an indigo oval with a batik border, melur at the top and a spray at the foot; opening ~x 19-81 %, y 16-82 %
            ('photo-ring', 'photo-ring.jpg', (203, 40, 131), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (202, 39, 130), 720, (26, 64), 2, False),
            # depth: the far bank with its kampung and palms from ~58 %; near pinang and melur at the sides
            ('parallax-back', 'parallax-back.jpg', (205, 34, 133), 1080, (26, 64), 2, False, (0, 0.56, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (204, 37, 132), 1080, (26, 64), 2, False),
            # section art: a hung batik length with pinang, durian and melur (its ground strip cropped, the batik pile
            # cleared), a garland of mango leaves and melur (the upper of two), a wreath of leaves with melur and a
            # batik bow, a batik L for cards
            ('section-edge', 'section-edge.jpg', (200, 38, 129), 720, (26, 64), 2, False, (0, 0.06, 0.74, 0.87)),
            ('section-garland', 'section-garland.jpg', (195, 39, 127), 1200, (26, 64), 2, False, (0, 0.1, 1, 0.385)),
            ('monogram-wreath', 'monogram-wreath.jpg', (203, 41, 127), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (202, 41, 126), 360, (26, 64), 2, False, (0.03, 0.03, 0.53, 0.53)),
            # attire as objects on rattan trays: the bride's red velvet kurung, a durian-pecah batik cloth, her crown
            # and gold bangles; the groom's red baju, indigo batik and his lacak
            ('attire-bride', 'attire-bride.jpg', (200, 36, 124), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (206, 36, 127), 640, (26, 64), 2, False),
        ],
        # the batik pile at the spray's foot; a scrap of sticker band left at the envelope's lower-left corner
        'clear': {'section-edge': [(0.6, 0.78, 1, 1)], 'prop-4': [(0.03, 0.65, 0.07, 0.74)]},
        # scene art: a rumah panggung over the golden river, pinang at the right (calm sky at the upper left); the
        # kampung at night, batik hung dark, oil lamps on the bank
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a folded durian-pecah batik with a copper canting / a stack of folded batik tied with cord / an indigo batik
        # bundle with a brass button / an envelope tied with red cord and a melur sprig
        'props': ('props-sheet.jpg', (206, 38, 131), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (208, 34, 136), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-JAMBI-OPENING.md): two lengths of cream batik hung to dry, the angso duo
        # across the seam, the gap ~47.5-52.5 % (a curtain), cropped above their ground strip; a tampuk manggis
        # brooch with an indigo centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (197, 33, 124), (26, 64), 2, (0.42, 0.58), (0.015, 0.038, 0.985, 0.872)),
            'seal': ('opening-seal.jpg', (204, 44, 135), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (205, 38, 128), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True, 'magenta_fade': (6, 22),
        },
    },
    'kutai': {
        # Doyo Kencana (prompts/assets/PROMPT-KUTAI-ASSETS.md): a Kutai wedding on the Mahakam, calm warm gouache on
        # oat-cream paper: a valance of warm black velvet banded in flat gold braid, lengths of cream doyo weave with
        # red-brown stripes and small diamonds, the karang jagong cone of jasmine buds, soka, pandan, melati, plain ulin
        # planks, the river in morning mist. No Lembuswana, no hornbill, no beads, no boats. Cut-outs on cobalt
        # (~#233ECA delivered); no blue in the palette -> despill.
        'figures': [('', 'figures.jpg', (35, 62, 203), 900), ('-hijab', 'figures-hijab.jpg', (35, 60, 203), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the ulin beam and the velvet valance with its doyo hem across the top to ~26 %; soka, melati and
        # pandan on a doyo runner across the bottom from ~76 %
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.28, 'bottom', 0.05, 1080),
            ('hero-bottom', 'hero.jpg', 0.73, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # a black velvet oval with gold braid and a rope edge, melati at the top, a karang jagong cone with soka
            # at the foot; opening ~x 18-82 %, y 18-79 %
            ('photo-ring', 'photo-ring.jpg', (35, 62, 203), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (35, 62, 201), 720, (26, 64), 2, False),
            # depth: the far bank of the Mahakam with its tall trees and a small house from ~66 %; near pandan and
            # soka at the sides
            ('parallax-back', 'parallax-back.jpg', (36, 62, 202), 1080, (26, 64), 2, False, (0, 0.64, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (34, 61, 202), 1080, (26, 64), 2, False),
            # section art: a hung length of doyo tied with a velvet band, with pandan, soka and melati; a garland of
            # jasmine buds and soka; a wreath of strung jasmine bound with velvet and gold; a doyo-and-velvet L for cards
            ('section-edge', 'section-edge.jpg', (36, 63, 201), 720, (26, 64), 2, False, (0.05, 0.04, 0.72, 0.95)),
            ('section-garland', 'section-garland.jpg', (35, 62, 201), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (36, 63, 201), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (36, 64, 201), 360, (26, 64), 2, False, (0.03, 0.03, 0.7, 0.7)),
            # attire as objects on ulin trays: the bride's velvet kustim with gold braid, her sarong, the karang
            # jagong and the belt plate; the groom's takwo, his setorong cap, belt plate and red-brown sarong
            ('attire-bride', 'attire-bride.jpg', (36, 64, 199), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (36, 64, 200), 640, (26, 64), 2, False),
        ],
        # scene art: an ulin house on posts over the misty Mahakam, a bare tree and pandan at the right, soka in the
        # foreground (calm over the river); the cover at night, oil lamps on the landing
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a karang jagong cone on a wooden dish / a rolled doyo tied with velvet / a doyo-wrapped gift tied with black
        # ribbon / an envelope tied with velvet and a melati sprig
        'props': ('props-sheet.jpg', (36, 64, 199), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a melati flower, a pair of buds, a soka cluster, a pandan leaf, a doyo scrap, a twist of gold braid
        'sprites': ('petals-sheet.jpg', (36, 63, 201), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-KUTAI-OPENING.md): two flat panels of doyo weave bordered in black velvet and
        # gold braid, edge to edge, the gap ~44.6-55.3 % (a gate); a gold belt plate with a warm black centre as the
        # clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (35, 62, 202), (26, 64), 2, (0.44, 0.56)),
            'seal': ('opening-seal.jpg', (36, 63, 201), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (36, 64, 199), 256, (26, 64), 2),
        },
    },
    'madura': {
        # Batik Gentong (prompts/assets/PROMPT-MADURA-ASSETS.md): a Madurese wedding in bold gouache on warm cream
        # paper: batik gentong of Tanjung Bumi in brick red and deep indigo (flowers, leaves and dots, no birds), plain
        # clay gentong jars, a lintel of Karduluk carving (matte brick red, gold on the raised edges), melati, tanjung,
        # lontar fans and fruit, the salt pans by the sea. Cut-outs on magenta (#D01C8B asked, ~#D01A89 delivered):
        # the indigo rules out cobalt. Magenta despill in the soft edge only, so the brick red keeps its colour.
        # From the deliveries: two section pieces came twice; masters/card-corner-v1-arms-too-long-unused.jpg (its L
        # reaches ~60 % of the side) and masters/section-garland-v2-thin-unused.jpg are kept unused.
        'figures': [('', 'figures.jpg', (208, 24, 137), 900), ('-hijab', 'figures-hijab.jpg', (208, 25, 138), 900)],
        'despill': 'magenta',
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the carved lintel and a deep batik valance across the top to ~30 %; lontar fans, lontar fruit,
        # melati and a folded cream batik across the bottom from ~78 %
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.31, 'bottom', 0.04, 1080),
            ('hero-bottom', 'hero.jpg', 0.76, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # a carved brick-red oval with gold edges, melati and tanjung at the top, lontar fans and fruit at the
            # foot; opening ~x 20-80 %, y 19-80 %
            ('photo-ring', 'photo-ring.jpg', (205, 36, 133), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (208, 27, 137), 720, (26, 64), 2, False),
            # depth: the salt pans, a far shed and lontar palms from ~72 %; near lontar and tanjung at the sides
            ('parallax-back', 'parallax-back.jpg', (209, 25, 139), 1080, (26, 64), 2, False, (0, 0.69, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (211, 24, 139), 1080, (26, 64), 2, False),
            # section art: an indigo batik length hung at the left edge with a tanjung branch, melati and a lontar fan
            # (~0-60 % wide); a garland on a twisted batik cord with a carved flower (~42-59 % high); a tanjung wreath
            # bound with batik; a carved red L with a batik band for cards (~0-51 %)
            ('section-edge', 'section-edge.jpg', (208, 26, 137), 720, (26, 64), 2, False, (0, 0.08, 0.66, 0.93)),
            ('section-garland', 'section-garland.jpg', (210, 24, 138), 1200, (26, 64), 2, False, (0, 0.38, 1, 0.63)),
            ('monogram-wreath', 'monogram-wreath.jpg', (208, 32, 137), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (209, 26, 137), 360, (26, 64), 2, False, (0, 0, 0.56, 0.56)),
            # attire as objects in woven trays: the bride's indigo velvet kebaya with gold, her batik, the cucuk and
            # the kalung brondong; the groom's indigo velvet jacket, his batik and odheng
            ('attire-bride', 'attire-bride.jpg', (208, 26, 137), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (209, 26, 137), 640, (26, 64), 2, False),
        ],
        # scene art: the salt pans still in the morning, a thatched salt shed at the left, lontar palms at the right
        # (calm sky between); the cover at night, oil lamps by the jars
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a gentong with a batik over its rim / a basket of melati with lontar fruit / a carved gift box tied with
        # batik / an envelope tied with a red cord and a melati sprig
        'props': ('props-sheet.jpg', (209, 25, 137), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # the basket's melati sprig crosses the midline to ~48 %: it gets its own box
        'props_boxes': {'prop-2': (0.48, 0.13, 0.98, 0.45)},
        # 2 x 3: a melati, a tanjung, a leaf / a batik scrap, a gold flower, a lontar fan
        'sprites': ('petals-sheet.jpg', (210, 28, 139), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        # Opening (prompts/openings/PROMPT-MADURA-OPENING.md): two hanging lengths of batik gentong, cream-ground and
        # indigo-ground, the gap ~45.8-54.2 %, magenta below ~91 % (cropped); a carved red-and-gold medallion with a
        # deep indigo centre as the clasp; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (209, 25, 137), (26, 64), 2, (0.458, 0.542), (0, 0, 1, 0.905)),
            'seal': ('opening-seal.jpg', (208, 26, 137), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (211, 26, 138), 256, (26, 64), 2),
            # the nine pieces sit off the sheet's thirds, so each neighbour's tip showed: one box per piece
            'scatter_boxes': [(0.095, 0.13, 0.345, 0.375), (0.385, 0.14, 0.625, 0.38), (0.64, 0.105, 0.925, 0.405),
                              (0.105, 0.425, 0.33, 0.695), (0.41, 0.47, 0.595, 0.65), (0.64, 0.405, 0.93, 0.71),
                              (0.125, 0.715, 0.31, 0.935), (0.385, 0.683, 0.62, 0.965), (0.655, 0.705, 0.915, 0.935)],
            'despill': 'magenta', 'edge_fill': False,
        },
    },
    'washi': {
        # Pinus Washi (prompts/assets/PROMPT-WASHI-ASSETS.md): Japanese-inspired minimalism on handmade washi: one
        # pine branch in warm sumi ink, blush plum blossoms, a gold-leaf fleck, a far ink-wash mountain, a plain
        # vermilion square. Cut-outs on cobalt (~#2A49B7 delivered); the palette has no blues -> despill, with
        # edge_fill for the needle tufts.
        # Fixed from the deliveries: parallax-front-raw.jpg painted its pine and plum ~35 % into the picture
        # from each side; parallax-front.jpg slides each half out by 18 % of the width. petals-sheet-raw.jpg came with each piece on a faint tile a shade off the key
        # (flattened to the key). figures-hijab-v2-cropped.jpg (6 Dec) came cut at the knees, the groom on the
        # left and drawn near-photographic: the earlier pair (figures, figures-hijab) is used; figures-v2 is a
        # retake of F1 kept for reference.
        'figures': [('', 'figures.jpg', (42, 74, 183), 900), ('-hijab', 'figures-hijab.jpg', (44, 75, 181), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the pine branch with plum and gold ~0-22 %; the far hills from ~68 %, a pine sprig and the
        # vermilion square at the foot.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.27, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.64, 1.0, 'top', 0.24, 1080),
        ],
        'keyed': [
            # the torn washi oval with a pine sprig; opening ~x 22-78 %, y 20-80 %
            ('photo-ring', 'photo-ring.jpg', (41, 73, 181), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (42, 74, 189), 720, (26, 64), 2, False),
            # depth: the far pale hills from ~66 %; near pine and plum at the edges
            ('parallax-back', 'parallax-back.jpg', (38, 70, 179), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (40, 71, 179), 1080, (26, 64), 2, False),
            # section art: a pine branch with plum from the left (~0-69 % wide), a pine-and-plum garland (~35-60 %
            # high), a pine wreath with plum and gold, a pine-and-plum L
            ('section-edge', 'section-edge.jpg', (39, 70, 175), 720, (26, 64), 2, False, (0, 0, 0.72, 0.9)),
            ('section-garland', 'section-garland.jpg', (37, 71, 178), 1200, (26, 64), 2, False, (0, 0.32, 1, 0.63)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 73, 183), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (37, 68, 175), 360, (26, 64), 2, False, (0, 0, 0.52, 0.62)),
        ],
        # scene art: a still lake under far hills in morning mist; the cover at nightfall, the last light on the ridge
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
        ],
        # a bud vase with pine and plum / rings on a pale dish / a washi gift tied with twine / an envelope with a
        # vermilion seal
        'props': ('props-sheet.jpg', (39, 72, 182), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # a plum blossom, a petal, a bud / a pine tuft, gold leaf, a small ink tuft
        'sprites': ('petals-sheet.jpg', (40, 72, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        # the painted washi (texture.jpg, kept) has strong dark fibres that read as noise behind text and
        # don't match the paintings' calmer paper: a generated washi instead
        'texture_synth': {'size': 512, 'rgb': (243, 240, 235), 'grain': 1.3, 'weave': 0, 'mottle': 0.7},
        # Opening (prompts/openings/PROMPT-WASHI-OPENING.md): two sliding shoji screens with one pine painted
        # across both, the gap ~49-51 %; a torn washi clasp with a gold ring and a pale paper centre; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (35, 64, 182), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (37, 73, 182), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 74, 182), 256, (26, 64), 2),
        },
    },
    'marble': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only marble
        'figures': [('', 'figures.jpg', (42, 75, 184), 900), ('-hijab', 'figures-hijab.jpg', (43, 75, 179), 900)],
        # Marmer Emas (prompts/assets/to-do/PROMPT-MARBLE-ASSETS.md): warm white marble with warm-grey veins
        # and fine gold-leaf art-deco line work; cut-outs on cobalt (~#2646B7 delivered), and the palette has
        # no blues -> despill, with edge_fill; the thin gold lines are blends with the key, recovered by unmix.
        'despill': True,
        'edge_fill': True,
        'unmix': (192, 154, 74),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the stepped gold frame and sunburst ~0-22 %; plinths with baby's breath and a
        # ranunculus from ~69 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.25, 'bottom', 0.22, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.26, 1080),
        ],
        'keyed': [
            # the marble oval with gold rims and a fan; opening ~x 20-80 %, y 17-83 %
            ('photo-ring', 'photo-ring.jpg', (38, 71, 181), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (38, 70, 183), 720, (26, 64), 2, False),
            # depth: far marble blocks from ~67 %; near baby's breath, ranunculus and gold leaf at the edges
            ('parallax-back', 'parallax-back.jpg', (41, 72, 181), 1080, (26, 64), 2, False, (0, 0.64, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 72, 182), 1080, (26, 64), 2, False),
            # section art: a marble pilaster with a gold fan (~7-60 % wide), a gold-line divider with a marble
            # lozenge (~33-67 % high), the marble ring with a fan, a stepped gold-line L
            ('section-edge', 'section-edge.jpg', (38, 70, 179), 720, (26, 64), 2, False, (0, 0, 0.66, 1)),
            ('section-garland', 'section-garland.jpg', (38, 70, 180), 1200, (26, 64), 2, False, (0, 0.3, 1, 0.7)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 72, 185), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 69, 180), 360, (26, 64), 2, False),
        ],
        # scene art: a marble hall with gold line panels and a plinth; the cover's wall at night with lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a marble ring box / a tray with two rings / a white gift with a gold ribbon / an envelope with a gold seal
        'props': ('props-sheet.jpg', (41, 72, 187), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (42, 75, 183), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (245, 240, 233),   # the brief's warm white marble (#F5F0E9)
        # Opening art (prompts/openings/to-do/PROMPT-MARBLE-OPENING.md): two marble door leaves with gold
        # art-deco inlay and a slim full-height gap, a gold-rimmed marble medallion, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (44, 69, 189), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (42, 74, 185), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (40, 74, 184), 256, (26, 64), 2),
        },
    },
    'sasak': {
        'figures': [('', 'figures.jpg', (44, 77, 185), 900), ('-hijab', 'figures-hijab.jpg', (46, 79, 179), 900)],
        # Lumbung Songket (prompts/assets/to-do/PROMPT-SASAK-ASSETS.md): lumbung rice barns with their hat roofs,
        # woven bamboo bedek, songket in black, red, gold and green, terraces and Rinjani in warm haze, on
        # straw-cream paper; cut-outs on cobalt (~#2A4CB8 delivered), no blues -> despill, edge_fill for thatch.
        # Fixed from the deliveries (the -raw.jpg files): the cover's songket bands came lettered with hex colour
        # codes ("#C9A043", ...), refilled from the band's own colour; the sprites came as white-outlined
        # stickers, the rim (2-10 px from the key) painted to the key; the scene sat inside a paper margin
        # (cropped).
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the thatch eave with a songket valance and tassels ~0-29 %; palms and terraces from ~71 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.32, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.68, 1.0, 'top', 0.26, 1080),
        ],
        'keyed': [
            # the woven bedek oval with songket bands and rice; opening ~x 21-78 %, y 19-81 %
            ('photo-ring', 'photo-ring.jpg', (42, 75, 183), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (45, 76, 190), 720, (26, 64), 2, False),
            # depth: Rinjani and the far terraces from ~63 %; near palms and rice at both edges (a cream
            # strip painted down each side: cropped)
            ('parallax-back', 'parallax-back.jpg', (38, 70, 179), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (36, 72, 184), 1080, (26, 64), 2, False, (0.054, 0, 0.946, 1)),
            # section art: a bedek post with songket and rice (~0-78 % wide), a songket rod garland (~38-62 %
            # high), the bedek wreath with rice, a bedek-and-songket L
            ('section-edge', 'section-edge.jpg', (43, 78, 183), 720, (26, 64), 2, False, (0, 0, 0.82, 1)),
            ('section-garland', 'section-garland.jpg', (40, 74, 182), 1200, (26, 64), 2, False, (0, 0.34, 1, 0.66)),
            ('monogram-wreath', 'monogram-wreath.jpg', (44, 76, 184), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 71, 182), 360, (26, 64), 2, False, (0, 0, 0.76, 0.76)),
            # attire as objects: the bride's black lambung with songket and gold flower hairpins; the groom's
            # sapuq and folded songket, on the same low tray-stand (no keris)
            ('attire-bride', 'attire-bride.jpg', (39, 72, 185), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (37, 70, 184), 640, (26, 64), 2, False),
        ],
        # scene art: terraces and Rinjani between two lumbung; the village at dusk with lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a woven sok basket / a Banyumulek clay jar / a songket-wrapped gift / an envelope tied with songket thread
        'props': ('props-sheet.jpg', (40, 74, 187), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (40, 76, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (243, 232, 207),   # the paintings' straw-cream paper
        # Opening art (prompts/openings/to-do/PROMPT-SASAK-OPENING.md): two woven bedek panels with a songket
        # band and a full-height gap, a rattan disc with a deep-red centre, nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 70, 180), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (40, 73, 184), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (44, 76, 184), 256, (26, 64), 2),
        },
    },
    'jasmine': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only jasmine
        'figures': [('', 'figures.jpg', (43, 75, 183), 900), ('-hijab', 'figures-hijab.jpg', (44, 76, 176), 900)],
        # Melati Putih (prompts/assets/to-do/PROMPT-JASMINE-ASSETS.md): white jasmine ronce strands, glossy
        # leaves and a gold thread on warm ivory; cut-outs on cobalt (~#2A4AB7 delivered), and the palette has
        # no blues -> despill, with edge_fill for the petals and fine strands.
        # photo-ring-raw.jpg came with a stray spray in each corner (removed: photo-ring.jpg);
        # scene-interlude-raw.jpg inside a torn-paper border (cropped). The opening's first curtain and clasp
        # (opening-*-v1) came photographic, on a navy wall with a rod and a floor: repainted.
        'despill': True,
        'edge_fill': True,
        # the gold thread and the petal rims are one-pixel blends with the key: unmixed to pale ivory-gold
        'unmix': (238, 226, 196),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the hanging strands and their tassels ~0-31 %; jasmine sprays from ~72 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.34, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.7, 1.0, 'top', 0.26, 1080),
        ],
        'keyed': [
            # the jasmine oval with a gold thread; opening ~x 24-75 %, y 22-78 %
            ('photo-ring', 'photo-ring.jpg', (44, 78, 186), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 75, 183), 720, (26, 64), 2, False),
            # depth: far garden and pergola from ~70 %; near hanging sprays at both edges
            ('parallax-back', 'parallax-back.jpg', (37, 70, 177), 1080, (26, 64), 2, False, (0, 0.67, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (43, 76, 186), 1080, (26, 64), 2, False),
            # section art: a hanging spray with strands (~0-70 % wide), a strand garland (~37-72 % high),
            # the jasmine wreath with hanging buds (monogram-wreath-v2: a thinner gold ring, unused), a thread L
            ('section-edge', 'section-edge.jpg', (40, 72, 179), 720, (26, 64), 2, False, (0, 0, 0.74, 1)),
            ('section-garland', 'section-garland.jpg', (38, 71, 179), 1200, (26, 64), 2, False, (0, 0.33, 1, 0.76)),
            ('monogram-wreath', 'monogram-wreath.jpg', (35, 71, 181), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 72, 179), 360, (26, 64), 2, False),
        ],
        # scene art: a veranda hung with jasmine strands, a garden beyond; the same strands at night with lanterns
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a basket of jasmine / a dish with two rings / a gift in ivory cloth / a sealed envelope
        'props': ('props-sheet.jpg', (40, 73, 183), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (41, 73, 184), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (247, 244, 234),   # the paintings' ivory
        # Opening art, the repaint (prompts/openings/to-do/PROMPT-JASMINE-OPENING.md): two curtains of
        # strands whose leaves meet across the top (cut at the seam there), a woven jasmine clasp with a
        # deep-green centre; nine loose pieces (blossoms, buds, leaves, a gold-thread sprig), painted in a
        # new chat after two attempts came back as a wreath (monogram-wreath-v2/v3).
        'opening': {
            'curtain': ('opening-curtain.jpg', (42, 72, 186), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (40, 72, 181), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (43, 75, 188), 256, (26, 64), 2),
        },
    },
    'peranakan': {
        'figures': [('', 'figures.jpg', (41, 72, 183), 900), ('-hijab', 'figures-hijab.jpg', (41, 73, 178), 900)],
        # Porselen Giok (prompts/assets/PROMPT-PERANAKAN-ASSETS.md): pale celadon porcelain, famille-rose
        # pinks, gilded carving on dark lacquer; cut-outs on cobalt (~#2949B5 delivered). The brief keeps
        # blue out of the art (no blue-and-white ware, no turquoise), so the blue despill is safe, with
        # edge_fill for the gilded fretwork and tassel threads.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the gilded transom and the batik swag with tassels ~0-36 %; peonies, chrysanthemums
        # and a small kamcheng on the tegel from ~72 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.39, 'bottom', 0.18, 1080),
            ('hero-bottom', 'hero.jpg', 0.7, 1.0, 'top', 0.24, 1080),
        ],
        'keyed': [
            # the gilded oval with a peony spray; its opening ~x 27-73 %, y 20-78 % (the peonies
            # overlap the oval's lower edge)
            ('photo-ring', 'photo-ring.jpg', (41, 74, 181), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (41, 73, 181), 720, (26, 64), 2, False),
            # depth: the far row of pastel shophouses from ~53 %; near peonies at both edges
            ('parallax-back', 'parallax-back.jpg', (35, 68, 179), 1080, (26, 64), 2, False, (0, 0.5, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 70, 178), 1080, (26, 64), 2, False),
            # section art: a peony, chrysanthemum and magnolia spray from the left with a fretwork
            # corner and tassel (~0-86 % wide), a gilded rod garland with a tassel (~39-76 % high), the
            # gilded wreath with phoenixes, a fretwork L
            ('section-edge', 'section-edge.jpg', (40, 74, 176), 720, (26, 64), 2, False, (0, 0, 0.9, 1)),
            ('section-garland', 'section-garland.jpg', (41, 74, 179), 1200, (26, 64), 2, False, (0, 0.35, 1, 0.8)),
            ('monogram-wreath', 'monogram-wreath.jpg', (37, 71, 178), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (37, 71, 180), 360, (26, 64), 2, False, (0, 0, 0.52, 0.52)),
            # attire as objects: the bride's kebaya encim on a carved stand with beaded slippers; the
            # groom's jade jacket with a red silk sash and peony
            ('attire-bride', 'attire-bride.jpg', (42, 74, 183), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (39, 69, 176), 640, (26, 64), 2, False),
        ],
        # scene art: through the open pintu pagar to the courtyard, and the doorway at night with lanterns
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.02, 0.03, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a kamcheng / beaded slippers / a lacquered bakul sia / a tiffin carrier
        'props': ('props-sheet.jpg', (41, 72, 180), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (42, 74, 183), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (238, 241, 228),   # the brief's celadon (#EEF1E4)
        # Opening art (prompts/openings/PROMPT-PERANAKAN-OPENING.md): the gilded pintu pagar leaves
        # with a gap, a famille-rose kamcheng lid with a dark jade centre, nine pieces.
        'opening': {
            # the gap's cobalt is darker than the sheets' (~#213891). Only the leaves are kept: the
            # carved transom runs unbroken across the top (to ~15 %; the cover has its own) and the
            # tegel floor is painted under them (from ~82 %), so neither swings open with the doors,
            # and with no transom over the gap the leaves meet edge to edge when closed.
            'curtain': ('opening-curtain.jpg', (33, 56, 145), (26, 64), 2, (0.40, 0.60), (0, 0.16, 1, 0.82)),
            'seal': ('opening-seal.jpg', (36, 70, 174), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (43, 76, 182), 256, (26, 64), 2),
        },
    },
    'toraja': {
        'figures': [('', 'figures.jpg', (43, 76, 185), 900)],
        # Ukir Tongkonan (prompts/assets/PROMPT-TORAJA-ASSETS.md): sun-warmed ochre paper, the tongkonan
        # and its pa'ssura' carving in red, black, ochre and lime white, terraces and bamboo; cut-outs on
        # cobalt (~#2A48BB delivered), and the palette has no blues -> despill, with edge_fill for the
        # bamboo leaves and rice awns. The section pieces came with ochre paper round them:
        # monogram-wreath, card-corner and section-edge are the -raw deliveries with the paper that touches
        # the border flattened to the key. attire-bride-v1 (the beads under a miniature roof, which read
        # as a funeral bier) was repainted.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the tongkonan roof and carved gable ~0-26 %; terraces and bamboo from ~70 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.3, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.66, 1.0, 'top', 0.26, 1080),
        ],
        'keyed': [
            # the carved pa'ssura' oval with a sun at the top and rice at the bottom; opening ~x 23-77 %, y 21-79 %
            ('photo-ring', 'photo-ring.jpg', (42, 78, 188), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (44, 76, 189), 720, (26, 64), 2, False),
            # depth: the far misty hills and terraces from ~71 %; near bamboo and rice at both edges
            ('parallax-back', 'parallax-back.jpg', (37, 70, 178), 1080, (26, 64), 2, False, (0, 0.68, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (37, 70, 180), 1080, (26, 64), 2, False),
            # section art: a carved pa'ssura' post with bamboo and rice (~4-65 % wide), a carved rod
            # garland with rice (~37-61 % high), the carved ring with rice, a pa'ssura' L
            ('section-edge', 'section-edge.jpg', (41, 72, 173), 720, (26, 64), 2, False, (0, 0, 0.7, 1)),
            ('section-garland', 'section-garland.jpg', (41, 73, 185), 1200, (26, 64), 2, False, (0, 0.33, 1, 0.66)),
            ('monogram-wreath', 'monogram-wreath.jpg', (37, 70, 186), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (36, 70, 175), 360, (26, 64), 2, False, (0, 0, 0.68, 0.66)),
            # attire as objects: the bride's kandaure beadwork and headband on a low carved stand; the
            # groom's passapu' headcloth on a folded cloth on the same stand
            ('attire-bride', 'attire-bride.jpg', (38, 70, 166), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (37, 69, 170), 640, (26, 64), 2, False),
        ],
        # scene art: the valley seen from under a tongkonan eave, with an alang at the right; the tongkonan
        # at night, lit by small lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a carved box / a bamboo tube / a folded woven cloth / a basket of rice and coffee cherries
        'props': ('props-sheet.jpg', (30, 71, 189), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (43, 75, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'sprites_grid': (3, 2),   # (rows, columns): painted as three rows of two
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (226, 198, 136),   # the brief's ochre paper (#E2C688)
        # Opening art (prompts/openings/PROMPT-TORAJA-OPENING.md): two pa'ssura'-carved tongkonan wall
        # panels with a gap, a carved disc with a soot-black centre, nine pieces.
        # opening-curtain-raw.jpg had plain boards along both inner edges from halfway down, narrowing the
        # gap: painted to the key (opening-curtain.jpg), so the trimmed panels meet along their full height.
        'opening': {
            'curtain': ('opening-curtain.jpg', (40, 71, 187), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (35, 73, 187), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 75, 189), 256, (26, 64), 2),
        },
    },
    'aceh': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only aceh
        'figures': [('', 'figures.jpg', (42, 75, 188), 900), ('-hijab', 'figures-hijab.jpg', (44, 77, 182), 900)],
        # Kerawang Jeumpa (prompts/assets/PROMPT-ACEH-ASSETS.md): black kerawang Gayo embroidery,
        # carved rumoh Aceh wood, white bungong jeumpa and gold filigree on warm cream; cut-outs on
        # cobalt (~#2648B7 delivered). The brief keeps blue out of the art (the hills are warm
        # grey-green), so the blue despill is safe, with edge_fill for the filigree wire and fringe.
        # monogram-wreath-raw.jpg came with a white paper disc in the opening: flooded to the key
        # (monogram-wreath.jpg).
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the carved eave, the kerawang swag and its hanging jeumpa ~0-35 % (deeper than
        # the 22 % asked); the veranda railing with a black runner from ~66 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.37, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.645, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # the kerawang oval with gold wire; its opening ~x 21.6-78.2 %, y 19.8-79.8 %
            ('photo-ring', 'photo-ring.jpg', (37, 72, 183), 880, (26, 64), 2, False),
            # the carved bracket stands ~8 % in from both edges: cropped into the corner
            ('corner-tl', 'corner-tl.jpg', (39, 73, 184), 720, (26, 64), 2, False, (0.078, 0.08, 1, 1)),
            # depth: the far row of rumoh Aceh and palms from ~69 %; near jeumpa branches at both edges
            ('parallax-back', 'parallax-back.jpg', (37, 68, 176), 1080, (26, 64), 2, False, (0, 0.66, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (40, 74, 181), 1080, (26, 64), 2, False),
            # section art: a kerawang strip with a jeumpa spray from the left (~3-76 % wide, to ~80 %
            # high), a kerawang rod garland with a jeumpa (~30-70 % high), the filigree wreath, a
            # kerawang L (~8 % in from the edges, like the corner)
            ('section-edge', 'section-edge.jpg', (42, 77, 184), 720, (26, 64), 2, False, (0.025, 0, 0.8, 0.84)),
            ('section-garland', 'section-garland.jpg', (37, 74, 183), 1200, (26, 64), 2, False, (0, 0.27, 1, 0.73)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 71, 182), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (40, 71, 181), 360, (26, 64), 2, False, (0.075, 0.077, 0.62, 0.61)),
            # attire as objects: the bride's patam dhoe and gold jewellery on a folded kerawang on a
            # carved stand; the groom's kupiah meukeutop on the same stand (no rencong)
            ('attire-bride', 'attire-bride.jpg', (40, 75, 187), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (37, 72, 185), 640, (26, 64), 2, False),
        ],
        # scene art: from the carved veranda over the rice fields to a far rumoh Aceh; the veranda
        # at night under the fringed swag, lit by small brass oil lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a carved kerawang box / a brass puan with sirih leaves / a gift in kerawang / a sealed envelope
        'props': ('props-sheet.jpg', (43, 76, 189), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # jeumpa, a bud, a curled petal / a leaf, a filigree rosette, a kerawang scrap
        'sprites': ('petals-sheet.jpg', (41, 76, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (241, 233, 214),   # the paintings' cream paper
        # Opening art (prompts/openings/PROMPT-ACEH-OPENING.md): two carved door leaves with a
        # kerawang band, a gap at ~47-54 %; a gold filigree medallion with a black enamel centre;
        # nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (40, 68, 177), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (39, 74, 183), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (43, 75, 183), 256, (26, 64), 2),
            # the jeumpa (to ~35 % wide) and the leaf pair (to ~34 %) cross the thirds
            'scatter_cuts': ((0.375, 0.68), (0.355, 0.617)),
        },
    },
    'banjar': {
        # Sasirangan Emas (prompts/assets/to-do/PROMPT-BANJAR-ASSETS.md): sasirangan in Banjar
        # yellow, green and red, the rumah Bubungan Tinggi in carved wood, the river and its
        # boats, melati and kembang goyang gold on warm cream; cut-outs on cobalt (~#2848B8
        # delivered). No blue in the art (the river is tea-brown), so the blue despill is safe.
        'figures': [('', 'figures.jpg', (43, 75, 189), 900), ('-hijab', 'figures-hijab.jpg', (45, 77, 182), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the carved eave, the yellow sasirangan valance and its gold pendants ~0-36 %;
        # the palms, the boats and the river from ~62 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.37, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.60, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # the carved oval with a sasirangan sash and melati; its opening ~x 22.8-76.9 %, y 21.3-78.6 %
            ('photo-ring', 'photo-ring.jpg', (40, 72, 183), 880, (26, 64), 2, False),
            # the carved bracket with a sasirangan band, from ~1 % of the edges
            ('corner-tl', 'corner-tl.jpg', (42, 76, 187), 720, (26, 64), 2, False, (0.01, 0.02, 1, 1)),
            # depth: the far riverside row of high-roofed houses from ~64 %; near palms and melati at the edges
            ('parallax-back', 'parallax-back.jpg', (39, 71, 178), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (41, 73, 182), 1080, (26, 64), 2, False),
            # section art: a sasirangan length with palm and melati from the left; a melati garland
            # with sasirangan beads (~40-60 % high); the carved wreath; a small sasirangan L
            ('section-edge', 'section-edge.jpg', (39, 72, 180), 720, (26, 64), 2, False, (0, 0, 0.9, 0.97)),
            ('section-garland', 'section-garland.jpg', (39, 73, 181), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.64)),
            ('monogram-wreath', 'monogram-wreath.jpg', (38, 72, 180), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (38, 70, 178), 360, (26, 64), 2, False, (0.05, 0.04, 0.46, 0.43)),
            # attire as objects: the bride's yellow dress and kembang goyang on a wooden tray; the
            # groom's yellow headcloth and folded cloth on the same tray (no weapon)
            ('attire-bride', 'attire-bride.jpg', (40, 74, 183), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (36, 69, 177), 640, (26, 64), 2, False),
        ],
        # scene art: a misty river at dawn between two high-roofed houses, market boats with fruit
        # (scene-interlude-raw.jpg came with cream margins top and bottom: cropped); the riverside
        # at night, the hanging cloths and lamps
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a tanggui hat with melati / a market boat with fruit / a gift in sasirangan / a sealed envelope
        'props': ('props-sheet.jpg', (36, 73, 183), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # melati, a bud, a kembang goyang / a nipah leaf, a sasirangan square, a sasirangan ribbon
        'sprites': ('petals-sheet.jpg', (42, 74, 186), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (239, 229, 206),   # the paintings' cream paper
        # Opening (prompts/openings/to-do/PROMPT-BANJAR-OPENING.md): the carved doors of a Bubungan
        # Tinggi with melati strands, the gap at ~49-52 %; a gold kembang-goyang medallion with a
        # deep red centre; nine loose pieces (melati, a kembang goyang pin, sasirangan cloths, a
        # nipah frond, a gold petal).
        'opening': {
            'curtain': ('opening-curtain.jpg', (51, 76, 201), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (38, 71, 185), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (43, 76, 188), 256, (26, 64), 2),
        },
    },
    'jogja': {
        # Dodot Kencana (prompts/assets/PROMPT-JOGJA-ASSETS.md): the Yogyakarta Paes Ageng wedding,
        # the dodot in deep green and indigo with gold prada, the open pendopo with its green-and-
        # gold pillars, melati, kantil and kenanga, the kembar mayang, on warm cream. The dodot's
        # indigo rules out a blue key: every cut-out is on magenta (#D01C8B asked, ~#C22279
        # delivered), keyed off its own measured colour, magenta despill in the soft edge, then
        # demagenta: the palette has no pink (the cinde red is a brick red, blue under green).
        # the figures overlap (her dodot train runs under his shoe): split along the painted outlines,
        # his shoe moved back to him
        'figures': [('', 'figures.jpg', (202, 41, 130), 900, {'split': 'outlines', 'groom_dark': (0.53, 0.88, 0.68, 0.97), 'train_below': 0.86}),
                    ('-hijab', 'figures-hijab.jpg', (195, 43, 125), 900, {'split': 'outlines', 'groom_dark': (0.53, 0.88, 0.68, 0.97), 'train_below': 0.86})],
        'despill': 'magenta',
        'demagenta': True,
        # the key bled into the white melati's rims and the leaves' outlines (pink by distance, so
        # solid): strokes leaning magenta fade out
        'magenta_fade': (6, 22),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the ceiling, the dodot valance and its melati strings ~0-40 %; the kembar
        # mayang and the indigo dodot on the step from ~70 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.42, 'bottom', 0.1, 1080),
            ('hero-bottom', 'hero.jpg', 0.68, 1.0, 'top', 0.08, 1080),
        ],
        'keyed': [
            # the green-and-gold oval with melati above and a kenanga pendant below; opening ~x
            # 21.3-78.6 %, y 17.5-75.4 %
            ('photo-ring', 'photo-ring.jpg', (195, 32, 121), 880, (26, 64), 2, False),
            # a folded dodot L with a gold border and a melati string
            ('corner-tl', 'corner-tl.jpg', (199, 32, 124), 720, (26, 64), 2, False),
            # depth: joglo roofs, two trees and Merapi from ~68 %; near sawo kecik and melati at the edges
            ('parallax-back', 'parallax-back.jpg', (195, 32, 121), 1080, (26, 64), 2, False, (0, 0.62, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (193, 33, 120), 1080, (26, 64), 2, False),
            # section art: a dodot drape tied back with melati and janur; a green-and-gold garland
            # with a melati spray (~30-68 % high); the green wreath; a slim green-and-gold L
            ('section-edge', 'section-edge.jpg', (195, 31, 120), 720, (26, 64), 2, False),
            ('section-garland', 'section-garland.jpg', (197, 34, 123), 1200, (26, 64), 2, False, (0, 0.26, 1, 0.72)),
            ('monogram-wreath', 'monogram-wreath.jpg', (196, 36, 124), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (198, 36, 121), 360, (26, 64), 2, False, (0, 0, 0.6, 0.6)),
            # attire as objects: the bride's green dodot and cinde with her gold and melati on a
            # green tray; the groom's kuluk and cloths with two rings (no keris)
            ('attire-bride', 'attire-bride.jpg', (199, 35, 124), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (200, 35, 127), 640, (26, 64), 2, False),
        ],
        # scene art: the courtyard, the trees and the mountain in morning haze (the numbers in
        # the sky and the pale mountain); the cover's pendopo at night by lamplight
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.0, 0.0, 0.0, 0.0)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.0, 0.0, 0.0, 0.0)),
        ],
        # a gold covered bowl with melati / a green box / a gift in dodot with melati / a sealed indigo envelope
        'props': ('props-sheet.jpg', (200, 38, 129), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_demagenta': True,
        # the props came with cast shadows in darker magenta: set to the key before keying (unshadow)
        'magenta_shadow': (14, 12),
        # melati, a bud, a kantil / kenanga, a sawo kecik leaf, a dodot square
        'sprites': ('petals-sheet.jpg', (195, 35, 124), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (241, 231, 207),   # the paintings' cream paper #F1E7CF
        # Fixed from the deliveries (the -raw.jpg files): the scatter sheet and the groom's attire came
        # as white-outlined stickers; the key was grown over the white band up to the pieces' ink line.
        # Opening (prompts/openings/PROMPT-JOGJA-OPENING.md): the two green-and-gold leaves of a
        # regol, the gap ~46-54 %; a plate of melati round a green centre. Gemini painted the
        # plate's outer rim in the key itself, so it is clipped at the gold line round the pearls.
        'opening': {
            'curtain': ('opening-curtain.jpg', (194, 32, 124), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (197, 34, 123), 512, (26, 64), 2),
            'seal_clip': (0.4994, 0.4964, 0.300),
            'scatter': ('scatter-sheet.jpg', (198, 35, 125), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True, 'magenta_fade': (6, 22),
        },
    },
    'lampung': {
        # Tapis Emas (prompts/assets/PROMPT-LAMPUNG-ASSETS.md): a Lampung wedding: tapis in deep red,
        # rust and brown-black with gold couching and the ship motif, the Pepadun siger, the house on
        # posts, coffee, pepper and palms on a dawn bay, on shell-ivory paper; cut-outs on cobalt
        # (~#2648B8 delivered). No blue in the art, so the blue despill is safe; edge_fill for fronds.
        # Fixed from the deliveries (the -raw.jpg files): the hero's two bands, the countdown scene and
        # the desktop cover came inside a paper margin (cropped off); the photo ring came with four
        # loose gold flourishes in its corners (keep_largest); the garland came as a white-outlined
        # sticker (the key grown over the band up to its ink line).
        'figures': [('', 'figures.jpg', (40, 74, 181), 900), ('-hijab', 'figures-hijab.jpg', (41, 75, 176), 900)],
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the tapis valance with its gold points ~13-35 % (paper above); the palms, the
        # shore and the coffee from ~65 % to ~89 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.13, 0.37, 'bottom', 0.06, 1080),
            ('hero-bottom', 'hero.jpg', 0.62, 0.91, 'top', 0.2, 1080),
        ],
        'keep_largest': ('photo-ring',),
        'keyed': [
            # the red-and-gold oval with a nine-pointed crest above and coffee below
            ('photo-ring', 'photo-ring.jpg', (37, 69, 180), 880, (26, 64), 2, False),
            # a tapis-bordered L with coffee and blossoms
            ('corner-tl', 'corner-tl.jpg', (33, 68, 184), 720, (26, 64), 2, False),
            # depth: the far bay, its islands and a row of palms from ~65 %; near palm and coffee at the edges
            ('parallax-back', 'parallax-back.jpg', (38, 70, 180), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (39, 72, 182), 1080, (26, 64), 2, False),
            # section art: a tapis drape with pepper and coffee from the left; a coffee garland with a
            # small siger (~42-59 % high); the tapis-and-coffee wreath; a slim tapis L
            ('section-edge', 'section-edge.jpg', (35, 71, 184), 720, (26, 64), 2, False),
            ('section-garland', 'section-garland.jpg', (36, 72, 184), 1200, (26, 64), 2, False, (0, 0.36, 1, 0.65)),
            ('monogram-wreath', 'monogram-wreath.jpg', (39, 72, 184), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (42, 75, 190), 360, (26, 64), 2, False, (0, 0, 0.6, 0.6)),
            # attire as objects: the siger on folded tapis on a low stand; the groom's gold cap and
            # white cloth on a tray (no weapon)
            ('attire-bride', 'attire-bride.jpg', (34, 76, 193), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (36, 73, 189), 640, (26, 64), 2, False),
        ],
        # scene art: the bay at dawn from the house on posts (the numbers in the sky); the pelaminan
        # at night, the bay beyond by lamplight
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.02, 0.02, 0.02, 0.02)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.0, 0.0, 0.0, 0.0)),
        ],
        # a coffee set on a tray / a model ship with tapis / a gift in tapis / a sealed red envelope
        'props': ('props-sheet.jpg', (35, 74, 191), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # coffee blossom, cherries, a pepper spike / a palm leaf, a tapis square, a coil of gold thread
        'sprites': ('petals-sheet.jpg', (43, 76, 187), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (243, 231, 218),   # the paintings' shell-ivory paper #F3E7DA
        # Opening (prompts/openings/PROMPT-LAMPUNG-OPENING.md): two hanging lengths of tapis with the
        # ship and gold points, the gap ~46-54 %; a gold plate with a deep red centre and a crest of
        # points; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (44, 72, 184), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (39, 72, 186), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (50, 88, 190), 256, (26, 64), 2),
        },
    },
    'fern': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only fern
        'figures': [('', 'figures.jpg', (201, 40, 128), 900), ('-hijab', 'figures-hijab.jpg', (197, 39, 123), 900)],
        # Pakis Hutan (prompts/assets/PROMPT-FERN-ASSETS.md): a misty fern forest at dawn on deep
        # forest green; cut-outs on magenta (#D01C8B asked, ~#C2237D delivered): a forest in mist pulls
        # toward blue, and the palette has no pinks, so each piece keys off its own measured colour,
        # with the magenta despill in the soft edge and demagenta over every piece (as pinisi).
        # photo-ring-raw.jpg came with four loose maidenhair sprigs in its corners: flattened to the
        # key (photo-ring.jpg). scatter-sheet-raw.jpg's bottom row sat across the lower third line:
        # moved down 12 % (scatter-sheet.jpg), so the fixed 3 x 3 cut keeps each piece whole.
        # Gemini painted cast shadows on the key under the props, the clasp's stone and the
        # scatter pieces (dark magenta, solid by distance): magenta_fade lifts them and the pink
        # rims out before the unmix.
        'despill': 'magenta',
        'demagenta': True,
        'magenta_fade': (6, 22),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the canopy and its golden glow ~0-31 % (the left fronds to ~33 %); the fern bank
        # rises from ~58 % at the sides and ~72 % in the middle (the mist). The bottom band starts at
        # 60 % with a long fade (the side fronds' tips fade into it), so little of its plain ground is
        # opaque and the far fern bank (parallax-back) shows above it.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.37, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.6, 1.0, 'top', 0.25, 1080),
        ],
        'keyed': [
            # the fern-and-maidenhair oval, open between the two fiddleheads at the top; its opening
            # ~x 27-73 %, y 19-72 % (the flowers and moss fill its lower left)
            ('photo-ring', 'photo-ring.jpg', (189, 42, 124), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (194, 35, 126), 720, (26, 64), 2, False),
            # depth: the far, pale fern bank from ~63 % down (a flat haze below it); near fronds at both edges
            ('parallax-back', 'parallax-back.jpg', (198, 35, 126), 1080, (26, 64), 2, False, (0, 0.6, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (196, 36, 128), 1080, (26, 64), 2, False),
            # section art: a fern and maidenhair spray with anemones (~3-72 % wide), a fern garland
            # with a moss knot (~25-72 % high), the fern wreath with fiddleheads, a maidenhair L
            ('section-edge', 'section-edge.jpg', (193, 35, 125), 720, (26, 64), 2, False, (0, 0, 0.76, 1)),
            ('section-garland', 'section-garland.jpg', (195, 35, 126), 1200, (26, 64), 2, False, (0, 0.22, 1, 0.76)),
            ('monogram-wreath', 'monogram-wreath.jpg', (193, 40, 123), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (192, 35, 123), 360, (26, 64), 2, False, (0, 0, 0.66, 0.69)),
        ],
        # scene art: the stepping-stone path into the misty clearing (calm forest air ~24-76 % wide,
        # 16-54 % high, above the mist) and the same clearing at night with fireflies and two lanterns
        # (calm ~24-76 %, 16-64 %)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.04, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.05, 0.04, 0.05, 0.04)),
        ],
        # a brass lantern with a candle / rings on moss in a wooden bowl / a kraft gift with a frond /
        # an envelope with a moss-green seal. The lantern's glass shows the key: demagenta.
        'props': ('props-sheet.jpg', (196, 33, 122), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_demagenta': True,
        'sprites': ('petals-sheet.jpg', (196, 37, 125), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (30, 47, 37),   # the hero's ground, darker than the tile Gemini painted
        # Opening art (prompts/openings/to-do/PROMPT-FERN-OPENING.md): two walls of fronds on their own
        # dark green shade, with a clear gap ~45-56 %; a fern ring round a moss-green stone; nine pieces.
        'opening': {
            'curtain': ('opening-curtain.jpg', (183, 40, 118), (26, 64), 2, (0.40, 0.60)),
            'seal': ('opening-seal.jpg', (196, 39, 124), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (193, 37, 123), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True, 'magenta_fade': (6, 22),
        },
    },
    'terrazzo': {
        'figures': [('', 'figures.jpg', (42, 76, 184), 900), ('-hijab', 'figures-hijab.jpg', (44, 76, 176), 900)],
        # Teraso Senja (prompts/assets/PROMPT-TERRAZZO-ASSETS.md): mid-century calm at dusk on warm sand
        # paper; terrazzo, flat colour blocks (terracotta, sage, sand, peach), pills and circles, dried
        # fan-palm leaves. Cut-outs on cobalt (~#2747B6 delivered), and the palette has no blues ->
        # despill, with edge_fill for the palm fibres and bunny-tail grass. cover-bg-desktop came with an
        # arched niche (the brief rules arches out): built as delivered, waiting on a repaint.
        'despill': True,
        'edge_fill': True,
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the circle, pill and half circle on a slab ~0-20 %; a vase on a pedestal (left) and
        # bunny tails (right) from ~56 %, the terrazzo floor from ~84 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.25, 'bottom', 0.2, 1080),
            ('hero-bottom', 'hero.jpg', 0.53, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # the terrazzo oval with a terracotta disc and fan-palm leaves; opening ~x 27-73 %, y 23-77 %
            ('photo-ring', 'photo-ring.jpg', (39, 71, 184), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (38, 70, 181), 720, (26, 64), 2, False),
            # depth: near palm leaves at both edges. The far courtyard wall (parallax-back.jpg, kept) isn't
            # used: the hero's bottom band is opaque sand paper up to ~0.8 W, and lifting the paper out would
            # also lift the pale terrazzo floor, pedestal and white vases.
            ('parallax-front', 'parallax-front.jpg', (39, 71, 179), 1080, (26, 64), 2, False),
            # section art: a terrazzo pill and a sage block with palm leaves (~7-60 % wide), a terrazzo
            # bar with palms and a terracotta disc (~40-60 % high), the terrazzo ring, a terrazzo-and-sage L
            ('section-edge', 'section-edge.jpg', (39, 71, 178), 720, (26, 64), 2, False, (0, 0, 0.66, 1)),
            ('section-garland', 'section-garland.jpg', (37, 70, 178), 1200, (26, 64), 2, False, (0, 0.34, 1, 0.66)),
            ('monogram-wreath', 'monogram-wreath.jpg', (37, 71, 178), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (39, 70, 178), 360, (26, 64), 2, False, (0, 0, 0.62, 0.7)),
        ],
        # scene art: a sunlit room with a long rounded window (calm ~20-80 % wide, 20-48 % high) and the
        # cover's room at night by a globe lamp (calm ~20-80 %, 28-60 %)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.06, 0.03)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a terracotta vase with a rose and bunny tails / rings on a terrazzo dish / a sage-and-terracotta
        # gift with a palm leaf / an envelope with an ochre seal
        'props': ('props-sheet.jpg', (38, 72, 179), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'sprites': ('petals-sheet.jpg', (38, 70, 181), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (233, 224, 208),   # the hero's sand paper
        # Opening art (prompts/openings/PROMPT-TERRAZZO-OPENING.md): two terrazzo slabs with colour blocks
        # and a wide gap (~41-61 %), a terrazzo disc with a charcoal centre, nine pieces. scatter-6 (a
        # scored peach pill) read as a medicine tablet: theme.json lists scatter-3 in its place.
        'opening': {
            'curtain': ('opening-curtain.jpg', (39, 70, 176), (26, 64), 2, (0.38, 0.64)),
            'seal': ('opening-seal.jpg', (36, 66, 180), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (39, 71, 180), 256, (26, 64), 2),
        },
    },
    'sumba': {
        'figures': [('', 'figures.jpg', (199, 38, 125), 900)],
        # Ikat Kombu (prompts/assets/PROMPT-SUMBA-ASSETS.md): East Sumba hinggi and lau ikat in kombu
        # rust and indigo, the uma and the golden savanna on undyed-cotton cream. Cut-outs on magenta
        # (~#C2237A delivered): indigo is in the palette, so blue can't be keyed. Magenta despill and
        # a whole-piece demagenta clean the edges; nothing in the palette has both red and blue above
        # green. No edge_fill: with a magenta key it fades strokes leaning to the key's hue, and the
        # kombu rust leans that way.
        # attire-bride-raw.jpg came with a white sticker outline: grown out from the key over white and
        # white-to-magenta blends (the cream thread, bluer than green nowhere, is untouched) into
        # attire-bride.jpg. monogram-wreath-raw.jpg had a pale disc in the opening: flooded to the key.
        # Unused retakes: petals-sheet-v1-stickers, parallax-back-v2-outlined, section-edge-v1-outlined.
        'despill': 'magenta',
        'demagenta': True,
        # the props came with cast shadows in darker magenta, ringed by a dark line: set to the key
        # before keying (unshadow)
        'magenta_shadow': (14, 12),
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the hanging hinggi and its tassels ~4-26 % (above it, stubs of the cover's side
        # cloths: cropped away, so the band starts at the cloth); the savanna, an uma and lontar
        # palms from ~67 %.
        'bands': [
            ('hero-top', 'hero.jpg', 0.035, 0.28, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.65, 1.0, 'top', 0.1, 1080),
        ],
        'keyed': [
            # the rectangular ikat-band frame with tassels; its opening ~x 21-79 %, y 19-73 %
            ('photo-ring', 'photo-ring.jpg', (198, 38, 126), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (194, 36, 121), 720, (26, 64), 2, False, (0.03, 0.03, 1, 1)),
            # depth: a pale savanna ridge with two far uma from ~43 %; the tall cream ground below
            # it is cut at 70 % (the opaque bottom band covers the rest); near grass and a lontar
            # leaf at both edges
            ('parallax-back', 'parallax-back.jpg', (200, 32, 126), 1080, (26, 64), 2, False, (0, 0.4, 1, 0.7)),
            ('parallax-front', 'parallax-front.jpg', (196, 35, 122), 1080, (26, 64), 2, False),
            # section art: a hanging indigo hinggi with grass (~1-70 % wide, to ~86 % high), an ikat
            # band garland with cotton (~31-61 % high), the ikat ring with cotton and tassels, an ikat L
            ('section-edge', 'section-edge.jpg', (188, 34, 120), 720, (26, 64), 2, False, (0.012, 0, 0.74, 0.88)),
            ('section-garland', 'section-garland.jpg', (191, 31, 121), 1200, (26, 64), 2, False, (0, 0.27, 1, 0.65)),
            ('monogram-wreath', 'monogram-wreath.jpg', (194, 35, 122), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (193, 35, 122), 360, (26, 64), 2, False, (0.035, 0.035, 0.56, 0.69)),
            # attire as objects: the bride's folded lau with a woven sash on a low stand; the groom's
            # folded hinggi with a tiara headcloth on the same stand
            ('attire-bride', 'attire-bride.jpg', (194, 35, 123), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (194, 36, 122), 640, (26, 64), 2, False),
        ],
        # scene art: cloths on a line between two posts over the savanna, an uma on the hill (painted
        # as a panel under plain paper: the paper is lifted out, so the gold sky fades into the page;
        # calm in the sky); the uma at dusk under the hanging hinggi, its doorway lit
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.03, 0.03, 0.03, 0.03), (248, 241, 222)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.03, 0.04, 0.03)),
        ],
        # a woven lontar box / folded ikat cloths / a gift wrapped in ikat / a tied envelope
        'props': ('props-sheet.jpg', (194, 38, 122), 360, (26, 64), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        # two tassels and a grass seed head / a wildflower, a cotton boll and a lontar leaflet
        'sprites': ('petals-sheet.jpg', (200, 36, 124), 'petal', 96, (26, 64), (2, 2, 2, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (248, 241, 222),   # the paintings' cotton paper (lighter than the brief's #EBDDC3)
        # Opening art (prompts/openings/PROMPT-SUMBA-OPENING.md): two hanging hinggi under a woven
        # band with a gap at ~47-53 %, a woven clasp with a smooth wooden centre, nine pieces.
        'opening': {
            # the cloths end at ~85 % with key below: cropped under the tassels, so the closed veil
            # covers the screen to the bottom
            'curtain': ('opening-curtain.jpg', (193, 32, 124), (26, 64), 2, (0.40, 0.60), (0, 0, 1, 0.862)),
            'seal': ('opening-seal.jpg', (203, 37, 125), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (197, 42, 129), 256, (26, 64), 2),
            # the top-left piece ends on the one-third line: cut at the gaps
            'scatter_cuts': ((0.35, 0.65), (0.36, 0.64)),
            'despill': 'magenta', 'edge_fill': False, 'demagenta': True,
        },
    },
    'dayak': {
        # the painted couple (prompts/figures), keyed flat: build with --figures-only dayak
        'figures': [('', 'figures.jpg', (202, 39, 131), 900)],
        # Cut-outs on magenta (#D01C8B asked): the beads include turquoise and the river is
        # grey-teal, so blue can't be keyed. The first chat delivered a duller ~#B5357E, the
        # section and scene chats ~#C8277F: each piece keys off its own measured colour.
        # Magenta despill in the soft edge only, so the red beads keep their colour.
        'despill': 'magenta',
        'opaque': [
            ('cover-bg', 'cover-bg-portrait.jpg', 1080, ('avif', 'webp', 'jpg')),
            ('cover-bg-desktop', 'cover-bg-desktop.jpg', 1920, ('avif', 'webp', 'jpg')),
        ],
        # hero.jpg: the carved eave board and its bead swags ~3-30 %; ferns rise at the sides
        # from ~65 %, the lampit and orchids fill from ~81 %. Between them plain straw paper.
        'bands': [
            ('hero-top', 'hero.jpg', 0.0, 0.34, 'bottom', 0.08, 1080),
            ('hero-bottom', 'hero.jpg', 0.62, 1.0, 'top', 0.06, 1080),
        ],
        'keyed': [
            # an oval rattan hoop with carved scrolls and a hornbill finial; opening ~x 22-78 %, y 19-71 %
            ('photo-ring', 'photo-ring.jpg', (177, 53, 128), 880, (26, 64), 2, False),
            ('corner-tl', 'corner-tl.jpg', (180, 58, 116), 720, (26, 64), 2, False),
            # Depth: the river and longhouse from ~60 % down (its water is a pale key-and-mist
            # blend: a wide ramp, so it despills); ferns and a black orchid down both edges.
            ('parallax-back', 'parallax-back.jpg', (181, 53, 121), 1080, (60, 150), 2, False, (0, 0.58, 1, 1)),
            ('parallax-front', 'parallax-front.jpg', (177, 56, 129), 1080, (26, 64), 2, False),
            # Section art: a fern spray with bead strands and green orchids (~0-80 % wide), a
            # carved band garland (~38-61 % high), the hoop wreath, a small carved L.
            ('section-edge', 'section-edge.jpg', (195, 40, 128), 720, (26, 64), 2, False, (0, 0.01, 0.82, 0.96)),
            ('section-garland', 'section-garland.jpg', (198, 37, 128), 1200, (26, 64), 2, False, (0, 0.33, 1, 0.66)),
            ('monogram-wreath', 'monogram-wreath.jpg', (193, 46, 127), 640, (26, 64), 2, False),
            ('card-corner', 'card-corner.jpg', (197, 34, 127), 360, (26, 64), 2, False, (0, 0, 0.62, 0.62)),
            # Scene art: a beaded headband and bead collar on black cloth on a carved stand; a
            # beaded bark-cloth vest on another.
            ('attire-bride', 'attire-bride.jpg', (204, 42, 129), 640, (26, 64), 2, False),
            ('attire-groom', 'attire-groom.jpg', (202, 42, 129), 640, (26, 64), 2, False),
        ],
        # Scene art: under a longhouse veranda beam with bead strands, the river and a far
        # longhouse; calm ~20-80 % wide, 45-85 % high. The longhouse veranda at night under a
        # carved board, lit by two lamps; calm ~18-82 %, 27-63 %. (The first C1 came back with
        # painted words: masters/scene-interlude-rejected.jpg, unused.)
        'scenes': [
            ('scene-interlude', 'scene-interlude.jpg', 1080, (0.04, 0.04, 0.05, 0.04)),
            ('closing-scene', 'closing-scene.jpg', 1080, (0.04, 0.05, 0.05, 0.05)),
        ],
        # sape, anjat basket, beaded pouch on a tray, gong on a mat. Their cast shadows came as
        # darker magenta: a wider ramp drops them, and demagenta clears what's left at the edges.
        'props': ('props-sheet.jpg', (200, 39, 131), 360, (48, 120), 2, ('prop-1', 'prop-2', 'prop-3', 'prop-4')),
        'props_demagenta': True,
        # 2 x 3: a bead strand, a fern fiddlehead, a black orchid / a bead tassel, a leaf, a rattan curl
        'sprites': ('petals-sheet.jpg', (189, 58, 138), 'petal', 96, (26, 64), (2, 2, 3, 2, 2, 2), False),
        'texture': ('texture.jpg', 512, 70),
        'texture_tint': (245, 235, 216),
        # Opening art (prompts/openings/PROMPT-DAYAK-OPENING.md), on magenta: strands of Dayak
        # beads under carved black boards (see-through by nature; magenta margins at the sides:
        # cropped), a beadwork disc with a black centre, nine pieces. Magenta despill.
        'opening': {
            'curtain': ('opening-curtain.jpg', (193, 35, 127), (26, 64), 2, (0.40, 0.60), (0.05, 0.03, 0.95, 1)),
            'seal': ('opening-seal.jpg', (199, 37, 129), 512, (26, 64), 2),
            'scatter': ('scatter-sheet.jpg', (197, 42, 132), 256, (26, 64), 2),
            'despill': 'magenta', 'edge_fill': False,
        },
    },
}

QUALITY = {'avif': 52, 'webp': 78, 'jpg': 82}


def save_all(img, out, name, formats, quality=None):
    q = {**QUALITY, **(quality or {})}
    paths = []
    for fmt in formats:
        p = out / f'{name}.{fmt}'
        if fmt == 'jpg':
            img.convert('RGB').save(p, 'JPEG', quality=q['jpg'], optimize=True, progressive=True)
        elif fmt == 'webp':
            img.save(p, 'WEBP', quality=q['webp'], method=6)
        else:
            img.save(p, 'AVIF', quality=q['avif'])
        paths.append(p)
    return paths


def resize_w(img, width):
    if img.width <= width:
        return img
    return img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)


def unmix(cut, raw, bg, colour, tol=28):
    """Thin light strokes (a one-pixel gold thread, the soft rim of a white petal) are blends of the key
    and one pale colour: on the line from the key to that colour, so the blue clean-up reads them as
    spill and fades them. Where a pixel sits on that line (within `tol`), take `colour` with the share
    of it the pixel holds as its alpha."""
    a = np.asarray(raw.convert('RGB')).astype(np.float32)
    bg = np.array(bg, np.float32)
    v = np.array(colour, np.float32) - bg
    d = a - bg
    t = (d @ v) / (v @ v)
    resid = np.linalg.norm(d - t[..., None] * v, axis=2)
    on = (resid < tol) & (t > 0.06) & (t < 0.97)
    rgba = np.asarray(cut).copy()
    rgba[on, :3] = np.array(colour, np.uint8)
    rgba[on, 3] = np.clip(t[on] * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba)


def demagenta(img):
    """Magenta despill for a cut-out keyed off magenta with the plain key: where red
    and blue both exceed green (the key showing through glass, or fringing an edge),
    both are pulled back to green's level, so pink glass reads as clear warm glass.
    Gold, cream and blue-grey (blue at or under green) are untouched."""
    a = np.asarray(img.convert('RGBA')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    excess = np.clip(np.minimum(r, b) - g, 0, None)
    a[..., 0] = r - excess
    a[..., 2] = b - excess
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def unshadow(raw, bg, fade):
    """A magenta key's painted cast shadow (darker magenta under an object, ringed by a thin
    dark line) is not the key colour, so the key keeps it. In a palette where nothing has both
    red and blue above green, such pixels are key or shadow: on the raw painting, the clearly
    magenta ones (min(red, blue) - green over fade[0]) and, grown from them for fade[1] pixels,
    any that lean magenta at all (the shadow's outline) are set to the key colour."""
    a = np.asarray(raw.convert('RGB')).astype(np.int16)
    lean = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    mask = lean > fade[0]
    for _ in range(fade[1]):
        mask |= ndi.binary_dilation(mask) & (lean > 0)
    a[mask] = bg
    return Image.fromarray(a.astype(np.uint8))


def key(img, bg, ramp, close, fill=False, despill=False, edge_fill=False, spill=(14, 40), fade=None):
    """RGBA cut-out of `img` from a flat background colour `bg`. `despill`
    (blue-screen art): cap blue at max(red, green), removing the background's
    tint from translucent watercolour. Only for palettes with no true blues.
    `despill='magenta'`: in the soft edge, where both red and blue exceed green,
    pull them down by the excess (for palettes with indigo, where blue can't be capped).
    `edge_fill`: the soft edge takes the colour of the nearest solid pixel (only its
    alpha is kept), for feathery art (pampas) whose hairs unmix to a dark fringe; with
    blue despill it also fades strokes that are clearly bluer than red or green, and with
    any other key, strokes whose colour leans towards the key's hue (`spill`: where the
    fade starts and how wide it is; a pack whose art is far from the key can go tighter).
    `fade` (start, width), for a magenta key in a palette with no pinks, reds or purples:
    painted colours whose red and blue both exceed green by more than `start` fade out over
    `width`, so cast shadows painted on the key (dark magenta, solid by distance) and the
    rims between art and key go, while kraft, gold and wood (blue under green) stay."""
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    bg = np.array(bg, np.float32)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    lo, hi = ramp
    alpha = np.clip((dist - lo) / (hi - lo), 0, 1)
    if close:
        solid = ndi.binary_closing(alpha > 0.5, iterations=close)
        if fill:   # dark petals enclosed by brighter edges are flower, not background
            solid = ndi.binary_fill_holes(solid)
        solid = ndi.binary_erosion(solid, iterations=1)   # keep the soft edge from the ramp
        alpha = np.maximum(alpha, solid.astype(np.float32))
    if edge_fill and despill is True:
        # Blue-screen art with no blues of its own: strokes clearly bluer than they are
        # red or green are key mixed into the paint (painted hair tips), so they fade.
        spill = a[..., 2] - np.maximum(a[..., 0], a[..., 1])
        alpha = np.minimum(alpha, np.clip(1 - (spill - 8) / 40, 0, 1))
    elif edge_fill:
        # Any other key (orange): strokes whose colour leans towards the key's hue are
        # key anti-aliased into the paint (outlines along a silhouette), so they fade.
        k = bg - bg.mean()
        lean = ((a - a.mean(2, keepdims=True)) * (k / np.linalg.norm(k))).sum(2)
        alpha = np.minimum(alpha, np.clip(1 - (lean - spill[0]) / spill[1], 0, 1))
    if fade:
        alpha = np.minimum(alpha, np.clip(1 - (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - fade[0]) / fade[1], 0, 1))
    alpha = ndi.gaussian_filter(alpha, 0.6)
    # Unmix: observed = alpha*fg + (1-alpha)*bg  ->  fg = (observed - (1-alpha)*bg) / alpha
    safe = np.maximum(alpha, 1e-3)[..., None]
    fg = np.clip((a - (1 - alpha[..., None]) * bg) / safe, 0, 255)
    if despill == 'magenta':   # edges only: the art's own pinks are solid, so they keep their colour
        excess = np.maximum(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1], 0) * (alpha < 0.995)
        fg[..., 0] -= excess
        fg[..., 2] -= excess
    elif despill:
        fg[..., 2] = np.minimum(fg[..., 2], np.maximum(fg[..., 0], fg[..., 1]))
    if edge_fill:
        solid = alpha >= 0.95
        if solid.any():
            _, (iy, ix) = ndi.distance_transform_edt(~solid, return_indices=True)
            fg = np.where(solid[..., None], fg, fg[iy, ix])
    fg = np.where(alpha[..., None] > 0.02, fg, 0)
    rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba)


def split_by_shape(cut, erode=0):
    """The bride (left) and groom (right) of a figures cut-out as two images, by their
    separate shapes; None when they touch (one shape holds most of the art). `erode`
    (px) finds the shapes on a thinned mask, for a pair that only kisses (a pampas tip
    on the groom's sleeve); every pixel then goes to the nearer of the two."""
    from scipy import ndimage
    mask = np.asarray(cut.getchannel('A')) > 40
    labels, n = ndimage.label(ndimage.binary_erosion(mask, iterations=erode) if erode else mask)
    if n < 2:
        return None
    sizes = ndimage.sum(mask, labels, range(1, n + 1))
    big = np.argsort(sizes)[::-1][:2] + 1
    if sizes[big[1] - 1] < 0.2 * sizes[big[0] - 1]:
        return None   # the second shape is a scrap, not a person: they touch
    cx = [ndimage.center_of_mass(mask, labels, i)[1] for i in big]
    left, right = (big if cx[0] < cx[1] else big[::-1])
    # every other patch (a loose flower, a veil wisp) joins the nearer of the two
    dl = ndimage.distance_transform_edt(labels != left)
    dr = ndimage.distance_transform_edt(labels != right)
    owner = np.where(dl <= dr, left, right)
    a = np.asarray(cut)
    out = []
    for who in (left, right):
        keep = (owner == who) & mask
        img = a.copy()
        img[..., 3] = np.where(owner == who, a[..., 3], 0)
        out.append(Image.fromarray(img))
    return out


def split_outlines(cut, groom_dark=None, train_below=None, top=0.02, bottom=0.28):
    """The bride (left) and groom (right) of a figures cut-out that overlap (her bouquet over his
    arm, her train under his shoe), split along the painted outlines: seeds on the two heads and
    shoulders (rows top..bottom of the art, apart there) grow over the image's gradient, so the cut
    follows the ink lines where they meet; the key can't flood in. `groom_dark` (x0, y0, x1, y1):
    solid dark paint there (his shoe on her train) is moved to him after the split. A scrap cut off
    from one body goes to the other. `train_below` (fraction of the art's height): under that line,
    green or gold paint given to him is her train (his legs are trousers, skin and shoes). Each gets
    the parts painted in front."""
    a = np.asarray(cut).astype(np.float32)
    alpha = a[..., 3] > 40
    h, w = alpha.shape
    ys = np.where(alpha.any(1))[0]
    y0, y1 = ys.min(), ys.max()
    band = np.zeros_like(alpha)
    band[int(y0 + top * (y1 - y0)):int(y0 + bottom * (y1 - y0))] = True
    lab, n = ndi.label(alpha & band)
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    if n < 2:
        return None
    big = np.argsort(sizes)[::-1][:2] + 1
    cx = [ndi.center_of_mass(lab == i)[1] for i in big]
    left, right = (big if cx[0] < cx[1] else big[::-1])
    markers = np.zeros((h, w), np.int16)
    markers[ndi.binary_erosion(lab == left, iterations=4)] = 1
    markers[ndi.binary_erosion(lab == right, iterations=4)] = 2
    markers[~ndi.binary_dilation(alpha, iterations=2)] = 3
    lum = a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    grad = np.hypot(ndi.sobel(lum, 0), ndi.sobel(lum, 1))
    grad = np.clip(grad / max(grad.max(), 1) * 254, 0, 254).astype(np.uint8)
    grad[~alpha] = 255
    seg = ndi.watershed_ift(grad, markers)
    if groom_dark:
        x0, yb0, x1, yb1 = groom_dark
        lum0 = a[..., :3].mean(2)
        box = np.zeros_like(alpha)
        box[int(yb0 * h):int(yb1 * h), int(x0 * w):int(x1 * w)] = True
        shoe = ndi.binary_opening(box & alpha & (lum0 < 60), iterations=3)
        seg[ndi.binary_dilation(shoe, iterations=3) & alpha & (lum0 < 90)] = 2
    if train_below:
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        cloth = ((g > r + 8) & (g > b)) | ((g > b + 60) & (r - g < 45))   # dodot green, prada gold (not skin)
        low = np.zeros_like(alpha)
        low[int(y0 + train_below * (y1 - y0)):] = True
        seg[(seg == 2) & low & cloth & alpha] = 1
        his = (seg == 2) & alpha
        thin = his & low & ~ndi.binary_opening(his, iterations=4)   # a stroke trailing off his shoe
        seg[thin] = 1
    for k, other in ((2, 1), (1, 2)):
        lab_k, n_k = ndi.label((seg == k) & alpha)
        if n_k > 1:
            main = 1 + int(np.argmax(ndi.sum(np.ones_like(lab_k), lab_k, range(1, n_k + 1))))
            seg[(lab_k > 0) & (lab_k != main)] = other
    out = []
    for k in (1, 2):
        img = a.copy()
        img[..., 3] = np.where(seg == k, a[..., 3], 0)
        out.append(Image.fromarray(img.astype(np.uint8)))
    return out


def build_figures(cfg, src, out):
    """The painted bride and groom (prompts/figures): per set ('' or '-hijab'), one
    painting of the bride (left) and groom (right) standing apart on the key colour.
    Kept whole as the couple for the hero, then split at the widest empty column near
    the middle for the profiles. Recipe entries: (suffix, master, key rgb, width[, opts]);
    opts can set 'despill' for a key other than the pack's usual one (Gebyok Sogan's teal),
    and 'edge_fill': False where the pack's hue fade would eat skin (an orange or magenta key)."""
    written = []
    for suffix, master, bg, width, *opts in cfg.get('figures', []):
        o = opts[0] if opts else {}
        raw = Image.open(src / master).convert('RGB')
        cut = key(raw, bg, (26, 64), 2, False, o.get('despill', cfg.get('despill', False)),
                  o.get('edge_fill', cfg.get('edge_fill', False)), cfg.get('spill', (14, 40)))
        if o.get('drop_top'):   # art Gemini hung from the top edge (Wisteria Lila's wisteria): not the couple
            from scipy import ndimage
            arr = np.asarray(cut).copy()
            labels, _ = ndimage.label(arr[..., 3] > 8)
            for lab in set(np.unique(labels[:3])) - {0}:
                arr[labels == lab, 3] = 0
            cut = Image.fromarray(arr)
        if 'magenta_shadow' in cfg or cfg.get('props_demagenta'):
            cut = demagenta(cut)
        filled = (np.asarray(cut.getchannel('A')) > 40).sum(0)
        w = len(filled)
        mid = slice(round(w * 0.3), round(w * 0.7))   # the gap is near the middle, not at the margins
        empty = filled[mid] <= 2
        if o.get('split') == 'outlines':   # they overlap: cut along the painted outlines
            parts = split_outlines(cut, o.get('groom_dark'), o.get('train_below'))
            if not parts:
                raise SystemExit(f'{master}: no two heads apart to start the split from')
            written += save_all(resize_w(trim(cut), width), out, f'figure-couple{suffix}', ('avif', 'webp'))
            for part, img in zip(('bride', 'groom'), parts):
                written += save_all(resize_w(trim(img), width // 2), out, f'figure-{part}{suffix}', ('avif', 'webp'))
            continue
        if o.get('split_erode') or not empty.any():
            # no straight empty column (a veil flaring under the groom's arm): split by shape
            # instead, when the two figures don't touch: each separate patch of art goes to
            # whichever of the two largest shapes is nearer, left = bride
            parts = split_by_shape(cut, o.get('split_erode', 0))
            if not parts:
                raise SystemExit(f'{master}: the two figures touch; ask Gemini for a clear gap between them')
            written += save_all(resize_w(trim(cut), width), out, f'figure-couple{suffix}', ('avif', 'webp'))
            for part, img in zip(('bride', 'groom'), parts):
                written += save_all(resize_w(trim(img), width // 2), out, f'figure-{part}{suffix}', ('avif', 'webp'))
            continue
        runs, start = [], None   # runs of empty columns: (length, start, end)
        for i, e in enumerate(list(empty) + [False]):
            if e and start is None:
                start = i
            elif not e and start is not None:
                runs.append((i - start, start, i))
                start = None
        _, a0, a1 = max(runs)
        split = mid.start + (a0 + a1) // 2
        # written only once the split is sure, so a painting without a gap leaves nothing behind
        written += save_all(resize_w(trim(cut), width), out, f'figure-couple{suffix}', ('avif', 'webp'))
        for part, box in (('bride', (0, 0, split, cut.height)), ('groom', (split, 0, cut.width, cut.height))):
            written += save_all(resize_w(trim(cut.crop(box)), width // 2), out, f'figure-{part}{suffix}', ('avif', 'webp'))
    return written


def build_opening(cfg, src, out):
    """Opening art: a curtain cut into halves at its gap, a seal, a 3x3 scatter sheet."""
    written, info = [], {}
    clean = demagenta if cfg.get('demagenta') else (lambda im: im)
    # Key settings: blue despill and edge fill by default (cobalt keys); a pack on another
    # key gives its own ('despill', 'edge_fill', 'spill'), as for its other cut-outs.
    kk = (cfg.get('despill', True), cfg.get('edge_fill', True), cfg.get('spill', (14, 40)), cfg.get('magenta_fade'))
    if 'curtain' in cfg:
        master, bg, ramp, close, (g0, g1), *crop = cfg['curtain']
        raw = Image.open(src / master).convert('RGB')
        if crop:   # (x0, y0, x1, y1) fractions: drop key left along the outer edges
            x0, y0, x1, y1 = crop[0]
            raw = raw.crop((round(x0 * raw.width), round(y0 * raw.height), round(x1 * raw.width), round(y1 * raw.height)))
        cut = key(raw, bg, ramp, close, False, *kk)
        a = np.asarray(cut).astype(np.float32)
        if 'curtain_white' in cfg:   # paper painted behind the lower strands: lifted out too
            rgb = np.asarray(raw).astype(np.float32)
            a[..., 3] *= np.clip((np.linalg.norm(rgb - np.array(cfg['curtain_white']), axis=2) - 14) / 26, 0, 1)
            if cfg.get('curtain_no_warm'):   # a palette with no warm colours: the peach seams go
                a[..., 3] *= np.clip(1 - (rgb[..., 0] - rgb[..., 2] - 12) / 18, 0, 1)
        if 'curtain_warm_hair' in cfg:   # warm feathery art (pampas): hair tips blended with
            # the key are opaque enough to count as art and show a violet fringe. Neither the
            # pampas nor the eucalyptus has blue above its green, so strokes where it is are key:
            # fade them, and give what is left the colour of the nearest true hair or leaf.
            # (ratio, start, width): fade from blue - ratio * green = start, over width.
            rgb = np.asarray(raw).astype(np.float32)
            ratio, lo_, span = cfg['curtain_warm_hair']
            blue = rgb[..., 2] - ratio * rgb[..., 1]
            a[..., 3] *= np.clip(1 - (blue - lo_) / span, 0, 1)
            warm = (blue < lo_) & (a[..., 3] > 240)
            if warm.any():
                _, (iy, ix) = ndi.distance_transform_edt(~warm, return_indices=True)
                a[..., :3] = np.where(warm[..., None], a[..., :3], a[iy, ix, :3])
        alpha = a[..., 3] / 255
        h, w = alpha.shape
        # the seam: within the gap range, the column the art covers least (the valance
        # runs across the top, so the gap is never fully empty)
        lo, hi = round(g0 * w), round(g1 * w)
        cov = (alpha[:, lo:hi] > 0.5).sum(0)
        # the middle of the widest run of the least-covered columns, so a wide gap is
        # shared evenly between the halves
        best = np.flatnonzero(cov == cov.min())
        runs = np.split(best, np.flatnonzero(np.diff(best) > 1) + 1)
        run = max(runs, key=len)
        seam = lo + int(run[len(run) // 2])
        feather = 4
        ramp_l = np.clip((seam + feather - np.arange(w)) / (2 * feather), 0, 1)
        for side, keep, box in (('l', ramp_l, (0, 0, seam + feather, h)),
                                ('r', 1 - ramp_l, (seam - feather, 0, w, h))):
            half = a.copy()
            half[..., 3] *= keep[None, :]
            img = clean(Image.fromarray(half.astype(np.uint8)).crop(box))
            # Trim the empty columns on the seam side (a wide painted gap), so the art
            # reaches the half's inner edge and the closed halves meet with no strip between.
            filled = np.flatnonzero((np.asarray(img.getchannel('A')) > 12).mean(0) > 0.02)
            if filled.size:
                img = img.crop((0, 0, filled[-1] + 1, img.height)) if side == 'l' else img.crop((filled[0], 0, img.width, img.height))
            # on screen for about a second, moving, and on the first paint's path: lighter
            written += save_all(img, out, f'opening-curtain-{side}', ('avif', 'webp'), {'avif': 38, 'webp': 64})
            info[f'opening-curtain-{side}'] = img.size
        info['seam'] = round(seam / w, 4)
    if 'seal' in cfg:
        master, bg, width, ramp, close = cfg['seal']
        raw = Image.open(src / master).convert('RGB')
        if 'seal_clip' in cfg:   # (cx, cy, r) fractions of the width: a rim Gemini painted in the
            # key colour itself goes; outside the circle becomes plain key, so the plate ends there
            cx, cy, r = (f * raw.width for f in cfg['seal_clip'])
            yy, xx = np.mgrid[:raw.height, :raw.width]
            arr = np.asarray(raw).copy()
            arr[np.hypot(xx - cx, yy - cy) > r] = bg
            raw = Image.fromarray(arr)
        img = clean(resize_w(trim(key(raw, bg, ramp, close, False, *kk)), width))
        written += save_all(img, out, 'opening-seal', ('avif', 'webp'))
        info['opening-seal'] = img.size
    if 'scatter' in cfg:
        master, bg, size, ramp, close = cfg['scatter']
        raw = Image.open(src / master).convert('RGB')
        cw, ch = raw.width // 3, raw.height // 3
        # 'scatter_inset' (fraction of a cell): skip lines painted between the cells
        ix, iy = round(cfg.get('scatter_inset', 0) * cw), round(cfg.get('scatter_inset', 0) * ch)
        # 'scatter_cuts': ((x1, x2), (y1, y2)) fractions, for a sheet whose pieces cross the thirds;
        # the cells are then split at those gaps instead
        xs, ys = cfg.get('scatter_cuts', ((1 / 3, 2 / 3), (1 / 3, 2 / 3)))
        xs = [0, *(round(f * raw.width) for f in xs), raw.width]
        ys = [0, *(round(f * raw.height) for f in ys), raw.height]
        boxes = cfg.get('scatter_boxes')   # nine (x0, y0, x1, y1) fractions, for pieces that cross any grid
        for i in range(9):
            x, y, x1, y1 = xs[i % 3], ys[i // 3], xs[i % 3 + 1], ys[i // 3 + 1]
            if boxes:
                x, y, x1, y1 = (round(f * d) for f, d in zip(boxes[i], (raw.width, raw.height) * 2))
            piece = clean(trim(key(raw.crop((x + ix, y + iy, x1 - ix, y1 - iy)), bg, ramp, close, False, *kk)))
            piece.thumbnail((size, size), Image.LANCZOS)
            written += save_all(piece, out, f'scatter-{i + 1}', ('avif', 'webp'))
            info[f'scatter-{i + 1}'] = piece.size
    return written, info


def trim(img, pad=8):
    box = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if not box:
        return img
    x0, y0, x1, y1 = box
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))


def seamless(img, size):
    """A tile that repeats without seams: the centre of the image, blended
    towards a half-offset copy (whose edges wrap continuously) near the edges."""
    s = min(img.size)
    a = np.asarray(img.convert('RGB').crop((0, 0, s, s)).resize((size, size), Image.LANCZOS)).astype(np.float32)
    b = np.roll(a, (size // 2, size // 2), (0, 1))
    y, x = np.mgrid[0:size, 0:size] / (size - 1) * 2 - 1
    edge = np.clip((np.maximum(abs(x), abs(y)) - 0.55) / 0.4, 0, 1)[..., None]
    return Image.fromarray((a * (1 - edge) + b * edge).astype(np.uint8))


def synth_texture(size, rgb, grain, weave, mottle, seed=7):
    """A seamless fabric tile when no painted texture exists: fine grain, a faint
    over/under weave and soft mottling, all periodic in the tile (wrap-mode
    blurs, weave periods that divide the size), so it repeats without seams."""
    rng = np.random.default_rng(seed)
    fine = ndi.gaussian_filter(rng.standard_normal((size, size)), 0.6, mode='wrap')
    soft = ndi.gaussian_filter(rng.standard_normal((size, size)), 24, mode='wrap')
    soft /= soft.std() or 1
    y, x = np.mgrid[0:size, 0:size]
    cloth = np.sin(2 * np.pi * x / 4) * np.sin(2 * np.pi * y / 4)
    lum = grain * fine / (fine.std() or 1) + weave * cloth + mottle * soft
    tile = np.clip(np.array(rgb, np.float32)[None, None, :] + lum[..., None] * np.array([0.6, 1.0, 0.8]), 0, 255)
    return Image.fromarray(tile.astype(np.uint8))


OG_SIZE = (1200, 630)


def make_og_template(src, out):
    """The base of the pack's WhatsApp/Facebook link preview (og.py draws the
    names on it): the desktop cover painting, centre-cropped to 1200x630. Its
    calm centre is where the text goes (theme.json -> og.box)."""
    master = src / 'cover-bg-desktop.jpg'
    if not master.exists():
        return []
    img = Image.open(master).convert('RGB')
    w, h = img.size
    target = OG_SIZE[0] / OG_SIZE[1]
    if w / h > target:   # too wide: trim the sides equally
        cw = round(h * target)
        img = img.crop(((w - cw) // 2, 0, (w - cw) // 2 + cw, h))
    else:                # too tall: trim top and bottom equally
        ch = round(w / target)
        img = img.crop((0, (h - ch) // 2, w, (h - ch) // 2 + ch))
    img = img.resize(OG_SIZE, Image.LANCZOS)
    p = out / 'og-template.jpg'
    img.save(p, 'JPEG', quality=84, optimize=True, progressive=True)
    return [p]


def build(pack):
    cfg = PACKS[pack]
    src = ROOT / 'design' / 'packs' / pack / 'masters'
    out = ROOT / 'frontend' / 'src' / 'themes' / 'packs' / pack / 'assets'
    out.mkdir(parents=True, exist_ok=True)
    written = []

    for name, master, width, formats in cfg.get('opaque', []):
        img = resize_w(Image.open(src / master).convert('RGB'), width)
        written += save_all(img, out, name, formats)

    for name, master, y0, y1, edge, fade, width, *paper in cfg.get('bands', []):
        img = Image.open(src / master).convert('RGB')
        band = resize_w(img.crop((0, round(y0 * img.height), img.width, round(y1 * img.height))), width)
        # optional paper colour: lifted out with a soft key, so a depth layer can stand
        # behind the band's art (between a railing's balusters) instead of above it
        cut = np.asarray(key(band, paper[0], (8, 48), 0).getchannel('A')) / 255 if paper else 1
        h = band.height
        from_top = np.clip(np.arange(h) / max(fade * h, 1), 0, 1)
        from_bottom = np.clip((h - 1 - np.arange(h)) / max(fade * h, 1), 0, 1)
        # 'both': a free-floating strip (a depth layer) fades at both edges
        # 'none': an opaque slice the pack's CSS repeats between the bands (a wall that runs on)
        ramp = {'top': from_top, 'bottom': from_bottom, 'both': np.minimum(from_top, from_bottom),
                'none': np.ones(h)}[edge]
        ramp = ramp * ramp * (3 - 2 * ramp)   # smoothstep: no visible edge where the fade starts
        alpha = (np.repeat(ramp[:, None], band.width, 1) * cut * 255).astype(np.uint8)
        band.putalpha(Image.fromarray(alpha))
        written += save_all(band, out, name, ('avif', 'webp'))

    for name, master, bg, width, ramp, close, fill, *crop in cfg.get('keyed', []):
        raw = Image.open(src / master).convert('RGB')
        for x0, y0, x1, y1 in cfg.get('clear', {}).get(name, []):
            raw.paste(tuple(bg), (round(x0 * raw.width), round(y0 * raw.height), round(x1 * raw.width), round(y1 * raw.height)))
        if crop:   # (x0, y0, x1, y1) fractions: drop parts of the canvas that aren't flat background
            x0, y0, x1, y1 = crop[0]
            raw = raw.crop((round(x0 * raw.width), round(y0 * raw.height), round(x1 * raw.width), round(y1 * raw.height)))
        plain = name in cfg.get('plain', ())   # art with real blues of its own (water, sky): no blue clean-up
        # pieces painted on cobalt in a pack whose older cut-outs were keyed another way
        cobalt = name in cfg.get('despill_for', ())
        cut = key(raw, bg, ramp, close, fill, False if plain else (True if cobalt else cfg.get('despill', False)),
                  False if plain else (True if cobalt else cfg.get('edge_fill', False)), cfg.get('spill', (14, 40)),
                  cfg.get('magenta_fade'))
        if 'unmix' in cfg:   # fine pale threads and petal rims: recovered from the key blend
            cut = unmix(cut, raw, bg, cfg['unmix'])
        if name in cfg.get('keep_largest', ()):   # loose ornaments Gemini added around the piece
            # (flourishes in a ring's corners): only its one largest shape is kept
            arr = np.asarray(cut).copy()
            labels, n = ndi.label(arr[..., 3] > 40)
            if n > 1:
                biggest = 1 + int(np.argmax(ndi.sum(np.ones_like(labels), labels, range(1, n + 1))))
                near = ndi.binary_dilation(labels == biggest, iterations=3)
                arr[~near, 3] = 0
                cut = Image.fromarray(arr)
        img = resize_w(cut, width)
        if cfg.get('demagenta'):   # a magenta key in a palette with no pinks: clean the whole piece
            img = demagenta(img)
        if name in cfg.get('warm', {}):   # a pale far layer painted cool: keep its lightness, take
            # the page's warm hue (rgb is the colour of white), so it reads as haze on the paper
            a = np.asarray(img).astype(np.float32)
            lum = a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
            a[..., :3] = np.clip(lum[..., None] / 255 * np.array(cfg['warm'][name], np.float32), 0, 255)
            img = Image.fromarray(a.astype(np.uint8))
        written += save_all(img, out, name, ('avif', 'webp'))

    # Scene art (prompts/scenes): an opaque painting whose four edges fade out
    # (top, right, bottom, left, as fractions), so it sits on the page with no visible edge.
    # An optional ground colour (paper, lacquer) is lifted out as well, with a soft key,
    # when the painting's ground doesn't match the page's.
    for name, master, width, fades, *paper in cfg.get('scenes', []):
        img = resize_w(Image.open(src / master).convert('RGB'), width)
        if paper:
            img = key(img, paper[0], (8, 48), 0)
        w, h = img.size
        top, right, bottom, left = fades
        edge = lambda n, a, b: np.minimum(np.clip(np.arange(n) / max(a * n, 1), 0, 1), np.clip((n - 1 - np.arange(n)) / max(b * n, 1), 0, 1))
        ramp = np.outer(edge(h, top, bottom), edge(w, left, right))
        ramp = ramp * ramp * (3 - 2 * ramp)
        if paper:
            ramp = ramp * np.asarray(img.getchannel('A')) / 255
        img.putalpha(Image.fromarray((ramp * 255).astype(np.uint8)))
        written += save_all(img, out, name, ('avif', 'webp'))

    # Props: a 2x2 sheet of separate objects, one per quarter, in reading order.
    # A None name skips that quarter.
    if 'props' in cfg:
        master, bg, width, ramp, close, names = cfg['props']
        raw = Image.open(src / master).convert('RGB')
        hw, hh = raw.width // 2, raw.height // 2
        for i, name in enumerate(names):
            if not name:
                continue
            x, y = (i % 2) * hw, (i // 2) * hh
            quarter = raw.crop((x, y, x + hw, y + hh))
            # 'props_boxes' (fractions of the sheet): a piece that crosses the midline gets its own box
            if name in cfg.get('props_boxes', {}):
                x0, y0, x1, y1 = cfg['props_boxes'][name]
                quarter = raw.crop((round(x0 * raw.width), round(y0 * raw.height), round(x1 * raw.width), round(y1 * raw.height)))
            # 'clear' boxes (fractions of the quarter): a neighbour's edge reaching across the midline
            for x0, y0, x1, y1 in cfg.get('clear', {}).get(name, []):
                quarter.paste(tuple(bg), (round(x0 * hw), round(y0 * hh), round(x1 * hw), round(y1 * hh)))
            # 'props_key' overrides the pack's key settings for the props; 'props_demagenta'
            # cleans a magenta key's tint out of glass and edges (demagenta)
            pk = {'edge_fill': cfg.get('edge_fill', False), 'spill': cfg.get('spill', (14, 40)), **cfg.get('props_key', {})}
            if 'magenta_shadow' in cfg:   # the objects' painted cast shadows
                quarter = unshadow(quarter, bg, cfg['magenta_shadow'])
            # 'props_fill': enclosed parts close to the key (yellow rice in a bowl, near an orange key) stay solid, and
            # away from the edge they keep the painting's own colour (the key's spill fade would grey them)
            filled = name in cfg.get('props_fill', ())
            prop = key(quarter, bg, ramp, close, filled, cfg.get('despill', False) or name in cfg.get('despill_for', ()),
                       pk['edge_fill'], pk['spill'], cfg.get('magenta_fade'))
            if filled:
                arr = np.asarray(prop).copy()
                solid = ndi.binary_fill_holes(ndi.binary_closing(arr[..., 3] > 200, iterations=3))
                inner = ndi.binary_erosion(solid, iterations=6)
                arr[inner, 3] = 255
                arr[inner, :3] = np.asarray(quarter)[inner]
                prop = Image.fromarray(arr)
            prop = trim(prop)
            if cfg.get('props_demagenta') or 'magenta_shadow' in cfg:
                prop = demagenta(prop)
            written += save_all(resize_w(prop, width), out, name, ('avif', 'webp'))

    written += build_figures(cfg, src, out)

    if 'sprites' in cfg:
        master, bg, prefix, size, ramp, closes, *rest = cfg['sprites']
        fill = rest[0] if rest else True
        raw = Image.open(src / master)
        if 'sprites_crop' in cfg:   # (x0, y0, x1, y1) fractions: keep only the flat-background part
            x0, y0, x1, y1 = cfg['sprites_crop']
            raw = raw.crop((round(x0 * raw.width), round(y0 * raw.height), round(x1 * raw.width), round(y1 * raw.height)))
        sheet = key(raw, bg, ramp, 6, fill=True)   # only to find the sprites' boxes
        # The sheet is painted as a 3x2 grid (or 'sprites_grid'): one sprite per cell, even when a
        # sprite is several separate pieces (rice grains). Rows and columns are
        # split at the widest empty gaps between pieces (not at fixed thirds:
        # a sprite can sit across the sheet's midline), then pieces are grouped
        # per cell, in reading order.
        lab, n = ndi.label(np.asarray(sheet.getchannel('A')) > 40)
        parts = [b for b in ndi.find_objects(lab) if (b[0].stop - b[0].start) * (b[1].stop - b[1].start) >= 400]

        def splits(spans, k):
            # k-1 cut positions at the widest gaps of the union of 1-D spans
            spans = sorted(spans)
            gaps, reach = [], spans[0][1]
            for a, b in spans[1:]:
                if a > reach:
                    gaps.append((a - reach, (a + reach) / 2))
                reach = max(reach, b)
            cuts = sorted(pos for _, pos in sorted(gaps, reverse=True)[:k - 1])
            if len(cuts) < k - 1:   # pieces overlap across a row (a long bead strand): even cuts
                lo, hi = spans[0][0], max(b for _, b in spans)
                cuts = [lo + (hi - lo) * i / k for i in range(1, k)]
            return cuts

        # 'sprites_grid': (rows, columns) when the sheet came another way round (2 x 3)
        nrows, ncols = cfg.get('sprites_grid', (2, 3))
        rows = splits([(b[0].start, b[0].stop) for b in parts], nrows)
        cols = splits([(b[1].start, b[1].stop) for b in parts], ncols)
        cells = {}
        for b in parts:
            cy, cx = (b[0].start + b[0].stop) / 2, (b[1].start + b[1].stop) / 2
            cell = (sum(cy > r for r in rows), sum(cx > c for c in cols))
            y0, y1, x0, x1 = cells.get(cell, (b[0].start, b[0].stop, b[1].start, b[1].stop))
            cells[cell] = (min(y0, b[0].start), max(y1, b[0].stop), min(x0, b[1].start), max(x1, b[1].stop))
        boxes = [(slice(y0, y1), slice(x0, x1)) for _, (y0, y1, x0, x1) in sorted(cells.items())]
        for i, (ys, xs) in enumerate(boxes, 1):
            # Re-key each sprite alone: a petal is one solid shape, and its darkest
            # streaks can reach its edge (so they aren't enclosed holes) yet must
            # not become see-through.
            pad = 40
            crop = (max(0, xs.start - pad), max(0, ys.start - pad), min(raw.width, xs.stop + pad), min(raw.height, ys.stop + pad))
            sprite = trim(key(raw.crop(crop), bg, ramp, closes[i - 1], fill=fill, despill=cfg.get('despill', False), edge_fill=cfg.get('edge_fill', False),
                                 spill=cfg.get('spill', (14, 40)), fade=cfg.get('magenta_fade')))
            sprite.thumbnail((size, size), Image.LANCZOS)
            if cfg.get('demagenta'):
                sprite = demagenta(sprite)
            written += save_all(sprite, out, f'{prefix}-{i}', ('webp',))

    if 'opening' in cfg:
        written += build_opening(cfg['opening'], src, out)[0]

    if 'texture' in cfg:
        master, size, q = cfg['texture']
        tile = seamless(Image.open(src / master), size)
        if 'texture_tint' in cfg:   # shift the tile's average to the paintings' paper, keeping its fibres
            arr = np.asarray(tile).astype(np.float32)
            arr += np.array(cfg['texture_tint'], np.float32) - arr.reshape(-1, 3).mean(0)
            tile = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        p = out / 'texture.webp'
        tile.save(p, 'WEBP', quality=q, method=6)
        written.append(p)

    written += make_og_template(src, out)

    if 'texture_synth' in cfg:
        p = out / 'texture.webp'
        synth_texture(**cfg['texture_synth']).save(p, 'WEBP', quality=72, method=6)
        written.append(p)

    for p in written:
        with Image.open(p) as im:
            print(f'{p.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {p.stat().st_size // 1024} KB')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--og-only']:   # just the link-preview bases, for the given (or all) packs
        for pack in args[1:] or list(PACKS):
            for p in make_og_template(ROOT / 'design' / 'packs' / pack / 'masters',
                                      ROOT / 'frontend' / 'src' / 'themes' / 'packs' / pack / 'assets'):
                print(f'{p.relative_to(ROOT)}  {p.stat().st_size // 1024} KB')
    elif args[:1] == ['--opening-only']:   # just the opening art (prompts/openings), leaving the rest as it is
        pack = args[1]
        written, info = build_opening(PACKS[pack]['opening'], ROOT / 'design' / 'packs' / pack / 'masters',
                                      ROOT / 'frontend' / 'src' / 'themes' / 'packs' / pack / 'assets')
        for p in written:
            print(f'{p.relative_to(ROOT)}  {p.stat().st_size // 1024} KB')
        print(info)
    elif args[:1] == ['--figures-only']:   # just the painted couple (prompts/figures), leaving the rest as it is
        for pack in args[1:]:
            for p in build_figures(PACKS[pack], ROOT / 'design' / 'packs' / pack / 'masters',
                                   ROOT / 'frontend' / 'src' / 'themes' / 'packs' / pack / 'assets'):
                with Image.open(p) as im:
                    print(f'{p.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {p.stat().st_size // 1024} KB')
    else:
        build(args[0] if args else 'floral')
