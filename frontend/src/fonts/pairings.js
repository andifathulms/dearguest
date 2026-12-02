// Font pairings a couple can pick for their invitation (editor → Tema & tampilan →
// Font nama & judul). Each sets the pack's two display voices:
//   names:  the couple's names (cover, hero, profiles, monogram) — `--dg-font-script`
//   titles: section headings and event names — `--dg-font-display`
// Empty choice = the theme's own fonts. The files are self-hosted
// (public/fonts/pairings, pairings.css) and a browser downloads only the faces
// a page actually uses. An unknown id falls back to the theme's fonts.
import './pairings.css'

const SCRIPT = 'cursive'
const SERIF = 'Georgia, serif'
const SANS = 'system-ui, sans-serif'

export const PAIRING_GROUPS = [
  {
    label: 'Tulisan tangan',
    items: [
      { id: 'romantis', name: 'Romantis', names: ['VV Great Vibes', SCRIPT], titles: ['VV Cormorant', SERIF] },
      { id: 'anggun', name: 'Anggun', names: ['VV Pinyon Script', SCRIPT], titles: ['VV Cormorant', SERIF] },
      { id: 'kuas', name: 'Kuas', names: ['VV Alex Brush', SCRIPT], titles: ['VV EB Garamond', SERIF] },
      { id: 'lembut', name: 'Lembut', names: ['VV Allura', SCRIPT], titles: ['VV Montserrat', SANS] },
      { id: 'tipis', name: 'Tipis', names: ['VV Sacramento', SCRIPT], titles: ['VV Josefin Sans', SANS] },
      { id: 'paris', name: 'Paris', names: ['VV Parisienne', SCRIPT], titles: ['VV Lora', SERIF] },
      { id: 'italia', name: 'Italia', names: ['VV Italianno', SCRIPT], titles: ['VV Playfair', SERIF] },
    ],
  },
  {
    label: 'Klasik',
    items: [
      { id: 'klasik', name: 'Klasik', names: ['VV Cormorant', SERIF], titles: ['VV Cormorant', SERIF] },
      { id: 'garamond', name: 'Garamond', names: ['VV EB Garamond', SERIF], titles: ['VV EB Garamond', SERIF] },
      { id: 'majalah', name: 'Majalah', names: ['VV Playfair', SERIF], titles: ['VV Playfair', SERIF] },
      { id: 'prasasti', name: 'Prasasti', names: ['VV Cinzel', SERIF], titles: ['VV Cinzel', SERIF] },
    ],
  },
  {
    label: 'Elegan',
    items: [
      { id: 'bodoni', name: 'Bodoni', names: ['VV Bodoni Moda', SERIF], titles: ['VV Bodoni Moda', SERIF] },
      { id: 'prata', name: 'Prata', names: ['VV Prata', SERIF], titles: ['VV Cormorant', SERIF] },
    ],
  },
  {
    label: 'Modern',
    items: [
      { id: 'bersih', name: 'Bersih', names: ['VV Josefin Sans', SANS], titles: ['VV Josefin Sans', SANS] },
      { id: 'tegas', name: 'Tegas', names: ['VV Montserrat', SANS], titles: ['VV Montserrat', SANS] },
      { id: 'geometri', name: 'Geometri', names: ['VV Jost', SANS], titles: ['VV Jost', SANS] },
    ],
  },
]

const BY_ID = Object.fromEntries(PAIRING_GROUPS.flatMap(g => g.items).map(p => [p.id, p]))

export const pairing = id => BY_ID[id] || null

const stack = ([family, fallback]) => `'${family}', ${fallback}`
const human = ([family]) => family.replace(/^VV /, '')

// "Great Vibes + Cormorant", for the picker's caption.
export const pairingCaption = p => (p.names[0] === p.titles[0] ? human(p.names) : `${human(p.names)} + ${human(p.titles)}`)

// The CSS variables a pairing sets on the pack root, or nothing for the theme's own fonts.
export function pairingVars(id) {
  const p = pairing(id)
  if (!p) return undefined
  return { '--dg-font-script': stack(p.names), '--dg-font-display': stack(p.titles) }
}

export const pairingFont = (p, which) => stack(p[which])
