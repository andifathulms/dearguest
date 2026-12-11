import { useEffect, useRef, useState } from 'react'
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

// Phones and narrow screens: a scrolling row of tabs under the header, with a
// thin progress line. The active tab scrolls itself into view.
export function StepTabs({ inv, checks, active }) {
  const ref = useRef(null)
  const done = checks.filter(c => c.ok).length
  useEffect(() => {
    const nav = ref.current
    const tab = nav?.querySelector('[aria-current="true"]')
    if (!nav || !tab) return
    const left = tab.offsetLeft - nav.clientWidth / 2 + tab.offsetWidth / 2
    nav.scrollTo({ left, behavior: 'smooth' })
  }, [active])
  return (
    <div className="ed-tabs-wrap">
      <nav className="ed-nav" ref={ref} aria-label="Bagian undangan">
        {SECTIONS.map(s => (
          <a key={s.id} href={`#sec-${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={e => jump(e, s.id)}>
            <Mark state={sectionState(s.id, inv, checks)} />{s.label}
          </a>
        ))}
      </nav>
      <div className="ed-progress-line" role="progressbar" aria-label="Kelengkapan undangan" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={done}>
        <i style={{ width: `${(done / checks.length) * 100}%` }} />
      </div>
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
