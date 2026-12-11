import { useRef } from 'react'
import './CodeBoxes.css'

// The activation code as six boxes. Typing moves on, Backspace moves back, and
// pasting anything (the admin's whole WhatsApp message) fills them from the
// 6-character code inside it. Used by the editor's Aktifkan stage and /my.

export const CODE_LEN = 6

// Pick the code (letters and digits, e.g. A7K2QX) out of whatever was pasted.
export function extractCode(text) {
  const raw = (text || '').toUpperCase()
  if (raw.trim().length <= 8) return raw.replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN)
  const tokens = raw.match(/\b[A-Z0-9]{6}\b/g) || []
  return tokens.find(t => /[A-Z]/.test(t) && /\d/.test(t)) || raw.replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN)
}

export default function CodeBoxes({ value, onChange, onEnter, invalid, idPrefix = 'code', disabled }) {
  const refs = useRef([])
  const chars = Array.from({ length: CODE_LEN }, (_, i) => value[i] || '')
  const focus = i => refs.current[Math.max(0, Math.min(CODE_LEN - 1, i))]?.focus()

  function put(i, text) {
    const clean = text.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!clean) return
    // overwrite from box i, keeping what follows (a re-typed middle box)
    const next = (value.slice(0, i) + clean + value.slice(i + clean.length)).slice(0, CODE_LEN)
    onChange(next)
    focus(Math.min(i + clean.length, CODE_LEN - 1))
  }
  function onKey(i, e) {
    if (e.key === 'Enter') { onEnter?.(); return }
    if (e.key === 'Backspace') {
      e.preventDefault()
      const at = chars[i] ? i : i - 1
      if (at < 0) return
      onChange(value.slice(0, at))
      focus(at)
    } else if (e.key === 'ArrowLeft') focus(i - 1)
    else if (e.key === 'ArrowRight') focus(i + 1)
  }
  return (
    <div className="cb" role="group" aria-label="Kode aktivasi, 6 karakter" data-invalid={invalid || undefined}
      onPaste={e => { e.preventDefault(); const c = extractCode(e.clipboardData.getData('text')); if (c) { onChange(c); focus(c.length) } }}>
      {chars.map((ch, i) => (
        <input key={i} ref={el => { refs.current[i] = el }} id={`${idPrefix}-${i}`} className="cb-box" value={ch}
          inputMode="text" autoCapitalize="characters" autoComplete={i === 0 ? 'one-time-code' : 'off'} spellCheck={false}
          maxLength={CODE_LEN} aria-label={`Karakter ${i + 1}`} aria-invalid={invalid || undefined} disabled={disabled}
          onFocus={e => e.target.select()} onKeyDown={e => onKey(i, e)}
          onChange={e => put(Math.min(i, value.length), e.target.value)} />
      ))}
    </div>
  )
}
