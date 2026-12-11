import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'
import api from '../api/client.js'
import { logout } from '../api/session.js'
import GuestManager, { STATUS_FILTERS } from '../components/GuestManager.jsx'
import WishModeration from '../components/WishModeration.jsx'
import GiftLog from '../components/GiftLog.jsx'
import KameraAlbum from '../components/KameraAlbum.jsx'
import Headcount from '../components/Headcount.jsx'
import VenueSetup from '../components/VenueSetup.jsx'
import useWaMessages from '../components/useWaMessages.js'
import { TrIcon, eventName, eventWhen } from '../components/guests/shared.jsx'
import Logo from '../brand/Logo.jsx'
import '../brand/brand.css'
import './Dashboard.css'
import './DashboardRSVP.css'
import './TamuRsvp.css'

// Tamu & RSVP: Ringkasan first (what matters now and what to do next), then the
// tabs in the order a couple works through them, the current one in the address
// (?tab=), and the guests' path from "sent" to "arrived" above the lists.
// Guests and answers load here and are shared by the tabs.
const TABS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: TrIcon.check },
  { id: 'tamu', label: 'Daftar tamu', icon: TrIcon.guests },
  { id: 'konfirmasi', label: 'Konfirmasi', icon: TrIcon.check },
  { id: 'ucapan', label: 'Ucapan', icon: TrIcon.wish },
  { id: 'kado', label: 'Kado', icon: TrIcon.gift },
  { id: 'hari-h', label: 'Hari-H', icon: TrIcon.day },
  { id: 'kamera', label: 'Kamera Tamu', icon: TrIcon.camera },
]

