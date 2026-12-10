import { useState } from 'react'
import api from '../../api/client.js'
import { Badge, Card, Data, Empty, PageHead, errorText, rupiah, useStaff, useTitle } from '../ui.jsx'
import PaymentBadges from './PaymentBadges.jsx'

// Where couples pay (QRIS and accounts on the editor's publish card), the
// invitation's price and the add-ons. Everyone in the backoffice reads it;
// only the owner changes it (can_change).

const KINDS = [
  { value: 'qris', label: 'QRIS' }, { value: 'bank', label: 'Transfer bank' }, { value: 'ewallet', label: 'E-wallet' },
]
const kindLabel = k => KINDS.find(x => x.value === k)?.label || k

export default function PaymentSettingsPage() {
  useTitle('Pembayaran')
  const state = useStaff('payment-settings/')
  return (
    <>
      <PageHead eyebrow="Bisnis" title="Pembayaran"
        lead="Cara bayar yang tampil di editor pasangan, harga undangan, dan tambahan. Perubahan langsung tampil di situs, tanpa deploy." />
      <Data state={state}>
        {d => (
          <div className="bo-stack">
            <Methods d={d} reload={state.reload} />
            <Prices title="Harga undangan" rows={d.plans} path="plans" canChange={d.can_change} reload={state.reload} />
            <Prices title="Tambahan" rows={d.addons} path="addons" canChange={d.can_change} reload={state.reload} addon />
            <PaymentBadges />
          </div>
        )}
      </Data>
    </>
  )
}

/* ---------------- Cara bayar ---------------- */

function Methods({ d, reload }) {
  const [adding, setAdding] = useState(false)
  return (
    <Card title="Cara bayar" aside={d.can_change && !adding
      ? <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={() => setAdding(true)}>Tambah</button> : null}>
      <p className="bo-quiet">Tampil di kartu Publikasikan, urut dari atas. QRIS statis jenis Usaha Mikro: tanpa biaya untuk transaksi sampai Rp500.000.</p>
      {adding && <MethodForm onDone={() => { setAdding(false); reload() }} onCancel={() => setAdding(false)} />}
      {d.methods.length === 0 && !adding && <Empty>Belum ada cara bayar. Pasangan melihat "Nomor rekening dikirim admin lewat WhatsApp".</Empty>}
      <div className="bo-pay-list">
        {d.methods.map(m => <Method key={m.id} m={m} canChange={d.can_change} reload={reload} />)}
      </div>
    </Card>
  )
}

function Method({ m, canChange, reload }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  if (editing) return <MethodForm m={m} onDone={() => { setEditing(false); reload() }} onCancel={() => setEditing(false)} />
  async function remove() {
    if (!window.confirm(`Hapus ${m.label}?`)) return
    try { await api.delete(`/staff/payment-methods/${m.id}/`); reload() } catch (err) { setError(errorText(err)) }
  }
  return (
    <div className="bo-pay-row">
      {m.qris_image ? <a href={m.qris_image} target="_blank" rel="noopener noreferrer"><img className="bo-pay-qris" src={m.qris_image} alt={`QRIS ${m.label}`} /></a> : null}
      <div className="bo-pay-text">
        <strong>{m.label}</strong> <Badge tone={m.is_active ? 'good' : 'muted'}>{m.is_active ? 'Tampil' : 'Disembunyikan'}</Badge>
        <p className="bo-quiet">{kindLabel(m.kind)}{m.account_number ? ` · ${m.account_number}` : ''}{m.account_name ? ` · a.n. ${m.account_name}` : ''}</p>
        {error && <p className="bo-action-error" role="alert">{error}</p>}
      </div>
      {canChange && (
        <div className="bo-row">
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setEditing(true)}>Ubah</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={remove}>Hapus</button>
        </div>
      )}
    </div>
  )
}

