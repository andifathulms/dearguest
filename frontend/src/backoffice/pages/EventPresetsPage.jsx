import { useState } from 'react'
import api from '../../api/client.js'
import { Badge, Card, Data, Empty, PageHead, errorText, useStaff, useTitle } from '../ui.jsx'

// The event names the editor offers after the built-in types (Akad, Resepsi, …):
// Pengajian, Siraman, and whatever else couples ask for. Picking one saves the
// event as "Acara" with this name, so a new one needs no deploy. Everyone in the
// backoffice reads the list; only the owner changes it (can_change).
export default function EventPresetsPage() {
  useTitle('Jenis acara')
  const state = useStaff('event-presets/')
  return (
    <>
      <PageHead eyebrow="Bisnis" title="Jenis acara"
        lead="Nama acara yang bisa dipilih pasangan di editor, setelah Akad, Pemberkatan, Resepsi, dan lainnya. Perubahan langsung tampil di editor, tanpa deploy." />
      <Data state={state}>
        {d => (
          <Card title="Pilihan di editor">
            {d.results.length === 0 && <Empty>Belum ada. Tambahkan yang pertama di bawah.</Empty>}
            <div className="bo-stack">
              {d.results.map((p, i) => (
                <PresetRow key={p.id} p={p} canChange={d.can_change} reload={state.reload}
                  prev={d.results[i - 1]} next={d.results[i + 1]} />
              ))}
            </div>
            {d.can_change && <NewPreset reload={state.reload} />}
          </Card>
        )}
      </Data>
    </>
  )
}

function useAction(reload) {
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
  return { busy, error, run }
}

function PresetRow({ p, canChange, reload, prev, next }) {
  const [name, setName] = useState(null)   // null: not renaming
  const { busy, error, run } = useAction(reload)
  const patch = body => run(() => api.patch(`/staff/event-presets/${p.id}/`, body))
  // Moving swaps the two orders, so the list keeps whatever numbering it had.
  const swap = other => run(async () => {
    await api.patch(`/staff/event-presets/${p.id}/`, { order: other.order })
    await api.patch(`/staff/event-presets/${other.id}/`, { order: p.order === other.order ? p.order + 1 : p.order })
  })

  if (name !== null) {
    return (
      <form className="bo-form bo-pay-form" onSubmit={async e => { e.preventDefault(); if (await patch({ name })) setName(null) }}>
        <div className="dg-field">
          <label className="dg-label" htmlFor={`bo-preset-${p.id}`}>Nama acara</label>
          <input id={`bo-preset-${p.id}`} className="dg-input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} />
        </div>
        {error && <p className="bo-action-error" role="alert">{error}</p>}
        <div className="bo-row">
          <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy}>Simpan</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setName(null)}>Batal</button>
        </div>
      </form>
    )
  }
  return (
    <div className="bo-pay-row">
      <div className="bo-pay-text">
        <strong>{p.name}</strong> <Badge tone={p.is_active ? 'good' : 'muted'}>{p.is_active ? 'Tampil' : 'Disembunyikan'}</Badge>
        {error && <p className="bo-action-error" role="alert">{error}</p>}
      </div>
      {canChange && (
        <div className="bo-row">
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy || !prev} onClick={() => swap(prev)} aria-label={`${p.name} naik`}>↑</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy || !next} onClick={() => swap(next)} aria-label={`${p.name} turun`}>↓</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy} onClick={() => patch({ is_active: !p.is_active })}>
            {p.is_active ? 'Sembunyikan' : 'Tampilkan'}
          </button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setName(p.name)}>Ubah</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy}
            onClick={() => window.confirm(`Hapus "${p.name}"? Acara yang sudah memakainya tetap bernama ${p.name}.`) && run(() => api.delete(`/staff/event-presets/${p.id}/`))}>
            Hapus
          </button>
        </div>
      )}
    </div>
  )
}

function NewPreset({ reload }) {
  const [name, setName] = useState('')
  const { busy, error, run } = useAction(reload)
  return (
    <form className="bo-form bo-pay-form" onSubmit={async e => {
      e.preventDefault()
      if (await run(() => api.post('/staff/event-presets/', { name }))) setName('')
    }}>
      <div className="dg-field">
        <label className="dg-label" htmlFor="bo-preset-new">Tambah jenis acara</label>
        <input id="bo-preset-new" className="dg-input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="mis. Mappacci, Ngeuyeuk Seureuh" />
      </div>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy}>Tambah</button>
      </div>
    </form>
  )
}
