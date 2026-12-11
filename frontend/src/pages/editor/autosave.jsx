import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Autosave for the editor's field cards (theme, texts, guest info, gifts,
// the couple). Each card keeps its own form state, saves the changed fields
// ~0.9s after the last edit, and shares its draft with the live preview.
// The page tracks what's saving, what's unsaved and when it last saved.

const EditorCtx = createContext(null)
export const useEditor = () => useContext(EditorCtx)
export const EditorProvider = EditorCtx.Provider

const DELAY = 900

export const errorText = e => {
  const data = e?.response?.data
  if (!data) return 'Periksa koneksi internet.'
  if (typeof data.detail === 'string') return data.detail
  const first = Object.values(data).flat()[0]
  return typeof first === 'string' ? first : 'Periksa isian.'
}

// The page's side: save status, unsaved cards, drafts for the preview.
export function useEditorState() {
  const [status, setStatus] = useState({ pending: 0, error: '', at: null })
  const [dirty, setDirty] = useState(() => new Set())
  const [drafts, setDrafts] = useState({})
  const flushers = useRef(new Map())

  const track = useCallback(async promise => {
    setStatus(s => ({ ...s, pending: s.pending + 1 }))
    try {
      const result = await promise
      setStatus(s => ({ pending: s.pending - 1, error: '', at: new Date() }))
      return result
    } catch (e) {
      setStatus(s => ({ ...s, pending: s.pending - 1, error: errorText(e) }))
      throw e
    }
  }, [])
  const markDirty = useCallback((key, on) => setDirty(d => {
    if (d.has(key) === on) return d
    const next = new Set(d)
    on ? next.add(key) : next.delete(key)
    return next
  }), [])
  const setDraft = useCallback((key, value) => setDrafts(d => (d[key] === value ? d : { ...d, [key]: value })), [])
  const registerFlush = useCallback((key, fn) => {
    flushers.current.set(key, fn)
    return () => flushers.current.delete(key)
  }, [])
  const retry = useCallback(() => { for (const fn of flushers.current.values()) fn() }, [])

  // The context value must stay the same object, or every card's effects
  // would re-run (and re-post drafts) on each render of the page.
  const ctx = useMemo(() => ({ track, markDirty, setDraft, registerFlush }), [track, markDirty, setDraft, registerFlush])
  return { status, dirty, drafts, retry, ctx }
}

const changedFrom = (f, saved) => Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== saved[k]))

// A card's side. `keys` are [field, fallback] pairs; `save(changed)` sends
// them and resolves to the server's answer; `onSaved(data, changed)` merges
// it into the page's invitation.
export function useAutosaveForm(key, initial, { save, onSaved }) {
  const ctx = useEditor()
  const [f, setF] = useState(initial)
  const saved = useRef(initial)
  const latest = useRef(f)
  latest.current = f
  const set = useCallback((k, v) => setF(s => ({ ...s, [k]: v })), [])

  const flush = useCallback(async () => {
    const changed = changedFrom(latest.current, saved.current)
    if (!Object.keys(changed).length) { ctx.markDirty(key, false); return }
    try {
      const data = await ctx.track(save(changed))
      saved.current = { ...saved.current, ...changed }
      onSaved(data, changed)
    } catch { /* shown in the header; the next edit or "Coba lagi" retries */ }
    ctx.markDirty(key, Object.keys(changedFrom(latest.current, saved.current)).length > 0)
  }, [ctx, key, save, onSaved])

  // The live preview sees every keystroke; the server, the pause after it.
  useEffect(() => { ctx.setDraft(key, f) }, [ctx, key, f])
  useEffect(() => {
    if (!Object.keys(changedFrom(f, saved.current)).length) return
    ctx.markDirty(key, true)
    const t = setTimeout(flush, DELAY)
    return () => clearTimeout(t)
  }, [ctx, key, f, flush])
  useEffect(() => ctx.registerFlush(key, flush), [ctx, key, flush])
  // Drop the draft when the card goes away.
  useEffect(() => () => ctx.setDraft(key, undefined), [ctx, key])

  return { f, set }
}

// A list's side (events, stories, accounts). Every row saves itself ~1.2s after
// its last edit, once `missing(row)` is empty; until then the row says what it
// still needs and the header stays "Belum tersimpan". New rows are created and
// then carry their id. `fields(row)` is what counts as a change; `save(row)`
// resolves to the server's row. A delete leaves for 6s first, so it can be undone.
let keySeq = 0
export const rowKey = it => it._k || (it.id ? `id${it.id}` : `new${++keySeq}`)
export const withKeys = list => list.map(it => ({ ...it, _k: rowKey(it) }))
const LIST_DELAY = 1200
const UNDO_MS = 6000

