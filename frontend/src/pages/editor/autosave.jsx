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
// The header's save state, honest about list entries (events, stories,
// accounts) still waiting for their "Simpan".
export function SaveStatus({ status, unsaved, listUnsaved = false, onRetry }) {
  let body
  if (status.pending > 0) body = <span className="ed-save saving">Menyimpan…</span>
  else if (status.error) {
    body = (
      <span className="ed-save error" title={status.error}>
        Gagal menyimpan <button type="button" onClick={onRetry}>Coba lagi</button>
      </span>
    )
  } else if (unsaved) body = <span className="ed-save saving">Belum tersimpan</span>
  else if (listUnsaved) body = <span className="ed-save pending" title="Tekan Simpan di acara, kisah, atau rekening yang sedang diubah">Ada isian belum disimpan</span>
  else if (status.at) {
    const t = status.at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    body = <span className="ed-save ok">Tersimpan {t}</span>
  } else body = <span className="ed-save">Tersimpan otomatis</span>
  return <span className="ed-save-wrap" role="status" aria-live="polite">{body}</span>
}