// The server builds the CSV (quoting, BOM, formula guard, event timezone);
// fetched with the JWT header, then saved as a file.
async function downloadCSV(slug) {
  const res = await api.get(`/invitations/${slug}/rsvps.csv`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `rsvp-${slug}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function DashboardRSVP() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(x => x.id === params.get('tab')) ? params.get('tab') : 'ringkasan'
  const filter = STATUS_FILTERS.some(f => f.id === params.get('filter')) ? params.get('filter') : 'all'
  const eventFilter = Number(params.get('acara')) || null
  const wa = useWaMessages(slug)
  const [answers, setAnswers] = useState(null)
  const [guestData, setGuestData] = useState(null)
  const [error, setError] = useState('')

  const setParam = useCallback(patch => setParams(prev => {
    const next = new URLSearchParams(prev)
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '' || (k === 'filter' && v === 'all') || (k === 'tab' && v === 'ringkasan')) next.delete(k)
      else next.set(k, String(v))
    }
    return next
  }, { replace: true }), [setParams])

  const fail = useCallback(err => {
    if (err.response?.status === 401 || err.response?.status === 403) navigate('/dashboard')
    else setError('Gagal memuat data. Muat ulang halaman ini.')
  }, [navigate])
  const loadAnswers = useCallback(() => api.get(`/invitations/${slug}/rsvps/`).then(res => setAnswers(res.data)).catch(fail), [slug, fail])
  const loadGuests = useCallback(() => api.get(`/invitations/${slug}/guests/`)
    .then(res => setGuestData({
      events: [], stats: {}, ...res.data,
      guests: (res.data.guests || []).map(g => ({ group: '', table: '', whatsapp: '', event_ids: null, seen_event_ids: [], ...g })),
    })).catch(fail), [slug, fail])
  const reloadAll = useCallback(() => Promise.all([loadGuests(), loadAnswers()]), [loadGuests, loadAnswers])
  useEffect(() => { reloadAll() }, [reloadAll])

  if (error) return <div className="dr"><div className="dr-center">{error}</div></div>
  if (!answers || !guestData) return <div className="dr"><div className="dr-center">Memuat data…</div></div>

  const { rsvps = [], stats = {} } = answers
  const gstats = guestData.stats
  const counts = { tamu: guestData.guests.length, konfirmasi: rsvps.length }

  return (
    <div className="dr tr">
      <header className="dr-bar dg dg-inline dg-dark">
        <div className="dr-bar-left">
          <Link to="/my" className="dg-brand"><Logo /></Link>
          <h1>Tamu &amp; RSVP<small>{slug}</small></h1>
        </div>
        <div className="dr-bar-actions">
          <Link className="dr-bar-link" to={`/dashboard/${slug}/edit`}>Edit undangan</Link>
          {/* The couple may try both any time (their shots are tests: not counted, never shown to guests). */}
          <a className="dr-bar-link dr-try" href={`/${slug}/photobooth`} target="_blank" rel="noopener noreferrer"
            title="Hanya kalian yang bisa mencoba sebelum hari-H. Foto uji coba tidak dihitung dan tidak terlihat tamu.">
            {TrIcon.camera}Uji coba Photobooth &amp; Kamera
          </a>
          <Link className="dg-btn dg-btn-gold dg-btn-sm" to={`/dashboard/${slug}/kirim`}>Kirim undangan</Link>
          <button className="dg-btn dg-btn-line dg-btn-sm" onClick={() => logout(navigate)}>Keluar</button>
        </div>
      </header>

      <div className="dr-body dg dg-inline">
        {gstats.total > 0 && tab !== 'ringkasan' && (
          <div className="tr-funnel" aria-label="Perjalanan tamu">
            <Step n={gstats.sent} of={gstats.total} label={`dari ${gstats.total} sudah dikirim`} action="Lihat yang belum dikirim"
              onClick={() => setParam({ tab: 'tamu', filter: 'unsent' })} />
            <Step n={gstats.opened} of={gstats.total} label="sudah dibuka" action="Lihat yang belum dibuka"
              onClick={() => setParam({ tab: 'tamu', filter: 'unopened' })} />
            <Step n={gstats.responded} of={gstats.total} label="sudah RSVP" action="Lihat yang belum RSVP"
              onClick={() => setParam({ tab: 'tamu', filter: 'no_rsvp' })} />
            <Step n={gstats.checked_in} of={gstats.total} label="check-in di hari-H" action="Lihat yang sudah datang"
              onClick={() => setParam({ tab: 'tamu', filter: 'arrived' })} />
          </div>
        )}

        <div className="tr-tabs" role="tablist" aria-label="Bagian">
          {TABS.map(x => (
            <button key={x.id} type="button" role="tab" id={`tr-tab-${x.id}`} aria-selected={tab === x.id} aria-controls="tr-panel"
              className="tr-tab" onClick={() => setParam({ tab: x.id })}>
              {x.icon}{x.label}
              {x.id === 'ucapan' && stats.wishes_pending > 0
                ? <span className="tr-badge alert">{stats.wishes_pending} menunggu</span>
                : counts[x.id] > 0 && <span className="tr-badge">{counts[x.id]}</span>}
            </button>
          ))}
        </div>

        <div id="tr-panel" role="tabpanel" aria-labelledby={`tr-tab-${tab}`}>
          {tab === 'ringkasan' ? (
            <Summary slug={slug} g={gstats} answers={answers} setParam={setParam} />
          ) : tab === 'tamu' ? (
            <GuestManager slug={slug} data={guestData} reload={reloadAll} wa={wa}
              filter={filter} setFilter={f => setParam({ filter: f })}
              eventFilter={eventFilter} setEventFilter={e => setParam({ acara: e })} />
          ) : tab === 'hari-h' ? (
            <VenueSetup slug={slug} />
          ) : tab === 'kamera' ? (
            <KameraAlbum slug={slug} />
          ) : tab === 'kado' ? (
            <GiftLog slug={slug} />
          ) : tab === 'ucapan' ? (
            <WishModeration slug={slug} onChange={loadAnswers} />
          ) : (
            <RsvpTab slug={slug} t={wa.t} answers={answers} awaiting={gstats.total - gstats.responded}
              onAwaiting={() => setParam({ tab: 'tamu', filter: 'no_rsvp' })}
              onCsv={() => downloadCSV(slug).catch(() => window.alert('Gagal mengunduh CSV.'))} />
          )}
        </div>
      </div>
    </div>
  )
}

// Ringkasan: one lead number for the current phase, the five standard counts,
// what to do next, and the latest answers.
function Summary({ slug, g, answers, setParam }) {
  const { rsvps = [], stats = {} } = answers
  const pax = stats.total_pax || 0
  const lead = !g.total
    ? { label: 'Tamu di daftar', value: '0', sub: 'Mulai dengan menambahkan tamu.', action: <button type="button" className="dg-btn dg-btn-gold dg-btn-sm" onClick={() => setParam({ tab: 'tamu' })}>Tambah tamu</button> }
    : g.sent < g.total
      ? { label: 'Terkirim', value: `${g.sent}/${g.total}`, sub: `${g.total - g.sent} tamu belum dikirimi undangan.`, action: <Link className="dg-btn dg-btn-gold dg-btn-sm" to={`/dashboard/${slug}/kirim`}>Lanjut kirim</Link> }
      : g.responded < g.sent
        ? { label: 'Menjawab', value: `${g.responded} dari ${g.sent}`, sub: 'Semua tamu sudah dikirimi. Ingatkan yang belum menjawab.', action: <Link className="dg-btn dg-btn-gold dg-btn-sm" to={`/dashboard/${slug}/kirim?mode=pengingat`}>Ingatkan</Link> }
        : { label: 'Orang hadir', value: String(pax), sub: 'Semua tamu yang dikirimi sudah menjawab.', action: null }
  const todo = [
    g.total - g.sent > 0 && { text: `${g.total - g.sent} tamu belum dikirimi`, act: 'Kirim', to: `/dashboard/${slug}/kirim` },
    g.awaiting_reply > 0 && { text: `${g.awaiting_reply} tamu belum menjawab`, act: 'Ingatkan', to: `/dashboard/${slug}/kirim?mode=pengingat` },
    stats.wishes_pending > 0 && { text: `${stats.wishes_pending} ucapan menunggu`, act: 'Tinjau', tab: 'ucapan' },
  ].filter(Boolean)
  return (
    <div className="tr-sum">
      <div className="tr-sum-lead dg-dark">
        <p className="dg-eyebrow">{lead.label}</p>
        <strong className="dg-num">{lead.value}</strong>
        <p>{lead.sub}</p>
        {lead.action}
      </div>
      <dl className="tr-sum-counts">
        {[['Diundang', g.total, 'tamu di daftar'], ['Terkirim', g.sent, 'tautan dikirim'], ['Dibuka', g.opened, 'membuka undangan'],
          ['Menjawab', g.responded, 'mengisi RSVP'], ['Orang hadir', pax, 'dari jawaban hadir']].map(([k, v, hint]) => (
          <div key={k}><dt>{k}</dt><dd className="dg-num">{v}</dd><small>{hint}</small></div>
        ))}
      </dl>
      <section className="tr-sum-card" aria-labelledby="tr-todo">
        <h3 id="tr-todo">Perlu kalian lakukan</h3>
        {todo.length === 0 ? <p className="tr-sum-none">Tidak ada yang perlu dikerjakan sekarang.</p> : (
          <ul>{todo.map(t => (
            <li key={t.text}><span>{t.text}</span>
              {t.to ? <Link className="dg-btn dg-btn-line dg-btn-sm" to={t.to}>{t.act}</Link>
                : <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setParam({ tab: t.tab })}>{t.act}</button>}
            </li>
          ))}</ul>
        )}
      </section>
      <section className="tr-sum-card" aria-labelledby="tr-latest">
        <h3 id="tr-latest">Jawaban terbaru</h3>
        {rsvps.length === 0 ? <p className="tr-sum-none">Jawaban tamu muncul di sini begitu mereka mengisi RSVP.</p> : (
          <ul>{rsvps.slice(0, 5).map(r => (
            <li key={r.id}><span><b>{r.guest_name}</b> · {r.attending ? `Hadir · ${r.pax} orang` : 'Tidak hadir'}</span>
              <small>{format(new Date(r.submitted_at), 'dd MMM, HH:mm', { locale: id })}</small></li>
          ))}</ul>
        )}
        {rsvps.length > 5 && <button type="button" className="dg-link tr-sum-more" onClick={() => setParam({ tab: 'konfirmasi' })}>Lihat semua jawaban</button>}
      </section>
      <a className="tr-sum-try" href={`/${slug}/photobooth`} target="_blank" rel="noopener noreferrer">
        {TrIcon.camera}<span><b>Uji coba Photobooth &amp; Kamera Tamu</b><small>Hanya kalian yang bisa mencoba sebelum hari-H. Foto uji coba tidak dihitung dan tidak terlihat tamu.</small></span>
      </a>
    </div>
  )
}

function Step({ n = 0, of, label, action, onClick }) {
  const pct = of ? Math.round((n / of) * 100) : 0
  return (
    <button type="button" className="tr-step" onClick={onClick} title={action} aria-label={`${n} ${label}. ${action}`}>
      <strong className="dg-num">{n}</strong>
      <span>{label}</span>
      <i style={{ '--w': `${pct}%` }} aria-hidden="true" />
    </button>
  )
}

// Konfirmasi: the numbers per event, the caterer summary, then the answers,
// searchable and filterable. On a phone the table turns into cards.
function RsvpTab({ slug, t, answers, awaiting, onAwaiting, onCsv }) {
  const { rsvps = [], stats = {}, events = [] } = answers
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [eventId, setEventId] = useState(null)
  const [headcount, setHeadcount] = useState(null)
  useEffect(() => {
    api.get(`/invitations/${slug}/headcount/`).then(res => setHeadcount(res.data)).catch(() => {})
  }, [slug, rsvps.length])

  const many = events.length > 1
  const needle = q.trim().toLowerCase()
  const rows = rsvps.filter(r =>
    (filter === 'all' || (filter === 'yes') === r.attending) &&
    (!eventId || (r.coming_event_ids || []).includes(eventId)) &&
    (!needle || `${r.guest_name} ${r.whatsapp || ''} ${r.wishes || ''} ${r.guest_group || ''}`.toLowerCase().includes(needle)))
  const FILTERS = [['all', 'Semua', rsvps.length], ['yes', 'Hadir', stats.total_hadir || 0], ['no', 'Tidak hadir', stats.total_tidak_hadir || 0]]
  const byId = Object.fromEntries(events.map(e => [e.id, e]))
  const perEvent = headcount ? Object.fromEntries(headcount.events.map(e => [e.id, e])) : {}

  return (
    <div className="dr-rsvp">
      <div className="dr-stats">
        <div className="dr-stat lead"><strong className="dg-num">{stats.total_pax || 0}</strong><span>orang akan hadir</span></div>
        <div className="dr-stat yes"><strong className="dg-num">{stats.total_hadir || 0}</strong><span>konfirmasi hadir</span></div>
        <div className="dr-stat no"><strong className="dg-num">{stats.total_tidak_hadir || 0}</strong><span>tidak hadir</span></div>
        <button type="button" className="dr-stat dr-stat-link" onClick={onAwaiting} disabled={awaiting <= 0}>
          <strong className="dg-num">{Math.max(awaiting, 0)}</strong><span>tamu belum menjawab{awaiting > 0 && ' →'}</span>
        </button>
      </div>

      {many && headcount && (
        <div className="tr-events" aria-label="Hadir per acara">
          {events.map(e => (
            <div key={e.id} className="tr-event">
              <b>{eventName(e, t)}</b>
              <small>{eventWhen(e)}</small>
              <span><strong className="dg-num">{perEvent[e.id]?.attending_pax ?? 0}</strong> orang hadir · {perEvent[e.id]?.invited ?? 0} undangan</span>
            </div>
          ))}
        </div>
      )}

      <Headcount slug={slug} data={headcount} />

      {rsvps.length === 0 ? (
        <div className="tr-empty">
          <h3>Belum ada konfirmasi</h3>
          <p>Jawaban tamu muncul di sini begitu mereka mengisi RSVP di undangan.</p>
        </div>
      ) : (
        <>
          <div className="tr-toolbar">
            <label className="tr-search">
              {TrIcon.search}
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, nomor, atau ucapan" aria-label="Cari jawaban RSVP" />
            </label>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={onCsv}>Unduh CSV</button>
          </div>
          <div className="tr-filters">
            <div className="tr-chips" role="group" aria-label="Saring kehadiran">
              {FILTERS.map(([key, label, n]) => (
                <button key={key} type="button" className="dg-chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                  {label} <span className="count">{n}</span>
                </button>
              ))}
            </div>
            {many && (
              <div className="tr-chips" role="group" aria-label="Saring acara">
                <span className="tr-chips-label">Hadir di</span>
                {events.map(e => (
                  <button key={e.id} type="button" className="dg-chip" aria-pressed={eventId === e.id} onClick={() => setEventId(eventId === e.id ? null : e.id)}>
                    {eventName(e, t)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {rows.length === 0 ? (
            <div className="tr-none boxed">Tidak ada jawaban yang cocok.</div>
          ) : (
            <div className="dr-table-wrap">
              <table className="dr-table tr-cards">
                <thead>
                  <tr>
                    <th>Nama</th><th>Kehadiran</th><th>Orang</th>{many && <th>Acara</th>}<th>Ucapan</th><th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.id}>
                      <td className="dr-name">{r.guest_name}
                        <small className="tr-sub">{[r.guest_group, r.whatsapp].filter(Boolean).join(' · ') || (r.guest_code ? '' : 'link umum')}</small>
                      </td>
                      <td data-label="Kehadiran"><span className={`tr-pill ${r.attending ? 'ok' : 'no'}`}>{r.attending ? 'Hadir' : 'Tidak hadir'}</span></td>
                      <td data-label="Orang" className="dg-num">{r.attending ? r.pax : '—'}</td>
                      {many && <td data-label="Acara">{r.attending ? (r.coming_event_ids || []).map(i => byId[i] && eventName(byId[i], t)).filter(Boolean).join(', ') || '—' : '—'}</td>}
                      <td data-label="Ucapan" className="dr-wishes">{r.wishes || <span className="dr-muted">—</span>}</td>
                      <td data-label="Waktu" className="dr-time">
                        {format(new Date(r.submitted_at), 'dd MMM yyyy HH:mm', { locale: id })}
                        {r.updated_at && new Date(r.updated_at) - new Date(r.submitted_at) > 60000 && (
                          <small className="dr-updated">diperbarui {format(new Date(r.updated_at), 'dd MMM HH:mm', { locale: id })}</small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
