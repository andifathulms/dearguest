import { useLayoutEffect, useRef, useState } from 'react'
import './Segmented.css'

// A segmented control: one choice of a few, with a thumb that slides to it
// (280ms, the move easing). Arrow keys move the choice, as a radio group does.
export default function Segmented({ options, value, onChange, label, id, small = false }) {
  const ref = useRef(null)
  const [thumb, setThumb] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current?.querySelector('[aria-checked="true"]')
    if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth })
  }, [value, options.length])
  function onKey(e) {
    const i = options.findIndex(o => o.value === value)
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = options[(i + step + options.length) % options.length]
    onChange(next.value)
    ref.current?.querySelectorAll('button')[options.indexOf(next)]?.focus()
  }
  return (
    <div className={`seg${small ? ' seg-sm' : ''}`} role="radiogroup" aria-label={label} id={id} ref={ref} onKeyDown={onKey}>
      {thumb && <i className="seg-thumb" style={{ transform: `translateX(${thumb.left - 4}px)`, width: thumb.width }} aria-hidden="true" />}
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)} title={o.title}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
