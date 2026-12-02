import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import api from '../api/client.js'
import { guestUrl } from '../utils/publicUrl.js'
import { waLink } from '../utils/whatsapp.js'
import { copyText } from '../utils/clipboard.js'
import { normGroup, seesEvent } from '../utils/events.js'
import GuestImport from './GuestImport.jsx'
import { EventChips, Sheet, TrIcon, eventName, eventWhen } from './guests/shared.jsx'

// "Daftar tamu": build the list, pick each guest's events, send the links.
// The page (DashboardRSVP) loads {guests, events, stats} and passes them in;
// every change here calls `reload`.

export const STATUS_FILTERS = [
  { id: 'all', label: 'Semua', test: () => true },
  { id: 'unsent', label: 'Belum dikirim', test: g => !g.sent_at },
  { id: 'unopened', label: 'Belum dibuka', test: g => g.sent_at && !g.open_count },
  { id: 'no_rsvp', label: 'Belum RSVP', test: g => !g.responded },
  { id: 'reminded', label: 'Sudah diingatkan', test: g => g.reminded_at && !g.responded },
  { id: 'yes', label: 'Hadir', test: g => g.attending === true },
  { id: 'no', label: 'Tidak hadir', test: g => g.attending === false },
  { id: 'arrived', label: 'Sudah check-in', test: g => g.checked_in },
]
const PAX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export default function GuestManager({ slug, data, reload, wa, filter, setFilter, eventFilter, setEventFilter }) {
  const { guests, events, stats } = data
  const t = wa.t
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [selected, setSelected] = useState(() => new Set())
  const [sheet, setSheet] = useState(null)   // {kind: 'add' | 'edit' | 'qr' | 'events' | 'group', guest?}
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  const many = events.length > 1

  function flash(msg) {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const groups = useMemo(() => {
    const seen = new Map()
    for (const g of guests) if (g.group.trim()) seen.set(normGroup(g.group), g.group.trim())
    return [...seen.values()].sort((a, b) => a.localeCompare(b))
  }, [guests])

  const statusTest = (STATUS_FILTERS.find(f => f.id === filter) || STATUS_FILTERS[0]).test
  const needle = q.trim().toLowerCase()
  const shown = guests.filter(g =>
    statusTest(g) &&
    (!eventFilter || g.seen_event_ids.includes(eventFilter)) &&
    (!group || normGroup(g.group) === normGroup(group)) &&
    (!needle || `${g.name} ${g.whatsapp} ${g.group} ${g.table} ${g.code}`.toLowerCase().includes(needle)))
  const count = test => guests.filter(test).length

  // Selection is kept to the guests still on the list.
  useEffect(() => {
    setSelected(sel => new Set([...sel].filter(id => guests.some(g => g.id === id))))
  }, [guests])
  const allShown = shown.length > 0 && shown.every(g => selected.has(g.id))
  function toggleOne(id) {
    setSelected(sel => { const next = new Set(sel); next.has(id) ? next.delete(id) : next.add(id); return next })
  }
  function toggleAll() {
    setSelected(sel => {
      const next = new Set(sel)
      shown.forEach(g => (allShown ? next.delete(g.id) : next.add(g.id)))
      return next
    })
  }

  async function patch(g, body, failMsg = 'Gagal menyimpan') {
    try {
      await api.patch(`/invitations/${slug}/guests/${g.id}/`, body)
      await reload()
      return true
    } catch (err) {
      const d = err.response?.data || {}
      flash(d.event_ids?.[0] || d.name?.[0] || d.max_pax?.[0] || failMsg)
      return false
    }
  }

  function toggleEvent(g, id) {
    const next = g.seen_event_ids.includes(id) ? g.seen_event_ids.filter(x => x !== id) : [...g.seen_event_ids, id]
    if (next.length === 0) { flash('Tamu harus diundang ke minimal satu acara'); return }
    patch(g, { event_ids: next })
  }

  async function remove(g) {
    if (!window.confirm(`Hapus ${g.name} dari daftar tamu?`)) return
    try {
      await api.delete(`/invitations/${slug}/guests/${g.id}/`)
      await reload()
      flash(`${g.name} dihapus`)
    } catch { flash('Gagal menghapus') }
  }

  function sendWa(g) {
    window.open(waLink(g.whatsapp, wa.messageFor(g)), '_blank', 'noopener')
    if (!g.sent_at) patch(g, { sent_at: new Date().toISOString() })
  }

  async function bulk(body, done) {
    try {
      const res = await api.post(`/invitations/${slug}/guests/bulk/`, { ids: [...selected], ...body })
      await reload()
      const { updated, skipped } = res.data
      flash(done(updated) + (skipped.length ? ` · ${skipped.length} dilewati (minimal satu acara)` : ''))
      setSheet(null)
      if (body.action === 'delete') setSelected(new Set())
    } catch { flash('Gagal menyimpan') }
  }

  function bulkDelete() {
    if (!window.confirm(`Hapus ${selected.size} tamu dari daftar? Link mereka berhenti bekerja.`)) return
    bulk({ action: 'delete' }, n => `${n} tamu dihapus`)
  }

  const sent = stats.sent ?? guests.filter(g => g.sent_at).length

  return (
    <div className="tr-guests">
      {stats.awaiting_reply > 0 && (
        <div className="tr-banner">
          <p><strong>{stats.awaiting_reply} tamu</strong> sudah dikirimi undangan tapi belum mengisi RSVP.</p>
          <Link className="dg-btn dg-btn-line dg-btn-sm" to={`/dashboard/${slug}/kirim?mode=pengingat`}>Ingatkan mereka</Link>
        </div>
      )}

      <div className="tr-toolbar">
        <label className="tr-search">
          {TrIcon.search}
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, nomor, grup, meja" aria-label="Cari tamu" />
        </label>
        {groups.length > 0 && (
          <select className="tr-select" value={group} onChange={e => setGroup(e.target.value)} aria-label="Saring grup">
            <option value="">Semua grup</option>
            {groups.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        )}
        <button type="button" className="dg-btn dg-btn-ink dg-btn-sm tr-add-btn" onClick={() => setSheet({ kind: 'add' })}>
          {TrIcon.plus} Tambah tamu
        </button>
      </div>

      {guests.length > 0 && (
        <div className="tr-filters">
          <div className="tr-chips" role="group" aria-label="Saring status">
            {STATUS_FILTERS.map(f => {
              const n = count(f.test)
              if (f.id !== 'all' && n === 0 && filter !== f.id) return null
              return (
                <button key={f.id} type="button" className="dg-chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label} <span className="count">{n}</span>
                </button>
              )
            })}
          </div>
          {many && (
            <div className="tr-chips" role="group" aria-label="Saring acara">
              <span className="tr-chips-label">Acara</span>
              {events.map(e => (
                <button key={e.id} type="button" className="dg-chip" aria-pressed={eventFilter === e.id} title={eventWhen(e)}
                  onClick={() => setEventFilter(eventFilter === e.id ? null : e.id)}>
                  {eventName(e, t)} <span className="count">{count(g => g.seen_event_ids.includes(e.id))}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {guests.length === 0 ? (
        <div className="tr-empty">
          <h3>Belum ada tamu</h3>
          <p>Tambahkan tamu untuk membuat link dan QR pribadi masing-masing. Ketik namanya, atau tempel dari Excel / Google Sheets.</p>
          <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={() => setSheet({ kind: 'add' })}>{TrIcon.plus} Tambah tamu</button>
        </div>
      ) : (
        <div className="tr-list">
          <div className="tr-list-head">
            <label className="tr-check">
              <input type="checkbox" checked={allShown} onChange={toggleAll} disabled={shown.length === 0} />
              <span>{shown.length === guests.length ? `${guests.length} tamu` : `${shown.length} dari ${guests.length} tamu`}</span>
            </label>
            <span className="tr-list-note">{sent} sudah dikirimi undangan</span>
          </div>
          {shown.length === 0 && <div className="tr-none">Tidak ada tamu yang cocok.</div>}
          {shown.map(g => (
            <GuestRow key={g.id} g={g} events={events} t={t} many={many} selected={selected.has(g.id)}
              onSelect={() => toggleOne(g.id)} onToggleEvent={id => toggleEvent(g, id)}
              onSend={() => sendWa(g)} sendReady={wa.ready}
              onEdit={() => setSheet({ kind: 'edit', guest: g })}
              onQr={() => setSheet({ kind: 'qr', guest: g })}
              onCopy={() => copyText(guestUrl(slug, g.code)).then(() => flash('Link disalin'))}
              onCheckIn={() => patch(g, { checked_in: !g.checked_in }, 'Gagal memperbarui')}
              onRemove={() => remove(g)} />
          ))}
        </div>
      )}

      {selected.size > 0 && !sheet && (
        <div className="tr-bulk" role="region" aria-label="Aksi untuk tamu terpilih">
          <span><strong>{selected.size}</strong> tamu dipilih</span>
          <div>
            {many && <button type="button" className="dg-btn dg-btn-gold dg-btn-sm" onClick={() => setSheet({ kind: 'events' })}>Undang ke acara…</button>}
            <button type="button" className="dg-btn dg-btn-sm tr-bulk-btn" onClick={() => setSheet({ kind: 'group' })}>Ubah grup</button>
            <button type="button" className="dg-btn dg-btn-sm tr-bulk-btn" onClick={bulkDelete}>Hapus</button>
            <button type="button" className="dg-btn dg-btn-sm tr-bulk-btn" onClick={() => setSelected(new Set())}>Batal</button>
          </div>
        </div>
      )}

      {sheet?.kind === 'add' && (
        <AddGuests slug={slug} guests={guests} events={events} groups={groups} t={t}
          onClose={() => setSheet(null)} onDone={async msg => { await reload(); flash(msg) }} />
      )}
      {sheet?.kind === 'edit' && (
        <EditGuest guest={sheet.guest} events={events} groups={groups} t={t} onClose={() => setSheet(null)}
          onSave={async body => { if (await patch(sheet.guest, body)) { setSheet(null); flash('Tersimpan') } }} />
      )}
      {sheet?.kind === 'qr' && <QrSheet slug={slug} guest={sheet.guest} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'events' && (
        <BulkEvents count={selected.size} guests={guests.filter(g => selected.has(g.id))} events={events} t={t}
          onClose={() => setSheet(null)} onSave={body => bulk({ action: 'events', ...body }, n => `Acara diperbarui untuk ${n} tamu`)} />
      )}
      {sheet?.kind === 'group' && (
        <BulkGroup count={selected.size} groups={groups} onClose={() => setSheet(null)}
          onSave={name => bulk({ action: 'group', group: name }, n => `Grup ${n} tamu diubah`)} />
      )}

      {toast && <div className="tr-toast" role="status">{toast}</div>}
    </div>
  )
}

function statusPills(g, events, t) {
  const pills = []
  if (g.is_walk_in) pills.push(['', 'Datang tanpa undangan'])
  else if (!g.sent_at) pills.push(['', 'Belum dikirim'])
  else {
    pills.push(['ok', 'Terkirim'])
    pills.push(g.open_count > 0 ? ['ok', `Dibuka${g.open_count > 1 ? ` ${g.open_count}×` : ''}`] : ['wait', 'Belum dibuka'])
  }
  if (g.responded) {
    if (g.attending) {
      const which = g.rsvp_event_ids && events.length > 1
        ? ` · ${events.filter(e => g.rsvp_event_ids.includes(e.id)).map(e => eventName(e, t)).join(', ')}` : ''
      pills.push(['ok', `Hadir · ${g.rsvp_pax ?? 1} org${which}`])
    } else pills.push(['no', 'Tidak hadir'])
  } else if (g.sent_at) pills.push([g.reminded_at ? 'wait' : '', g.reminded_at ? 'Diingatkan, belum RSVP' : 'Belum RSVP'])
  if (g.checked_in) pills.push(['ok', `Check-in${g.arrived_pax ? ` · ${g.arrived_pax} org` : ''}${g.envelope_no ? ` · amplop ${g.envelope_no}` : ''}`])
  return pills
}

function GuestRow({ g, events, t, many, selected, onSelect, onToggleEvent, onSend, sendReady, onEdit, onQr, onCopy, onCheckIn, onRemove }) {
  const [menu, setMenu] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!menu) return
    const close = e => { if (!ref.current?.contains(e.target)) setMenu(false) }
    const esc = e => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [menu])
  const meta = [g.group, g.max_pax ? `untuk ${g.max_pax} orang` : null, g.table ? `meja ${g.table}` : null].filter(Boolean)
  const act = fn => () => { setMenu(false); fn() }

  return (
    <div className={`tr-row${selected ? ' sel' : ''}${g.checked_in ? ' in' : ''}`}>
      <label className="tr-check"><input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Pilih ${g.name}`} /></label>
      <div className="tr-row-main">
        <button type="button" className="tr-row-name" onClick={onEdit}>{g.name}</button>
        <div className="tr-row-meta">
          {meta.join(' · ')}
          {Array.isArray(g.event_ids) && many && <span className="tr-manual">{meta.length ? ' · ' : ''}acara dipilih manual</span>}
        </div>
        {many && <EventChips events={events} t={t} value={g.seen_event_ids} onToggle={onToggleEvent} label={`Acara untuk ${g.name}`} />}
        <div className="tr-pills">
          {statusPills(g, events, t).map(([tone, text]) => <span key={text} className={`tr-pill ${tone}`}>{text}</span>)}
        </div>
      </div>
      <div className="tr-row-acts" ref={ref}>
        <button type="button" className="tr-icon wa" onClick={onSend} disabled={!sendReady} aria-label={`Kirim undangan ke ${g.name} lewat WhatsApp`} title="Kirim lewat WhatsApp">{TrIcon.wa}</button>
        <button type="button" className="tr-icon" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(m => !m)} aria-label={`Aksi lain untuk ${g.name}`}>{TrIcon.more}</button>
        {menu && (
          <div className="tr-menu" role="menu">
            <button role="menuitem" onClick={act(onEdit)}>Ubah data tamu</button>
            <button role="menuitem" onClick={act(onCopy)}>Salin link pribadi</button>
            <button role="menuitem" onClick={act(onQr)}>QR check-in</button>
            <button role="menuitem" onClick={act(onCheckIn)}>{g.checked_in ? 'Batalkan check-in' : 'Tandai sudah datang'}</button>
            <button role="menuitem" className="danger" onClick={act(onRemove)}>Hapus tamu</button>
          </div>
        )}
      </div>
    </div>
  )
}

// The events a new guest of this group would see before anything is picked.
const defaultsFor = (events, groupName) => events.filter(e => seesEvent(e, { group: groupName })).map(e => e.id)

function AddGuests({ slug, guests, events, groups, t, onClose, onDone }) {
  const [mode, setMode] = useState('type')
  const [names, setNames] = useState('')
  const [group, setGroup] = useState('')
  const [picked, setPicked] = useState(null)   // null = follow each event's own setting
  const [saving, setSaving] = useState(false)
  const many = events.length > 1
  const shownEvents = picked ?? defaultsFor(events, mode === 'type' ? group : '')
  const list = names.split('\n').map(s => s.trim()).filter(Boolean)

  function toggle(id) {
    const next = shownEvents.includes(id) ? shownEvents.filter(x => x !== id) : [...shownEvents, id]
    if (next.length) setPicked(next)
  }

  async function add() {
    if (!list.length) return
    setSaving(true)
    try {
      await api.post(`/invitations/${slug}/guests/`, { names: list, group, ...(picked ? { event_ids: picked } : {}) })
      await onDone(`${list.length} tamu ditambahkan`)
      onClose()
    } catch (err) {
      setSaving(false)
      onDone(err.response?.data?.event_ids?.[0] || 'Gagal menambah tamu')
    }
  }

  return (
    <Sheet title="Tambah tamu" onClose={onClose} wide
      footer={mode === 'type' && (
        <>
          <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onClose}>Batal</button>
          <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={add} disabled={saving || !list.length}>
            {saving ? 'Menambahkan…' : list.length ? `Tambah ${list.length} tamu` : 'Tambah tamu'}
          </button>
        </>
      )}>
      <div className="tr-seg" role="tablist" aria-label="Cara menambah">
        <button type="button" role="tab" aria-selected={mode === 'type'} onClick={() => setMode('type')}>Ketik nama</button>
        <button type="button" role="tab" aria-selected={mode === 'paste'} onClick={() => setMode('paste')}>Tempel dari Excel / CSV</button>
      </div>
      {many && (
        <div className="tr-field">
          <span className="tr-label">Diundang ke</span>
          <EventChips events={events} t={t} value={shownEvents} onToggle={toggle} />
          <p className="tr-hint">
            {picked ? <>Semua tamu baru diundang ke acara terpilih. <button type="button" className="tr-link" onClick={() => setPicked(null)}>Ikuti grup masing-masing</button></>
              : mode === 'type' ? 'Mengikuti pengaturan tiap acara untuk grup ini. Ketuk acara untuk memilih sendiri.'
                : 'Tiap tamu mengikuti acara grupnya. Ketuk acara untuk mengundang semuanya ke acara yang sama.'}
          </p>
        </div>
      )}
      {mode === 'type' ? (
        <>
          <div className="tr-field">
            <label className="tr-label" htmlFor="tr-add-names">Nama tamu, satu per baris</label>
            <textarea id="tr-add-names" className="dg-input" rows={6} value={names} onChange={e => setNames(e.target.value)}
              placeholder={'Budi Santoso\nSiti Aminah\nKeluarga Pak Joko'} />
          </div>
          <div className="tr-field">
            <label className="tr-label" htmlFor="tr-add-group">Grup (opsional)</label>
            <input id="tr-add-group" className="dg-input" list="tr-groups" value={group} onChange={e => setGroup(e.target.value)} placeholder="mis. Keluarga, Teman kantor" />
            <datalist id="tr-groups">{groups.map(name => <option key={name} value={name} />)}</datalist>
          </div>
        </>
      ) : (
        <GuestImport slug={slug} existing={guests} eventIds={picked} onDone={() => onDone('Impor selesai')} />
      )}
    </Sheet>
  )
}

function EditGuest({ guest, events, groups, t, onClose, onSave }) {
  const [form, setForm] = useState({
    name: guest.name, whatsapp: guest.whatsapp, group: guest.group, table: guest.table, max_pax: guest.max_pax ?? '',
  })
  const [picked, setPicked] = useState(guest.event_ids)   // null = follow the group
  const [saving, setSaving] = useState(false)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const shown = picked ?? defaultsFor(events, form.group)
  function toggle(id) {
    const next = shown.includes(id) ? shown.filter(x => x !== id) : [...shown, id]
    if (next.length) setPicked(next)
  }
  async function save(e) {
    e.preventDefault()
    setSaving(true)
    const body = {}
    for (const k of ['name', 'whatsapp', 'group', 'table']) if (form[k] !== guest[k]) body[k] = form[k]
    const pax = form.max_pax === '' ? null : Number(form.max_pax)
    if (pax !== guest.max_pax) body.max_pax = pax
    if (JSON.stringify(picked) !== JSON.stringify(guest.event_ids)) body.event_ids = picked
    if (Object.keys(body).length === 0) { onClose(); return }
    await onSave(body)
    setSaving(false)
  }
  return (
    <Sheet title="Ubah data tamu" onClose={onClose}
      footer={<>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onClose}>Batal</button>
        <button type="submit" form="tr-edit" className="dg-btn dg-btn-ink dg-btn-sm" disabled={saving || !form.name.trim()}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
      </>}>
      <form id="tr-edit" className="tr-form" onSubmit={save}>
        <div className="tr-field"><label className="tr-label" htmlFor="tr-e-name">Nama</label>
          <input id="tr-e-name" className="dg-input" value={form.name} onChange={set('name')} maxLength={200} required /></div>
        <div className="tr-field"><label className="tr-label" htmlFor="tr-e-wa">Nomor WhatsApp</label>
          <input id="tr-e-wa" className="dg-input" inputMode="tel" value={form.whatsapp} onChange={set('whatsapp')} placeholder="0812…" maxLength={20} /></div>
        <div className="tr-form-row">
          <div className="tr-field"><label className="tr-label" htmlFor="tr-e-group">Grup</label>
            <input id="tr-e-group" className="dg-input" list="tr-e-groups" value={form.group} onChange={set('group')} maxLength={100} />
            <datalist id="tr-e-groups">{groups.map(name => <option key={name} value={name} />)}</datalist></div>
          <div className="tr-field"><label className="tr-label" htmlFor="tr-e-table">Meja</label>
            <input id="tr-e-table" className="dg-input" value={form.table} onChange={set('table')} maxLength={40} placeholder="—" /></div>
          <div className="tr-field"><label className="tr-label" htmlFor="tr-e-pax">Untuk</label>
            <select id="tr-e-pax" className="dg-input" value={form.max_pax} onChange={set('max_pax')}>
              <option value="">bawaan undangan</option>
              {PAX.map(n => <option key={n} value={n}>{n} orang</option>)}
            </select></div>
        </div>
        {events.length > 1 && (
          <div className="tr-field">
            <span className="tr-label">Diundang ke</span>
            <EventChips events={events} t={t} value={shown} onToggle={toggle} />
            <p className="tr-hint">
              {picked ? <>Dipilih untuk tamu ini. <button type="button" className="tr-link" onClick={() => setPicked(null)}>Ikuti pengaturan grup</button></>
                : 'Mengikuti pengaturan tiap acara untuk grupnya. Ketuk acara untuk memilih sendiri.'}
            </p>
          </div>
        )}
      </form>
    </Sheet>
  )
}

function BulkEvents({ count, guests, events, t, onClose, onSave }) {
  const [choice, setChoice] = useState(() => Object.fromEntries(events.map(e => [e.id, 'keep'])))
  const changed = Object.values(choice).some(v => v !== 'keep')
  const OPTIONS = [['add', 'Undang'], ['remove', 'Jangan'], ['keep', 'Biarkan']]
  function save() {
    const pick = v => events.filter(e => choice[e.id] === v).map(e => e.id)
    onSave({ add: pick('add'), remove: pick('remove') })
  }
  return (
    <Sheet title={`Undang ${count} tamu ke…`} onClose={onClose}
      footer={<>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onClose}>Batal</button>
        <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={save} disabled={!changed}>Simpan untuk {count} tamu</button>
      </>}>
      <p className="tr-hint">Pilihan ini berlaku untuk tamu terpilih saja, dan menggantikan pengaturan grup mereka.</p>
      <div className="tr-tri">
        {events.map(e => {
          const already = guests.filter(g => g.seen_event_ids.includes(e.id)).length
          return (
            <div key={e.id} className="tr-tri-row">
              <div><b>{eventName(e, t)}</b><small>{eventWhen(e)} · {already} dari {count} sudah diundang</small></div>
              <div className="tr-seg small" role="radiogroup" aria-label={eventName(e, t)}>
                {OPTIONS.map(([v, label]) => (
                  <button key={v} type="button" role="radio" aria-checked={choice[e.id] === v}
                    onClick={() => setChoice(c => ({ ...c, [e.id]: v }))}>{label}</button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

function BulkGroup({ count, groups, onClose, onSave }) {
  const [name, setName] = useState('')
  return (
    <Sheet title={`Grup untuk ${count} tamu`} onClose={onClose}
      footer={<>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onClose}>Batal</button>
        <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={() => onSave(name)}>{name.trim() ? 'Simpan' : 'Kosongkan grup'}</button>
      </>}>
      <div className="tr-field">
        <label className="tr-label" htmlFor="tr-bulk-group">Nama grup</label>
        <input id="tr-bulk-group" className="dg-input" list="tr-bulk-groups" value={name} onChange={e => setName(e.target.value)} placeholder="mis. Keluarga" />
        <datalist id="tr-bulk-groups">{groups.map(g => <option key={g} value={g} />)}</datalist>
        <p className="tr-hint">Acara yang dilihat tamu ikut berubah bila acara itu diundang per grup.</p>
      </div>
    </Sheet>
  )
}

function QrSheet({ slug, guest, onClose }) {
  const ref = useRef(null)
  const link = guestUrl(slug, guest.code)
  function download() {
    const canvas = ref.current?.querySelector('canvas')
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `qr-${guest.name.replace(/\s+/g, '-').toLowerCase()}.png`
    a.click()
  }
  return (
    <Sheet title={guest.name} onClose={onClose}
      footer={<>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onClose}>Tutup</button>
        <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={download}>Unduh QR</button>
      </>}>
      <div className="tr-qr" ref={ref}>
        <QRCodeCanvas value={link} size={200} level="M" includeMargin />
        <code>{link}</code>
      </div>
    </Sheet>
  )
}