function MethodForm({ m, onDone, onCancel }) {
  const [form, setForm] = useState({
    kind: m?.kind || 'qris', label: m?.label || (m ? '' : 'QRIS'), account_number: m?.account_number || '',
    account_name: m?.account_name || '', is_active: m ? m.is_active : true,
  })
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = patch => setForm(f => ({ ...f, ...patch }))
  const id = name => `bo-pm-${name}-${m?.id || 'new'}`

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const data = new FormData()
    Object.entries(form).forEach(([k, v]) => data.append(k, typeof v === 'boolean' ? (v ? 'true' : 'false') : v))
    if (file) data.append('qris_image', file)
    try {
      if (m) await api.patch(`/staff/payment-methods/${m.id}/`, data)
      else await api.post('/staff/payment-methods/', data)
      onDone()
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
          <label className="dg-label" htmlFor={id('kind')}>Jenis</label>
          <select id={id('kind')} className="dg-input" value={form.kind}
            onChange={e => set({ kind: e.target.value, label: !m && e.target.value === 'qris' ? 'QRIS' : form.label })}>
            {KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('label')}>Nama</label>
          <input id={id('label')} className="dg-input" required maxLength={60} value={form.label}
            placeholder={form.kind === 'qris' ? 'QRIS' : 'mis. BCA atau GoPay'} onChange={e => set({ label: e.target.value })} />
        </div>
        {form.kind !== 'qris' && (
          <div className="dg-field">
            <label className="dg-label" htmlFor={id('number')}>Nomor rekening / e-wallet</label>
            <input id={id('number')} className="dg-input" required inputMode="numeric" maxLength={40} value={form.account_number}
              onChange={e => set({ account_number: e.target.value })} />
          </div>
        )}
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('name')}>Atas nama</label>
          <input id={id('name')} className="dg-input" maxLength={120} value={form.account_name}
            onChange={e => set({ account_name: e.target.value })} />
        </div>
        {form.kind === 'qris' && (
          <div className="dg-field">
            <label className="dg-label" htmlFor={id('qris')}>Gambar QRIS {m?.qris_image ? '(kosongkan untuk tetap memakai yang lama)' : ''}</label>
            <input id={id('qris')} className="dg-input" type="file" accept="image/png,image/jpeg,image/webp"
              required={!m?.qris_image} onChange={e => setFile(e.target.files[0] || null)} />
          </div>
        )}
      </div>
      <label className="bo-check">
        <input type="checkbox" checked={form.is_active} onChange={e => set({ is_active: e.target.checked })} /> Tampilkan ke pasangan
      </label>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-ink dg-btn-sm" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onCancel}>Batal</button>
      </div>
    </form>
  )
}

/* ---------------- Harga & tambahan ---------------- */

function Prices({ title, rows, path, canChange, reload, addon }) {
  return (
    <Card title={title}>
      {addon && <p className="bo-quiet">Dipilih pasangan saat bayar atau sesudah undangan aktif. Voucher tidak berlaku untuk tambahan.</p>}
      {!addon && <p className="bo-quiet">Harga satu undangan, sekali bayar. Voucher memotong harga ini.</p>}
      <div className="bo-pay-list">
        {rows.map(r => <PriceRow key={r.id} r={r} path={path} canChange={canChange} reload={reload} addon={addon} />)}
      </div>
      {addon && canChange && <NewAddon reload={reload} />}
    </Card>
  )
}

// What each built-in add-on does in the app; any other one is a service.
const ADDON_EFFECT = {
  'buku-tamu': 'Membuka link penerima tamu.',
  'undangan-kedua': 'Menambah satu undangan di akun pasangan.',
  'aktif-1-tahun': 'Undangan aktif sampai 1 tahun setelah pernikahan.',
  'photobooth': 'Membuka Photobooth: bingkai undangan untuk foto tamu, dan bagiannya di undangan.',
  'kamera-tamu-5': 'Membuka Kamera Tamu: 5 foto per HP tamu, maks. 750 foto per pernikahan.',
  'kamera-tamu-10': 'Membuka Kamera Tamu: 10 foto per HP tamu, maks. 1.500 foto per pernikahan.',
  'kamera-tamu-24': 'Membuka Kamera Tamu: 24 foto per HP tamu, maks. 2.500 foto per pernikahan (tidak dijual lagi).',
}

function NewAddon({ reload }) {
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = patch => setForm(f => ({ ...f, ...patch }))
  if (!form) {
    return (
      <div className="bo-row">
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setForm({ name: '', price: '', description: '' })}>+ Tambah tambahan</button>
      </div>
    )
  }
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post('/staff/addons/', { ...form, price: Number(form.price), is_active: true })
      setForm(null)
      reload()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="bo-form bo-pay-form" onSubmit={submit}>
      <p className="bo-quiet">Tambahan baru adalah layanan yang dikerjakan staf (seperti Kami Bantu Isi). Setelah pembayaran dikonfirmasi, kerjakan secara manual.</p>
      <div className="bo-form-grid">
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-addon-new-name">Nama</label>
          <input id="bo-addon-new-name" className="dg-input" required maxLength={60} value={form.name} onChange={e => set({ name: e.target.value })} />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-addon-new-price">Harga (Rp)</label>
          <input id="bo-addon-new-price" className="dg-input" required inputMode="numeric" value={form.price} onChange={e => set({ price: e.target.value.replace(/\D/g, '') })} />
        </div>
        <div className="dg-field bo-span">
          <label className="dg-label" htmlFor="bo-addon-new-desc">Keterangan</label>
          <input id="bo-addon-new-desc" className="dg-input" maxLength={200} value={form.description} onChange={e => set({ description: e.target.value })} />
        </div>
      </div>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-ink dg-btn-sm" disabled={busy}>{busy ? 'Menyimpan…' : 'Tambah'}</button>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setForm(null)}>Batal</button>
      </div>
    </form>
  )
}

