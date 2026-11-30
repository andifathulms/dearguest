import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../brand/icons.jsx'
import { SECTIONS, sectionState, goTo, GOTO_EVENT } from './progress.js'

// Which section the reader is in: the last one whose top has passed under
// the sticky header. After a click on a step, that step holds until the
// smooth scroll settles (or the reader scrolls themselves), so the preview
// is sent to the destination once, not to every section on the way.
export function useActiveSection(ready) {
  const [active, setActive] = useState(SECTIONS[0].id)
  useEffect(() => {
    if (!ready) return
    let frame = 0
    let held = false
    let settle = 0
    let cap = 0
    function release() {
      held = false
      clearTimeout(settle); clearTimeout(cap)
      measure()
    }
    function onGoTo(e) {
      if (!SECTIONS.some(s => s.id === e.detail)) return
      held = true
      setActive(e.detail)
      clearTimeout(settle); clearTimeout(cap)
      settle = setTimeout(release, 250)   // no scroll at all (already there)
      cap = setTimeout(release, 2000)
    }
    function measure() {
      frame = 0
      if (held) return
      const topH = parseFloat(getComputedStyle(document.querySelector('.ed')).getPropertyValue('--ed-top-h')) || 120
      let current = SECTIONS[0].id
      for (const s of SECTIONS) {
        const el = document.getElementById(`sec-${s.id}`)
        if (el && el.getBoundingClientRect().top <= topH + 96) current = s.id
      }
      // At the very bottom, the last section counts even if its top never reached the line.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = SECTIONS.at(-1).id
      setActive(current)
    }
    function onScroll() {
      if (held) { clearTimeout(settle); settle = setTimeout(release, 160); return }
      if (!frame) frame = requestAnimationFrame(measure)
    }
    // The reader taking over ends the hold at once.
    const takeOver = () => { if (held) release() }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener(GOTO_EVENT, onGoTo)
    for (const t of ['wheel', 'touchstart', 'keydown']) window.addEventListener(t, takeOver, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      window.removeEventListener(GOTO_EVENT, onGoTo)
      for (const t of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(t, takeOver)
      cancelAnimationFrame(frame); clearTimeout(settle); clearTimeout(cap)
    }
  }, [ready])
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
              <span>{s.long || s.label}</span><Mark state={state} />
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
