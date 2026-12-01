import { useState } from 'react'
import api from '../../api/client.js'
import { Badge, Card, Data, Empty, PageHead, errorText, useStaff, useTitle } from '../ui.jsx'

// Songs couples can pick in the editor (Musik → "Pilih dari daftar"), instead of
// uploading their own. Everyone in the backoffice listens; only the owner uploads,
// renames and deletes (can_change). A song an invitation plays can't be deleted.
export default function MusicPage() {
  useTitle('Musik')
  const state = useStaff('music/')
  return (
    <>
      <PageHead eyebrow="Bisnis" title="Musik"
        lead="Lagu latar yang bisa dipilih pasangan di editor. Pakai lagu bebas royalti atau yang sudah berlisensi. Lagu baru langsung tampil di editor, tanpa deploy." />
      <Data state={state}>
        {d => (
          <Card title="Daftar lagu">
            {d.results.length === 0 && <Empty>Belum ada lagu. Unggah yang pertama di bawah.</Empty>}
            <div className="bo-stack">
              {d.results.map(s => <Song key={s.id} s={s} canChange={d.can_change} reload={state.reload} />)}
            </div>
            {d.can_change && <Upload reload={state.reload} />}
          </Card>
        )}
      </Data>
    </>
  )
}

function Song({ s, canChange, reload }) {
  const [title, setTitle] = useState(null)   // null: not renaming
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(request) {
    setBusy(true)
    setError('')
    try {
      await request()
      reload()
      return true
    } catch (err) {
      setError(errorText(err))
      return false
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="bo-pay-row">
      <div className="bo-pay-text">
        {title === null ? <strong>{s.title}</strong> : (
          <form className="bo-row" onSubmit={async e => { e.preventDefault(); if (await run(() => api.patch(`/staff/music/${s.id}/`, { title }))) setTitle(null) }}>
            <input className="dg-input" aria-label="Judul lagu" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />
            <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy}>Simpan</button>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setTitle(null)}>Batal</button>
          </form>
        )}
        {' '}<Badge tone={s.used_by ? 'good' : 'muted'}>{s.used_by ? `Dipakai ${s.used_by} undangan` : 'Belum dipakai'}</Badge>
        {s.audio && <audio controls preload="none" src={s.audio} style={{ display: 'block', width: '100%', marginTop: 8 }} />}
        {error && <p className="bo-action-error" role="alert">{error}</p>}
      </div>
      {canChange && title === null && (
        <div className="bo-row">
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setTitle(s.title)}>Ubah judul</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy || s.used_by > 0}
            title={s.used_by ? 'Masih dipakai undangan' : undefined}
            onClick={() => window.confirm(`Hapus "${s.title}"?`) && run(() => api.delete(`/staff/music/${s.id}/`))}>
            Hapus
          </button>
        </div>
      )}
    </div>
  )
}

function Upload({ reload }) {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [key, setKey] = useState(0)   // resets the file input after an upload
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('title', title)
      fd.append('audio', file)
      await api.post('/staff/music/', fd)
      setTitle('')
      setFile(null)
      setKey(k => k + 1)
      reload()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="bo-form bo-pay-form" onSubmit={submit}>
      <div className="bo-form-grid">
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-music-title">Judul</label>
          <input id="bo-music-title" className="dg-input" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} placeholder="mis. Instrumental Piano" />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-music-file">File lagu (mp3, m4a, ogg; maks. 10 MB)</label>
          <input key={key} id="bo-music-file" className="dg-input" type="file" required accept="audio/*" onChange={e => setFile(e.target.files?.[0] || null)} />
        </div>
      </div>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy || !file}>{busy ? 'Mengunggah…' : 'Unggah lagu'}</button>
      </div>
    </form>
  )
}