function PriceRow({ r, path, canChange, reload, addon }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const id = name => `bo-${path}-${name}-${r.id}`
  function start() {
    setForm(addon
      ? { name: r.name, price: String(r.price), description: r.description, is_active: r.is_active }
      : { name: r.name, price: String(r.price), compare_at_price: r.compare_at_price ? String(r.compare_at_price) : '', badge: r.badge })
    setEditing(true)
  }
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.patch(`/staff/${path}/${r.id}/`, { ...form, price: Number(form.price),
        ...(addon ? {} : { compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null }) })
      setEditing(false)
      reload()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  const set = patch => setForm(f => ({ ...f, ...patch }))
  const digits = v => v.replace(/\D/g, '')
  // Add-ons go on and off sale in one click.
  async function toggleSale() {
    setBusy(true)
    setError('')
    try {
      await api.patch(`/staff/${path}/${r.id}/`, { is_active: !r.is_active })
      reload()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="bo-pay-row">
        <div className="bo-pay-text">
          <strong>{r.name}</strong> <span className="dg-num">{rupiah(r.price)}</span>
          {r.compare_at_price ? <s className="bo-quiet"> {rupiah(r.compare_at_price)}</s> : null}
          {addon && <> <Badge tone={r.is_active ? 'good' : 'muted'}>{r.is_active ? 'Dijual' : 'Disembunyikan'}</Badge></>}
          {!addon && r.badge && <> <Badge>{r.badge}</Badge></>}
          {addon && r.description && <p className="bo-quiet">{r.description}</p>}
          {addon && <p className="bo-quiet">{ADDON_EFFECT[r.slug] || 'Layanan, dikerjakan staf.'}</p>}
          {error && <p className="bo-action-error" role="alert">{error}</p>}
        </div>
        {canChange && (
          <div className="bo-row">
            {addon && (
              <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy} onClick={toggleSale}>
                {r.is_active ? 'Sembunyikan' : 'Jual lagi'}
              </button>
            )}
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={start}>Ubah</button>
          </div>
        )}
      </div>
    )
  }
  return (
    <form className="bo-form bo-pay-form" onSubmit={submit}>
      <div className="bo-form-grid">
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('name')}>Nama</label>
          <input id={id('name')} className="dg-input" required maxLength={60} value={form.name} onChange={e => set({ name: e.target.value })} />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor={id('price')}>Harga (Rp)</label>
          <input id={id('price')} className="dg-input" required inputMode="numeric" value={form.price} onChange={e => set({ price: digits(e.target.value) })} />
        </div>
        {!addon && (
          <>
            <div className="dg-field">
              <label className="dg-label" htmlFor={id('was')}>Harga coret (opsional)</label>
              <input id={id('was')} className="dg-input" inputMode="numeric" value={form.compare_at_price}
                placeholder="hanya harga yang benar pernah berlaku" onChange={e => set({ compare_at_price: digits(e.target.value) })} />
            </div>
            <div className="dg-field">
              <label className="dg-label" htmlFor={id('badge')}>Label</label>
              <input id={id('badge')} className="dg-input" maxLength={40} value={form.badge} placeholder="mis. Sekali bayar" onChange={e => set({ badge: e.target.value })} />
            </div>
          </>
        )}
        {addon && (
          <div className="dg-field bo-span">
            <label className="dg-label" htmlFor={id('desc')}>Keterangan</label>
            <input id={id('desc')} className="dg-input" maxLength={200} value={form.description} onChange={e => set({ description: e.target.value })} />
          </div>
        )}
      </div>
      {addon && (
        <label className="bo-check">
          <input type="checkbox" checked={form.is_active} onChange={e => set({ is_active: e.target.checked })} /> Dijual (tampil di situs dan editor)
        </label>
      )}
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-ink dg-btn-sm" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setEditing(false)}>Batal</button>
      </div>
    </form>
  )
}
