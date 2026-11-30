import { useState } from 'react'
import { EdIcon } from './Header.jsx'

// A list entry (an event, a story, an account) that folds to one summary
// line. Saved entries start folded, so a long list stays short on a phone;
// new ones start open.

export function useOpenItems() {
  const [state, setState] = useState({})
  return {
    isOpen: (key, isNew) => state[key] ?? isNew,
    toggle: (key, isNew) => setState(s => ({ ...s, [key]: !(s[key] ?? isNew) })),
  }
}

export function Item({ open, onToggle, title, summary, controls, children }) {
  return (
    <div className={`ed-item ${open ? 'open' : ''}`}>
      <div className="ed-item-head">
        <button type="button" className="ed-item-toggle" aria-expanded={open} onClick={onToggle}>
          <span className="ed-item-title"><strong>{title}</strong>{summary && <small>{summary}</small>}</span>
          <span className="ed-item-chev">{EdIcon.chevron}</span>
        </button>
        {controls && <div className="ed-item-ctrl">{controls}</div>}
      </div>
      {open && <div className="ed-item-body">{children}</div>}
    </div>
  )
}

// "Sab, 12 Des 2026 · 08.00 WIB" from a datetime-local value and its zone label.
export function whenLabel(local, tzLabel) {
  if (!local) return ''
  const [d, t] = local.split('T')
  const [y, m, day] = d.split('-').map(Number)
  const date = new Date(y, m - 1, day).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  return `${date}${t ? ` · ${t.slice(0, 5).replace(':', '.')}${tzLabel ? ` ${tzLabel}` : ''}` : ''}`
}

export function dateLabel(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}
