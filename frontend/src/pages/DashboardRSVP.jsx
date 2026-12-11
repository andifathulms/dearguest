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
import { Icon } from '../brand/icons.jsx'
import { summaryText, label as eventLine } from '../components/Headcount.jsx'
import { copyText } from '../utils/clipboard.js'
import '../brand/brand.css'
import './Dashboard.css'
import './DashboardRSVP.css'
import './TamuRsvp.css'

// Tamu & RSVP: four destinations (Ringkasan · Tamu · Kirim · Hari-H). Ringkasan
// holds the answers, wishes and gifts as views of its own; Hari-H the venue setup
// and the Kamera Tamu album. The view is in the address (?tab=), so the older
// links (?tab=konfirmasi, ucapan, kado, kamera) still land. Guests and answers
// load here and are shared by every view.
const TABS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: TrIcon.check },
  { id: 'tamu', label: 'Tamu', icon: TrIcon.guests },
  { id: 'kirim', label: 'Kirim', icon: TrIcon.wa },
  { id: 'hari-h', label: 'Hari-H', icon: TrIcon.day },
]
const VIEWS = {
  ringkasan: [['ringkasan', 'Ikhtisar'], ['konfirmasi', 'Jawaban'], ['ucapan', 'Ucapan'], ['kado', 'Kado']],
  'hari-h': [['hari-h', 'Persiapan'], ['kamera', 'Album Kamera Tamu']],
}
const HOME = Object.fromEntries(Object.entries(VIEWS).flatMap(([home, views]) => views.map(([id]) => [id, home])))
const ALL_VIEWS = new Set(['tamu', 'kirim', ...Object.keys(HOME)])
const STAGE = inv => (inv.is_active ? ['aktif', 'Aktif'] : inv.has_activation_code ? ['kode', 'Lunas · masukkan kode'] : inv.activation_requested ? ['menunggu', 'Menunggu konfirmasi'] : ['coba', 'Coba gratis'])
const daysTo = iso => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}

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
  const view = ALL_VIEWS.has(params.get('tab')) ? params.get('tab') : 'ringkasan'
  const tab = HOME[view] || view
  const [menu, setMenu] = useState(false)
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
  const counts = { tamu: guestData.guests.length }

  const inv = wa.invitation
  const c = inv?.couple || {}
  const names = inv ? (c.groom_first ? [c.groom_name, c.bride_name] : [c.bride_name, c.groom_name]).filter(Boolean).join(' & ') : ''
  const [stageId, stageLabel] = inv ? STAGE(inv) : ['', '']
  const days = inv ? daysTo(inv.wedding_date) : null
  const csv = () => downloadCSV(slug).catch(() => window.alert('Gagal mengunduh CSV.'))

  return (
    <div className="dr tr">
      <header className="dr-bar tr-bar dg dg-inline dg-dark">
        <div className="dr-bar-left">
          <Link to="/my" className="tr-back" aria-label="Kembali ke Beranda">{Icon.back}</Link>
          <h1>{names || 'Tamu & RSVP'}<small>{names ? `Tamu & RSVP · ${slug}` : slug}</small></h1>
          {stageId && <span className={`tr-pill ${stageId}`}>{stageLabel}</span>}
          {days !== null && days >= 0 && <span className="tr-days">{days === 0 ? 'Hari ini' : `${days} hari lagi`}</span>}
        </div>
        <div className="dr-bar-actions">
          <Link className="dg-btn dg-btn-gold dg-btn-sm" to={`/dashboard/${slug}/kirim`}>Kirim undangan</Link>
          <div className="tr-more">
            <button type="button" className="tr-more-btn" aria-haspopup="menu" aria-expanded={menu} aria-label="Menu lainnya" onClick={() => setMenu(m => !m)}>{TrIcon.more}</button>
            {menu && (
              <>
                <div className="tr-more-back" onClick={() => setMenu(false)} aria-hidden="true" />
                <div className="tr-more-list" role="menu" onClick={() => setMenu(false)}>
                  <Link role="menuitem" to={`/dashboard/${slug}/edit`}>Edit undangan</Link>
                  <a role="menuitem" href={`/${slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan</a>
                  {/* The couple may try both any time (their shots are tests: not counted, never shown to guests). */}
                  <a role="menuitem" href={`/${slug}/photobooth`} target="_blank" rel="noopener noreferrer">Uji coba Photobooth &amp; Kamera</a>
                  <button type="button" role="menuitem" onClick={csv}>Unduh CSV jawaban</button>
                  <Link role="menuitem" to="/my">Beranda</Link>
                  <button type="button" role="menuitem" onClick={() => logout(navigate)}>Keluar</button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="dr-body dg dg-inline">
        {gstats.total > 0 && tab === 'tamu' && (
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
              {x.id === 'ringkasan' && stats.wishes_pending > 0
                ? <span className="tr-badge alert">{stats.wishes_pending} ucapan</span>
                : counts[x.id] > 0 && <span className="tr-badge">{counts[x.id]}</span>}
            </button>
          ))}
        </div>

        {VIEWS[tab] && (
          <div className="tr-views" role="group" aria-label="Tampilan">
            {VIEWS[tab].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => setParam({ tab: id })}>
                {label}
                {id === 'konfirmasi' && rsvps.length > 0 && <span className="tr-badge">{rsvps.length}</span>}
                {id === 'ucapan' && stats.wishes_pending > 0 && <span className="tr-badge alert">{stats.wishes_pending} menunggu</span>}
              </button>
            ))}
          </div>
        )}

        <div id="tr-panel" role="tabpanel" aria-labelledby={`tr-tab-${tab}`} key={view}>
          {view === 'ringkasan' ? (
            <Summary slug={slug} g={gstats} answers={answers} setParam={setParam} />
          ) : view === 'kirim' ? (
            <SendSummary slug={slug} guests={guestData.guests} g={gstats} wa={wa} />
          ) : view === 'tamu' ? (
            <GuestManager slug={slug} data={guestData} reload={reloadAll} wa={wa}
              filter={filter} setFilter={f => setParam({ filter: f })}
              eventFilter={eventFilter} setEventFilter={e => setParam({ acara: e })} />
          ) : view === 'hari-h' ? (
            <VenueSetup slug={slug} />
          ) : view === 'kamera' ? (
            <KameraAlbum slug={slug} />
          ) : view === 'kado' ? (
            <GiftLog slug={slug} />
          ) : view === 'ucapan' ? (
            <WishModeration slug={slug} onChange={loadAnswers} />
          ) : (
            <RsvpTab slug={slug} t={wa.t} answers={answers} awaiting={gstats.total - gstats.responded}
              onAwaiting={() => setParam({ tab: 'tamu', filter: 'no_rsvp' })}
              onCsv={csv} />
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
  const [hc, setHc] = useState(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { api.get(`/invitations/${slug}/headcount/`).then(res => setHc(res.data)).catch(() => {}) }, [slug, rsvps.length])
  const recap = () => copyText(summaryText(hc)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }, () => {})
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
      {hc && hc.events.length > 0 && (
        <section className="tr-sum-card tr-sum-wide" aria-labelledby="tr-hc">
          <div className="tr-sum-head">
            <h3 id="tr-hc">Yang hadir per acara</h3>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={recap}>{copied ? 'Rekap tersalin' : 'Salin rekap'}</button>
          </div>
          <div className="tr-hc">
            {hc.events.map(e => (
              <div key={e.id}>
                <small>{eventLine(e)}</small>
                <strong className="dg-num">{e.attending_pax}</strong>
                <span>orang hadir{e.general_pax > 0 && <> · termasuk +{e.general_pax} dari link umum</>}</span>
                <span className="tr-hc-est">Perkiraan maksimal untuk katering: <b>{e.estimate_max}</b> orang</span>
              </div>
            ))}
          </div>
        </section>
      )}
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
      <section className="tr-sum-card tr-sum-wide tr-inbox" aria-labelledby="tr-inbox">
        <h3 id="tr-inbox">Kotak masuk</h3>
        <ul>
          <li><span>{stats.wishes_pending > 0 ? <><b>{stats.wishes_pending} ucapan</b> menunggu kalian tampilkan atau sembunyikan</> : 'Semua ucapan sudah ditinjau'}</span>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setParam({ tab: 'ucapan' })}>Ucapan</button></li>
          <li><span>Konfirmasi kado dari tamu</span>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setParam({ tab: 'kado' })}>Kado</button></li>
        </ul>
      </section>
      <a className="tr-sum-try" href={`/${slug}/photobooth`} target="_blank" rel="noopener noreferrer">
        {TrIcon.camera}<span><b>Uji coba Photobooth &amp; Kamera Tamu</b><small>Hanya kalian yang bisa mencoba sebelum hari-H. Foto uji coba tidak dihitung dan tidak terlihat tamu.</small></span>
      </a>
    </div>
  )
}

// Kirim: how far sending has come, per group, and the ways to send.
function Ring({ done, total, size = 64 }) {
  const r = size / 2 - 5, len = 2 * Math.PI * r, pct = total ? done / total : 0
  return (
    <svg className="tr-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="5" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--dg-prada, #c9a84c)" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={len} strokeDashoffset={len * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="tr-ring-arc" />
    </svg>
  )
}

function SendSummary({ slug, guests, g, wa }) {
  const groups = Object.entries(guests.reduce((acc, x) => {
    const k = (x.group || '').trim() || 'Tanpa grup'
    acc[k] = acc[k] || { total: 0, sent: 0 }
    acc[k].total += 1
    if (x.sent_at) acc[k].sent += 1
    return acc
  }, {})).sort((a, b) => (b[1].total - b[1].sent) - (a[1].total - a[1].sent))
  const share = wa.ready ? `https://wa.me/?text=${encodeURIComponent(wa.groupMessage())}` : null
  return (
    <div className="tr-sum tr-send">
      <div className="tr-sum-lead dg-dark tr-send-lead">
        <Ring done={g.sent || 0} total={g.total || 0} size={76} />
        <div>
          <p className="dg-eyebrow">Terkirim</p>
          <strong className="dg-num">{g.sent || 0}<small> dari {g.total || 0} tamu</small></strong>
          <div className="tr-send-actions">
            <Link className="dg-btn dg-btn-gold dg-btn-sm" to={`/dashboard/${slug}/kirim`}>{g.sent < g.total ? `Kirim ke ${g.total - g.sent} tamu` : 'Buka antrean kirim'}</Link>
            {g.awaiting_reply > 0 && <Link className="dg-btn dg-btn-line on-dark dg-btn-sm" to={`/dashboard/${slug}/kirim?mode=pengingat`}>Ingatkan {g.awaiting_reply} tamu</Link>}
          </div>
        </div>
      </div>
      {groups.length > 0 && (
        <section className="tr-sum-card tr-sum-wide" aria-labelledby="tr-groups">
          <h3 id="tr-groups">Per grup</h3>
          <ul className="tr-groups">
            {groups.map(([name, r]) => (
              <li key={name}>
                <Ring done={r.sent} total={r.total} size={36} />
                <span><b>{name}</b><small>{r.sent} dari {r.total} terkirim</small></span>
                {r.sent < r.total ? <Link className="dg-btn dg-btn-line dg-btn-sm" to={`/dashboard/${slug}/kirim`}>Kirim</Link> : <span className="tr-groups-done">{TrIcon.check}Selesai</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="tr-sum-card tr-sum-wide" aria-labelledby="tr-general">
        <h3 id="tr-general">Bagikan ke grup WhatsApp</h3>
        <p className="tr-sum-none">Satu tautan umum untuk grup keluarga atau kantor. Tamu dari tautan ini tidak dilacak satu per satu, tetapi jawaban RSVP mereka tetap masuk.</p>
        {share && <a className="dg-btn dg-btn-sm tr-wa" href={share} target="_blank" rel="noopener noreferrer">{TrIcon.wa}Bagikan tautan umum</a>}
      </section>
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