export function useListAutosave(key, items, setItems, { fields, missing, save, remove, onSaved, onRemoved }) {
  const ctx = useEditor()
  const saved = useRef(new Map())          // row key -> signature last saved
  const busy = useRef(new Set())
  const latest = useRef(items)
  latest.current = items
  const sig = useCallback(it => JSON.stringify(fields(it)), [fields])
  // Rows that came from the server are saved as they are.
  useEffect(() => {
    for (const it of items) if (it.id && !saved.current.has(it._k)) saved.current.set(it._k, sig(it))
  }, [items, sig])

  const changed = useCallback(it => saved.current.get(it._k) !== sig(it), [sig])
  const flush = useCallback(async () => {
    for (const it of latest.current) {
      if (!changed(it) || missing(it).length || busy.current.has(it._k)) continue
      busy.current.add(it._k)
      try {
        const data = await ctx.track(save(it))
        // Only the id (and server-made fields) come back: later keystrokes stay.
        const patch = onSaved?.(data, it) || {}
        saved.current.set(it._k, sig({ ...it, ...patch }))
        setItems(arr => arr.map(r => (r._k === it._k ? { ...r, ...patch } : r)))
      } catch { /* the header shows it; the next edit or "Coba lagi" retries */ }
      busy.current.delete(it._k)
    }
  }, [ctx, changed, missing, save, setItems, sig, onSaved])

  const dirty = items.some(changed)
  useEffect(() => {
    ctx.markDirty(`list:${key}`, dirty)
    if (!dirty) return undefined
    const t = setTimeout(flush, LIST_DELAY)
    return () => clearTimeout(t)
  }, [ctx, key, dirty, items, flush])
  useEffect(() => ctx.registerFlush(`list:${key}`, flush), [ctx, key, flush])
  useEffect(() => () => ctx.markDirty(`list:${key}`, false), [ctx, key])

  // Undoable delete: gone from the list at once, from the server after 6s.
  const pending = useRef(new Map())
  const commit = useCallback(k => {
    const p = pending.current.get(k)
    if (!p) return
    pending.current.delete(k)
    clearTimeout(p.timer)
    ctx.markDirty(`del:${k}`, false)
    if (p.row.id) ctx.track(remove(p.row)).then(() => onRemoved?.(p.row)).catch(() => {})
  }, [ctx, remove, onRemoved])
  const drop = useCallback((row, notify, label) => {
    const index = latest.current.findIndex(r => r._k === row._k)
    setItems(arr => arr.filter(r => r._k !== row._k))
    const timer = setTimeout(() => commit(row._k), UNDO_MS)
    pending.current.set(row._k, { row, index, timer })
    if (row.id) ctx.markDirty(`del:${row._k}`, true)
    notify(label, { label: 'Urungkan', run: () => {
      const p = pending.current.get(row._k)
      if (!p) return
      clearTimeout(p.timer)
      pending.current.delete(row._k)
      ctx.markDirty(`del:${row._k}`, false)
      setItems(arr => { const next = [...arr]; next.splice(Math.min(p.index, next.length), 0, p.row); return next })
    } })
  }, [ctx, commit, setItems])
  // Leaving the editor sends what was waiting.
  useEffect(() => () => { for (const k of [...pending.current.keys()]) commit(k) }, [commit])

  return { changed, drop }
}

// A row's note under its fields: saved, saving soon, or what it still needs.
export function RowState({ missing, changed }) {
  if (missing.length) return <p className="ed-row-state need" role="status">Belum tersimpan: isi {missing.join(', ')}</p>
  if (changed) return <p className="ed-row-state" role="status">Menyimpan…</p>
  return null
}

// Merge the drafts over the saved invitation, for the preview.
export function useMergedInvitation(inv, drafts) {
  return useMemo(() => {
    if (!inv) return inv
    const merged = { ...inv }
    for (const [key, d] of Object.entries(drafts)) {
      if (!d) continue
      if (key === 'couple') merged.couple = { ...(inv.couple || {}), ...d }
      else Object.assign(merged, d)
    }
    return merged
  }, [inv, drafts])
}

// "Menyimpan…" / "Tersimpan 10.42" / "Gagal menyimpan · Coba lagi" for the header.
// Lists save themselves too, so "Belum tersimpan" covers every card and row.
export function SaveStatus({ status, unsaved, onRetry }) {
  let body
  if (status.pending > 0) body = <span className="ed-save saving">Menyimpan…</span>
  else if (status.error) {
    body = (
      <span className="ed-save error" title={status.error}>
        Gagal menyimpan <button type="button" onClick={onRetry}>Coba lagi</button>
      </span>
    )
  } else if (unsaved) body = <span className="ed-save saving">Belum tersimpan</span>
  else if (status.at) {
    const t = status.at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    body = <span className="ed-save ok">Tersimpan {t}</span>
  } else body = <span className="ed-save">Tersimpan otomatis</span>
  return <span className="ed-save-wrap" role="status" aria-live="polite">{body}</span>
}
