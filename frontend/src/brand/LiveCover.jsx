import { useEffect, useState } from 'react'
import { getTheme } from '../themes/registry.js'
import './LiveCover.css'

// A theme's cover with the visitor's own names, live: the pack's text-free cover
// painting (scripts/build_live_covers.py) and the pack's own script face for the
// names, the rest of the cover's lines in the brand serif. A preview of the
// real cover, not a picture of UI: the couple sees their names on the actual
// painting before they sign up. Used by the landing hero and the start wizard.

const PAINTINGS = import.meta.glob('./art/covers/*.webp', { eager: true, query: '?url', import: 'default' })
const SCRIPTS = import.meta.glob('../themes/packs/{sage,javanese,minang,floral,navy,bali}/fonts/script-400.woff2',
  { eager: true, query: '?url', import: 'default' })

// Where each painting's calm area starts (top, % of the height) and the names'
// size at a 300px-wide cover (shrunk for long names). Corinthia (navy) is set
// bold, as the pack does; Petit Formal Script (bali) runs wide.
export const LIVE = [
  { id: 'sage', top: 28, size: 46 },
  { id: 'javanese', top: 27, size: 42 },
  { id: 'minang', top: 38, size: 40 },
  { id: 'floral', top: 31, size: 36 },
  { id: 'navy', top: 29, size: 52, weight: 700 },
  { id: 'bali', top: 29, size: 27 },
].map(c => ({ ...c, painting: PAINTINGS[`./art/covers/${c.id}.webp`], dot: PAINTINGS[`./art/covers/${c.id}-dot.webp`], card: getTheme(c.id)?.catalog.card || {} }))
  .filter(c => c.painting)

const loaded = {}
function useScript(id) {
  const family = `LC ${id}`
  const [ready, setReady] = useState(Boolean(loaded[id]))
  useEffect(() => {
    if (loaded[id] || typeof FontFace === 'undefined') return
    const url = Object.entries(SCRIPTS).find(([k]) => k.includes(`/packs/${id}/`))?.[1]
    if (!url) return
    const face = new FontFace(family, `url(${url}) format('woff2')`, { display: 'swap' })
    face.load().then(f => { document.fonts.add(f); loaded[id] = true; setReady(true) }).catch(() => {})
  }, [id, family])
  return ready ? `'${family}', cursive` : 'cursive'
}

const fit = (base, name) => Math.round(base * Math.min(1, 7 / Math.max(name.length, 1)))

function Layer({ c, on, near, bride, groom, guest, date, scale }) {
  const font = useScript(near ? c.id : 'none')
  const fg = c.card.fg || '#3d4741', accent = c.card.accent || '#5e7a6e'
  return (
    <div className={`lc-layer${on ? ' on' : ''}`} aria-hidden={!on}>
      {near && <img src={c.painting} alt="" width="540" height="968" decoding="async" fetchpriority={on ? 'high' : 'low'} />}
      <div className="lc-text" style={{ top: `${c.top}%`, color: fg, '--lc-accent': accent, fontSize: `${scale}px` }}>
        <span className="lc-label">Undangan Pernikahan</span>
        <span className="lc-name" style={{ fontFamily: font, fontWeight: c.weight || 400, fontSize: `${fit(c.size, bride) * scale / 10}px` }}>{bride}</span>
        <span className="lc-amp" style={{ fontFamily: font }}>&amp;</span>
        <span className="lc-name" style={{ fontFamily: font, fontWeight: c.weight || 400, fontSize: `${fit(c.size, groom) * scale / 10}px` }}>{groom}</span>
        <span className="lc-date">{date}</span>
        <span className="lc-rule" />
        <span className="lc-label sm">Kepada Yth.</span>
        <span className="lc-guest">{guest}</span>
        <span className="lc-btn" style={{ background: accent, color: c.card.bg || '#fff' }}>Buka Undangan</span>
      </div>
    </div>
  )
}

// `index` picks the painting; only it and its neighbours load. `scale` sets the
// text size for the cover's width (10 = a 300px cover).
export default function LiveCover({ index = 0, bride, groom, guest = 'Bapak/Ibu/Saudara/i', date = 'Sabtu, 12 Desember 2026', scale = 10, className = '' }) {
  const [seen, setSeen] = useState(() => new Set([index]))
  useEffect(() => { setSeen(s => (s.has(index) ? s : new Set([...s, index]))) }, [index])
  const b = (bride || '').trim() || 'Andini'
  const g = (groom || '').trim() || 'Bagus'
  return (
    <div className={`lc ${className}`}>
      {LIVE.map((c, i) => (
        <Layer key={c.id} c={c} on={i === index} near={seen.has(i)} bride={b} groom={g} guest={guest} date={date} scale={scale} />
      ))}
    </div>
  )
}
