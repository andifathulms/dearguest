import { useEffect, useRef } from 'react'
import { orderedNames } from '../../../../utils/coupleOrder.js'

// The `curtain` veil (theme.json → opening.veil; prompts/openings): a curtain of
// flowers hangs closed in front of the cover, held at its seam by a wax seal with
// the couple's initials. The seal lifts, the halves draw apart, and the flowers
// they shake loose fly out toward the guest. Opening.jsx holds the cover's own
// opening until the halves start to part, and plays this once per invitation and
// phone (seenVeil / markVeilSeen).
//
// Timeline (ms from the start of `play`), mirrored in _base/veil.css:
export const VEIL_PART_AT = 800    // the halves start to part: the cover starts behind them
export const VEIL_END = 2700       // everything has left the screen

// Pieces of the scatter: a fixed sequence, so every play (and test) is the same.
const seq = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453
  return x - Math.floor(x)
}
// Flung from the halves' inner edges as they part, each toward its own side.
const SCATTER = Array.from({ length: 24 }, (_, i) => {
  const side = i % 2 ? 1 : -1
  const drifter = i % 5 === 4          // a few fall slowly instead of flying past
  return {
    frame: i % 9,
    left: 50 + side * seq(i, 8.8) * 11, // % of the width, around the seam
    top: 6 + seq(i, 12.9) * 80,         // % of the height
    dx: side * (drifter ? 10 + seq(i, 7.7) * 18 : 30 + seq(i, 7.7) * 45),   // vw
    dy: drifter ? 36 + seq(i, 3.1) * 30 : -26 + seq(i, 3.1) * 56,          // vh
    rot: side * (drifter ? 90 + seq(i, 5.3) * 120 : 220 + seq(i, 5.3) * 320), // deg
    grow: drifter ? 1.15 : 1.5 + seq(i, 9.9) * 0.9,
    size: 11 + seq(i, 2.2) * 9,         // vw
    delay: 820 + seq(i, 4.4) * 520,     // ms
    dur: drifter ? 1300 : 1000 + seq(i, 6.6) * 500,
    drifter,
  }
})

const KEY = slug => `vv-veil:${slug}`
export function seenVeil(slug) {
  try { return Boolean(window.localStorage.getItem(KEY(slug))) } catch { return false }
}
export function markVeilSeen(slug) {
  try { window.localStorage.setItem(KEY(slug), '1') } catch { /* private mode: plays again */ }
}

// The slots a pack needs for a curtain; without all of them it has no veil.
export function veilSlots(slots = {}) {
  const l = slots['opening-curtain-l']
  const r = slots['opening-curtain-r']
  const seal = slots['opening-seal']
  // scatter frames are paths, as for particles; each may have an AVIF twin
  const scatter = (slots.scatter?.frames || []).map(src => ({ src, avif: src.replace(/\.webp$/, '.avif') }))
  // scatter.count: fewer pieces for a calm pack (the minimalist gates); 24 by default
  const count = Math.min(Math.max(slots.scatter?.count || SCATTER.length, 0), SCATTER.length)
  return l && r && seal ? { l, r, seal, scatter, count } : null
}

function Img({ spec, urls, className, imgRef, style }) {
  return (
    <picture className={className} style={style}>
      {spec.avif && urls[spec.avif] && <source type="image/avif" srcSet={urls[spec.avif]} />}
      <img ref={imgRef} src={urls[spec.src]} alt="" width={spec.width} height={spec.height}
        decoding="async" fetchpriority="high" draggable="false" />
    </picture>
  )
}

// state: 'wait' (hidden while its images decode, then onReady(ok)) or 'play'.
// kind: 'curtain' (soft halves that stir, swing back and lag), 'gate' (rigid panels
// that slide straight apart) or 'doors' (halves that turn on their outer edges toward
// the guest); same pieces and timings (_base/veil.css).
export default function CurtainVeil({ slots, urls, couple, state, onReady, kind = 'curtain' }) {
  const imgs = useRef([])
  const [a, b] = orderedNames(couple).map(n => (n || '').trim().charAt(0).toUpperCase())

  useEffect(() => {
    if (state !== 'wait') return undefined
    let live = true
    // Ready once every picture has decoded; a slow network gets the cover instead.
    const decoded = Promise.all(imgs.current.filter(Boolean).map(img => img.decode()))
    const late = new Promise(resolve => setTimeout(() => resolve('late'), 900))
    Promise.race([decoded.then(() => 'ok'), late])
      .then(r => live && onReady(r === 'ok'))
      .catch(() => live && onReady(false))
    return () => { live = false }
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  const ref = i => el => { imgs.current[i] = el }
  return (
    <div className="pk-veil" data-veil={state} data-kind={kind} aria-hidden="true">
      <Img spec={slots.l} urls={urls} className="pk-veil-half pk-veil-half--l" imgRef={ref(0)} />
      <Img spec={slots.r} urls={urls} className="pk-veil-half pk-veil-half--r" imgRef={ref(1)} />
      <div className="pk-veil-scatter">
        {slots.scatter.length > 0 && SCATTER.slice(0, slots.count).map((p, i) => (
          <Img
            key={i}
            spec={slots.scatter[p.frame]}
            urls={urls}
            className={`pk-veil-piece${p.drifter ? ' pk-veil-piece--drift' : ''}`}
            imgRef={i < slots.scatter.length ? ref(3 + i) : undefined}
            style={{
              left: `${p.left.toFixed(1)}%`,
              top: `${p.top.toFixed(1)}%`,
              width: `${p.size.toFixed(1)}vw`,
              '--dx': `${p.dx.toFixed(1)}vw`,
              '--dy': `${p.dy.toFixed(1)}vh`,
              '--rot': `${Math.round(p.rot)}deg`,
              '--grow': p.grow.toFixed(2),
              '--delay': `${Math.round(p.delay)}ms`,
              '--dur': `${Math.round(p.dur)}ms`,
            }}
          />
        ))}
      </div>
      <div className="pk-veil-seal">
        <Img spec={slots.seal} urls={urls} className="pk-veil-seal-wax" imgRef={ref(2)} />
        {(a || b) && <span className="pk-veil-initials">{a}<span className="pk-veil-amp">&amp;</span>{b}</span>}
      </div>
    </div>
  )
}
