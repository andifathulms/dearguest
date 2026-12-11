import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './CalendarSheet.css'

// A month calendar in a bottom sheet (a dialog on wide screens): Monday first,
// today ringed, days before `min` off. Arrow keys move the day; Enter picks it.
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const parts = s => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d } }
const todayIso = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()) }

export default function CalendarSheet({ value, min, onPick, onClose, title = 'Tanggal pernikahan' }) {
  const start = parts(value || min || todayIso())
  const [view, setView] = useState({ y: start.y, m: start.m })
  const [focus, setFocus] = useState(value || min || todayIso())
  const grid = useRef(null)
  const today = todayIso()
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  useEffect(() => { grid.current?.querySelector(`[data-day="${focus}"]`)?.focus() }, [focus, view])

  const first = new Date(view.y, view.m, 1)
  const lead = (first.getDay() + 6) % 7
  const count = new Date(view.y, view.m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  const shift = n => setView(v => { const d = new Date(v.y, v.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })

  function key(e) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    if (!step) return
    e.preventDefault()
    const p = parts(focus)
    const d = new Date(p.y, p.m, p.d + step)
    const next = iso(d.getFullYear(), d.getMonth(), d.getDate())
    if (min && next < min) return
    setFocus(next)
    if (d.getMonth() !== view.m || d.getFullYear() !== view.y) setView({ y: d.getFullYear(), m: d.getMonth() })
  }

  return createPortal(
    <div className="dg cal-root" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cal-back" onClick={onClose} aria-hidden="true" />
      <div className="cal-sheet">
        <div className="cal-head">
          <button type="button" onClick={() => shift(-1)} aria-label="Bulan sebelumnya" disabled={min && iso(view.y, view.m, 1) <= min.slice(0, 8) + '01'}>‹</button>
          <b aria-live="polite">{MONTHS[view.m]} {view.y}</b>
          <button type="button" onClick={() => shift(1)} aria-label="Bulan berikutnya">›</button>
        </div>
        <div className="cal-grid" role="grid" ref={grid} onKeyDown={key}>
          {DAYS.map(d => <span key={d} className="cal-dow" role="columnheader">{d}</span>)}
          {cells.map((d, i) => {
            if (!d) return <span key={`x${i}`} />
            const day = iso(view.y, view.m, d)
            const off = min && day < min
            return (
              <button key={day} type="button" role="gridcell" data-day={day} disabled={off} tabIndex={day === focus ? 0 : -1}
                aria-selected={day === value} aria-current={day === today ? 'date' : undefined}
                className={`cal-day${day === value ? ' on' : ''}${day === today ? ' today' : ''}`}
                onClick={() => { onPick(day); onClose() }}>{d}</button>
            )
          })}
        </div>
        <button type="button" className="cal-close" onClick={onClose}>Tutup</button>
      </div>
    </div>,
    document.body,
  )
}
