import { useEffect, useRef } from 'react'
import { eventLabel } from '../../copy/copy.js'
import { formatEventDate, formatEventTime } from '../../utils/dates.js'

// Small pieces shared by the Tamu & RSVP tabs (pages/DashboardRSVP.jsx).

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
export const TrIcon = {
  guests: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20c-.4-2.7-1.9-4.4-4-5.1" /></svg>,
  check: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" /></svg>,
  wish: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>,
  gift: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="1" /><path d="M12 8v13M3 12h18M12 8c-1.5-4-6-4-6-1.5S10 8 12 8zm0 0c1.5-4 6-4 6-1.5S14 8 12 8z" /></svg>,
  day: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  camera: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.8l1.4-2h6.6l1.4 2h2.8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" /><circle cx="12" cy="13.5" r="3.8" /></svg>,
  search: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></svg>,
  plus: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>,
  more: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>,
  close: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  wa: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-1.9-.9-.3-.1-.5-.1-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-1.6-.8-2.6-1.4-3.7-3.2-.3-.5.3-.4.8-1.4.1-.2 0-.4 0-.5 0-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 5 4.3 1.8.8 2.5.8 3.4.7.6-.1 1.7-.7 1.9-1.4.2-.6.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.5A10 10 0 1 0 12 2z" /></svg>,
}

export const eventName = (e, t) => eventLabel(e, t)
export const eventWhen = e => `${formatEventDate(e.start, e.timezone)} · ${formatEventTime(e.start, e.timezone)}`

// A modal sheet: centred on desktop, from the bottom on a phone. Escape and
// the backdrop close it; focus moves into it and back out.
export function Sheet({ title, onClose, children, footer, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    const first = ref.current?.querySelector('input, select, textarea, button:not(.tr-sheet-x)')
    first?.focus()
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); before?.focus?.() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="tr-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`tr-sheet${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="tr-sheet-head">
          <h3>{title}</h3>
          <button type="button" className="tr-sheet-x" onClick={onClose} aria-label="Tutup">{TrIcon.close}</button>
        </div>
        <div className="tr-sheet-body">{children}</div>
        {footer && <div className="tr-sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}

// Event chips: which events a guest (or a batch of new guests) is invited to.
export function EventChips({ events, t, value, onToggle, label = 'Diundang ke' }) {
  return (
    <div className="tr-evchips" role="group" aria-label={label}>
      {events.map(e => {
        const on = value.includes(e.id)
        return (
          <button key={e.id} type="button" className={`tr-evchip${on ? ' on' : ''}`} aria-pressed={on}
            title={eventWhen(e)} onClick={() => onToggle(e.id)}>
            {eventName(e, t)}
          </button>
        )
      })}
    </div>
  )
}
