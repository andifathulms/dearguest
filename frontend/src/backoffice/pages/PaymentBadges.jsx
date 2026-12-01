import { useState } from 'react'
import api from '../../api/client.js'
import { Card, Data, Empty, errorText, useStaff } from '../ui.jsx'

// Official bank / e-wallet logos for the couples' gift cards (PaymentBadge). A card
// whose bank name contains the name or one of the keywords (whole words) shows the
// logo; any other bank keeps its drawn badge. Everyone reads; the owner changes.
export default function PaymentBadges() {
  const state = useStaff('payment-badges/')
  return (
    <Data state={state}>
      {d => (
        <Card title="Logo bank">
          <p className="bo-quiet">Logo resmi di kartu amplop digital. Bank tanpa logo di sini memakai lencana warna bawaan.</p>
          {d.results.length === 0 && <Empty>Belum ada logo resmi.</Empty>}
          <div className="bo-stack">
            {d.results.map(b => <BadgeRow key={b.id} b={b} canChange={d.can_change} reload={state.reload} />)}
          </div>
          {d.can_change && <BadgeForm reload={state.reload} />}
        </Card>
      )}
    </Data>
  )
}

function BadgeRow({ b, canChange, reload }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  if (editing) return <BadgeForm b={b} reload={reload} done={() => setEditing(false)} />
  return (
    <div className="bo-pay-row">
      <div className="bo-pay-text bo-row">
        {b.logo && <img src={b.logo} alt="" style={{ height: 32, width: 'auto', maxWidth: 120, objectFit: 'contain' }} />}
        <div>
          <strong>{b.name}</strong>
          {b.keywords && <p className="bo-quiet">Juga cocok untuk: {b.keywords}</p>}
          {error && <p className="bo-action-error" role="alert">{error}</p>}
        </div>
      </div>
      {canChange && (
        <div className="bo-row">
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setEditing(true)}>Ubah</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm"
            onClick={async () => {
              if (!window.confirm(`Hapus logo ${b.name}? Kartu bank ini kembali memakai lencana bawaan.`)) return
              try { await api.delete(`/staff/payment-badges/${b.id}/`); reload() } catch (err) { setError(errorText(err)) }
            }}>
            Hapus
          </button>
        </div>
      )}
    </div>
  )
}

function BadgeForm({ b, reload, done }) {
  const [name, setName] = useState(b?.name || '')
  const [keywords, setKeywords] = useState(b?.keywords || '')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [key, setKey] = useState(0)
  const id = s => `bo-badge-${b?.id || 'new'}-${s}`
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('name', name)
      fd.append('keywords', keywords)
      if (file) fd.append('logo', file)
      if (b) await api.patch(`/staff/payment-badges/${b.id}/`, fd)
      else await api.post('/staff/payment-badges/', fd)
      if (!b) { setName(''); setKeywords(''); setFile(null); setKey(k => k + 1) }
      reload()
      done?.()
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
          <label className="dg-label" htmlFor={id('name')}>Nama bank</label>
          <input id={id('name')} className="dg-input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="mis. Mandiri" />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('keys')}>Nama lain (opsional, pisahkan koma)</label>
          <input id={id('keys')} className="dg-input" maxLength={200} value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="mis. bank mandiri, livin" />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('logo')}>{b ? 'Ganti logo (opsional)' : 'Logo (PNG atau WebP, latar transparan)'}</label>
          <input key={key} id={id('logo')} className="dg-input" type="file" accept="image/png,image/webp,image/jpeg" required={!b}
            onChange={e => setFile(e.target.files?.[0] || null)} />
        </div>
      </div>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy}>{b ? 'Simpan' : 'Tambah logo'}</button>
        {b && <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={done}>Batal</button>}
      </div>
    </form>
  )
}
