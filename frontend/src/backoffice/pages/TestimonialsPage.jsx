import { useState } from 'react'
import api from '../../api/client.js'
import { selectableThemes } from '../../themes/registry.js'
import { Badge, Card, Data, Empty, PageHead, Search, date, errorText, useStaff, useTitle } from '../ui.jsx'

// Real couples on the landing page ("Kata mereka yang sudah mengirim"). Everyone in the
// backoffice reads; the owner picks a couple's invitation, writes their words, and
// publishes once the couple agreed (consented_at). Three show side by side; more wrap.
const THEMES = selectableThemes()

const firstWords = names => names.split('&').map(n => n.trim().split(/\s+/)[0]).filter(Boolean).join(' & ')

export default function TestimonialsPage() {
  useTitle('Testimoni')
  const state = useStaff('testimonials/')
  const [editing, setEditing] = useState(null)   // null, 'new' or a row
  return (
    <>
      <PageHead eyebrow="Bisnis" title="Testimoni"
        lead="Pasangan sungguhan di halaman depan. Pilih undangannya, tulis kata-kata mereka, lalu tampilkan setelah mereka setuju. Langsung tampil, tanpa deploy." />
      <Data state={state}>
        {d => (
          <Card title="Di halaman depan" aside={d.can_change && editing === null &&
            <button type="button" className="dg-btn dg-btn-primary dg-btn-sm" onClick={() => setEditing('new')}>Tambah testimoni</button>}>
            {editing === 'new' && <TestimonialForm onDone={() => { setEditing(null); state.reload() }} />}
            {d.results.length === 0 && editing !== 'new' && <Empty>Belum ada testimoni. Bagian ini tersembunyi di halaman depan sampai ada satu yang tampil.</Empty>}
            <div className="bo-pay-list">
              {d.results.map(t => (editing?.id === t.id
                ? <TestimonialForm key={t.id} row={t} onDone={() => { setEditing(null); state.reload() }} />
                : <Row key={t.id} t={t} canChange={d.can_change && editing === null} onEdit={() => setEditing(t)} reload={state.reload} />))}
            </div>
          </Card>
        )}
      </Data>
    </>
  )
}

function Row({ t, canChange, onEdit, reload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(request) {
    setBusy(true)
    setError('')
    try { await request(); reload() } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }
  return (
    <div className="bo-pay-row bo-quote-row">
      {t.photo ? <img className="bo-quote-photo" src={t.photo} alt="" /> : <span className="bo-quote-photo empty" aria-hidden="true" />}
      <div className="bo-pay-text">
        <strong>{t.names}</strong>{t.city && <span className="dg-small"> · {t.city}</span>}{' '}
        {t.is_sample ? <Badge tone="warn">Contoh</Badge> : t.is_published ? <Badge tone="good">Tampil</Badge> : <Badge>Disembunyikan</Badge>}
        <p className="bo-quote-text">“{t.quote}”</p>
        <p className="bo-note">
          {t.invitation ? <>Undangan <a href={`/${t.invitation.slug}`} target="_blank" rel="noopener noreferrer">/{t.invitation.slug}</a>{!t.invitation.public && ' (belum/tidak lagi bisa dibuka tamu)'}</> : 'Tanpa undangan'}
          {t.show_invitation && ' · tautan undangan tampil'}
          {' · '}{t.consented_at ? `Setuju ${date(t.consented_at)}${t.consent_note ? ` (${t.consent_note})` : ''}` : 'Belum ada persetujuan'}
        </p>
        {error && <p className="bo-action-error" role="alert">{error}</p>}
      </div>
      {canChange && (
        <div className="bo-row">
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onEdit}>Ubah</button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy}
            onClick={() => run(() => api.patch(`/staff/testimonials/${t.id}/`, { is_published: !t.is_published }))}>
            {t.is_published ? 'Sembunyikan' : 'Tampilkan'}
          </button>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" disabled={busy}
            onClick={() => window.confirm(`Hapus testimoni ${t.names}?`) && run(() => api.delete(`/staff/testimonials/${t.id}/`))}>
            Hapus
          </button>
        </div>
      )}
    </div>
  )
}

// Find a couple's invitation by names or link; picking one fills the names and theme.
function InvitationPicker({ value, onPick }) {
  const [q, setQ] = useState('')
  const found = useStaff('invitations/', q ? { q } : { status: 'live' })
  if (value) {
    return (
      <p className="bo-note-strong">
        {value.couple || value.names} · <a href={`/${value.slug}`} target="_blank" rel="noopener noreferrer">/{value.slug}</a>{' '}
        <button type="button" className="bo-link-btn" onClick={() => onPick(null)}>Ganti</button>
      </p>
    )
  }
  return (
    <div className="bo-stack bo-quote-picker">
      <Search id="bo-quote-search" value={q} onChange={setQ} placeholder="Cari nama mempelai atau tautan" />
      {found.data && (found.data.results.length ? (
        <div className="bo-quote-hits">
          {found.data.results.slice(0, 6).map(inv => (
            <button key={inv.id} type="button" className="bo-quote-hit" onClick={() => onPick(inv)}>
              <b>{inv.names}</b><span>/{inv.slug} · {inv.theme_name || inv.theme}{inv.wedding_date ? ` · ${date(inv.wedding_date)}` : ''}</span>
            </button>
          ))}
        </div>
      ) : <p className="bo-note">Tidak ada undangan yang cocok.</p>)}
    </div>
  )
}

