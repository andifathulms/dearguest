import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../brand/icons.jsx'
import { SECTIONS, sectionState, goTo, GOTO_EVENT } from './progress.js'

// The step on screen. A click on a step, a "Lanjut" or a missing-item link
// switches it (goTo dispatches GOTO_EVENT); the address keeps it (#sec-acara)
// so a reload or a shared link opens the same step.
export function useStep(ready, initial) {
  const [active, setActive] = useState(initial)
  useEffect(() => { if (ready && initial) setActive(initial) }, [ready, initial])
  useEffect(() => {
    function onGoTo(e) {
      if (!SECTIONS.some(s => s.id === e.detail)) return
      setActive(e.detail)
      try { window.history.replaceState(window.history.state, '', `#sec-${e.detail}`) } catch { /* sandboxed */ }
    }
    window.addEventListener(GOTO_EVENT, onGoTo)
    return () => window.removeEventListener(GOTO_EVENT, onGoTo)
  }, [])
  return active
}

function Mark({ state }) {
  if (state === 'done') return <span className="ed-mark done" aria-label="lengkap">{Icon.check}</span>
  if (state === 'todo') return <span className="ed-mark todo" aria-label="belum lengkap" />
  return null
}

function jump(e, id) {
  e.preventDefault()
  goTo(`sec-${id}`)
}

// Phones and narrow screens: a 44px step bar ("Langkah 2/8 · Acara") on a gold
// progress thread; tapping it opens a sheet with every step, its state and the
// readiness count. The sheet's links are the .ed-nav the tests and goTo use.
export function StepTabs({ inv, checks, active }) {
  const [open, setOpen] = useState(false)
  const done = checks.filter(c => c.ok).length
  const i = Math.max(0, SECTIONS.findIndex(s => s.id === active))
  const close = useRef(null)
  useEffect(() => { setOpen(false) }, [active])
  useEffect(() => {
    if (!open) return undefined
    close.current?.focus()
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div className="ed-tabs-wrap">
      <button type="button" className="ed-stepbar" aria-expanded={open} aria-controls="ed-stepsheet" onClick={() => setOpen(o => !o)}>
        <span>Langkah {i + 1}/{SECTIONS.length} · <b>{SECTIONS[i].label}</b></span>
        <small>{done} dari {checks.length} siap</small>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <div className="ed-progress-line" role="progressbar" aria-label="Kelengkapan undangan" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={done}>
        <i style={{ width: `${((i + 1) / SECTIONS.length) * 100}%` }} />
      </div>
      {/* At the page root: the header's backdrop blur would trap a fixed sheet inside it. */}
      {open && createPortal(
        <div className="dg ed-sheet-root">
          <div className="ed-sheet-back" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="ed-sheet" id="ed-stepsheet" role="dialog" aria-modal="true" aria-label="Semua langkah">
            <div className="ed-sheet-head">
              <p><b>{done} dari {checks.length}</b> bagian utama siap</p>
              <button type="button" ref={close} className="ed-icon-btn" onClick={() => setOpen(false)} aria-label="Tutup">{Icon.close}</button>
            </div>
            <nav className="ed-nav" aria-label="Bagian undangan">
              {SECTIONS.map((s, n) => {
                const state = sectionState(s.id, inv, checks)
                return (
                  <a key={s.id} href={`#sec-${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={e => { jump(e, s.id); setOpen(false) }}>
                    <em>{n + 1}</em>
                    <span>{s.long || s.label}<small>{state === 'done' ? 'Lengkap' : state === 'todo' ? 'Perlu diisi' : s.optional ? 'Opsional' : ''}</small></span>
                    <Mark state={state} />
                  </a>
                )
              })}
            </nav>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}

// Wide screens: a rail of steps beside the form, with progress and the
// missing items as links.
export function StepRail({ inv, checks, active }) {
  const done = checks.filter(c => c.ok).length
  const missing = checks.filter(c => !c.ok)
  return (
    <aside className="ed-rail" aria-label="Langkah">
      <p className="ed-rail-count"><b>{done} dari {checks.length}</b> bagian utama terisi</p>
      <div className="ed-progress"><i style={{ width: `${(done / checks.length) * 100}%` }} /></div>
      <nav className="ed-rail-steps">
        {SECTIONS.map(s => {
          const state = sectionState(s.id, inv, checks)
          return (
            <a key={s.id} href={`#sec-${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={e => jump(e, s.id)}
              className={s.id === 'publikasi' ? 'last' : ''}>
              <span>{s.long || s.label}{s.optional && <small className="ed-opt">Opsional</small>}</span><Mark state={state} />
            </a>
          )
        })}
      </nav>
      {missing.length > 0 && (
        <div className="ed-rail-missing">
          <p>Belum terisi</p>
          {missing.map(m => <button type="button" key={m.key} onClick={() => goTo(m.target)}>{m.label}</button>)}
        </div>
      )}
    </aside>
  )
}