function TestimonialForm({ row, onDone }) {
  const [f, setF] = useState(() => ({
    names: row?.names || '', city: row?.city || '', quote: row?.quote || '', theme: row?.theme || '',
    consented_at: row?.consented_at || '', consent_note: row?.consent_note || '',
    show_invitation: row?.show_invitation || false, is_published: row?.is_published || false,
  }))
  const [inv, setInv] = useState(row?.invitation || null)
  const [photo, setPhoto] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (key, value) => setF(s => ({ ...s, [key]: value }))

  function pick(next) {
    setInv(next)
    if (!next) { set('show_invitation', false); return }
    setF(s => ({ ...s, names: s.names || firstWords(next.names || ''), theme: s.theme || '' }))
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fd = new FormData()
      Object.entries(f).forEach(([k, v]) => fd.append(k, typeof v === 'boolean' ? String(v) : v))
      fd.append('invitation', inv?.id || '')
      if (photo) fd.append('photo', photo)
      if (removePhoto && !photo) fd.append('remove_photo', 'true')
      if (row) await api.patch(`/staff/testimonials/${row.id}/`, fd)
      else await api.post('/staff/testimonials/', fd)
      onDone()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="bo-form bo-pay-form" onSubmit={submit}>
      <div className="dg-field">
        <span className="dg-label">Undangan mereka</span>
        <InvitationPicker value={inv} onPick={pick} />
      </div>
      <div className="bo-form-grid">
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-names">Nama pasangan</label>
          <input id="bo-q-names" className="dg-input" required maxLength={80} value={f.names} onChange={e => set('names', e.target.value)} placeholder="mis. Rani & Dimas" />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-city">Kota (boleh kosong)</label>
          <input id="bo-q-city" className="dg-input" maxLength={60} value={f.city} onChange={e => set('city', e.target.value)} placeholder="mis. Makassar" />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-theme">Sampul tema</label>
          <select id="bo-q-theme" className="dg-input" value={f.theme} onChange={e => set('theme', e.target.value)}>
            <option value="">{inv ? 'Tema undangannya' : '(tanpa sampul)'}</option>
            {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="dg-field bo-span">
          <label className="dg-label" htmlFor="bo-q-quote">Kata-kata mereka ({f.quote.length}/400)</label>
          <textarea id="bo-q-quote" className="dg-input" required rows={3} maxLength={400} value={f.quote} onChange={e => set('quote', e.target.value)}
            placeholder="Tulis persis seperti yang mereka sampaikan. Rapikan ejaan boleh, ubah maksud jangan." />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-photo">Foto berdua (boleh kosong)</label>
          <input id="bo-q-photo" className="dg-input" type="file" accept="image/*" onChange={e => setPhoto(e.target.files?.[0] || null)} />
          {row?.photo && !photo && (
            <label className="bo-check"><input type="checkbox" checked={removePhoto} onChange={e => setRemovePhoto(e.target.checked)} /> Hapus foto sekarang</label>
          )}
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-consent">Tanggal mereka setuju</label>
          <input id="bo-q-consent" className="dg-input" type="date" value={f.consented_at} onChange={e => set('consented_at', e.target.value)} />
        </div>
        <div className="dg-field">
          <label className="dg-label" htmlFor="bo-q-note">Cara setuju</label>
          <input id="bo-q-note" className="dg-input" maxLength={200} value={f.consent_note} onChange={e => set('consent_note', e.target.value)} placeholder="mis. lewat WhatsApp" />
        </div>
      </div>
      <div className="bo-stack bo-quote-flags">
        <label className="bo-check">
          <input type="checkbox" disabled={!inv} checked={f.show_invitation} onChange={e => set('show_invitation', e.target.checked)} />
          Tampilkan tautan ke undangan mereka
        </label>
        <p className="bo-note">Pengunjung bisa membuka seluruh undangan, termasuk alamat acara dan rekening amplop. Centang hanya bila pasangan setuju untuk itu juga. Tautan hilang sendiri saat undangan berakhir.</p>
        <label className="bo-check">
          <input type="checkbox" checked={f.is_published} onChange={e => set('is_published', e.target.checked)} />
          Tampilkan di halaman depan
        </label>
      </div>
      {error && <p className="bo-action-error" role="alert">{error}</p>}
      <div className="bo-row">
        <button type="submit" className="dg-btn dg-btn-primary dg-btn-sm" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onDone}>Batal</button>
      </div>
    </form>
  )
}
