import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { formatDateOnly } from '../utils/dates.js'
import api from '../api/client.js'
import { logout as logoutSession } from '../api/session.js'
import { getTheme, themeName } from '../themes/registry.js'
import { Icon } from '../brand/icons.jsx'
import { waLink } from '../brand/site.js'
import AccountData from '../components/AccountData.jsx'
import CodeBoxes, { CODE_LEN } from '../brand/CodeBoxes.jsx'
import LiveCover, { LIVE } from '../brand/LiveCover.jsx'
import SealMoment, { alreadySealed } from '../brand/SealMoment.jsx'
import Logo from '../brand/Logo.jsx'
import '../brand/brand.css'
import './MyInvitations.css'

// One status vocabulary everywhere (the editor, the dashboard): where the
// invitation stands, from the list summary.
function stageOf(it) {
  if (it.is_active) return 'aktif'
  if (it.has_activation_code) return 'kode'
  if (it.activation_requested) return 'menunggu'
  return 'coba'
}
const STAGE_LABEL = { coba: 'Coba gratis', menunggu: 'Menunggu konfirmasi', kode: 'Lunas · masukkan kode', aktif: 'Aktif' }
const NODES = ['Coba gratis', 'Lunas', 'Aktif', 'Hari-H']

const daysTo = iso => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}

// The one next step, matching the stage: fill in, pay, wait, enter the code, send.
function nextStep(it, stage) {
  const steps = it.progress || []
  const todo = steps.find(s => !s.done && s.key !== 'active' && s.key !== 'guests')
  if (stage === 'coba' && todo) return { text: `Lanjutkan mengisi: ${todo.label.toLowerCase()}`, to: `/dashboard/${it.slug}/edit` }
  if (stage === 'coba') return { text: 'Publikasikan undangan', to: `/dashboard/${it.slug}/edit#sec-publikasi`, note: 'Semua bagian utama sudah terisi. Bayar sekali, lalu bagikan ke tamu.' }
  if (stage === 'menunggu') return { code: true, note: 'Menunggu konfirmasi admin. Kode aktivasi dikirim lewat WhatsApp setelah pembayaran dicek; masukkan di sini begitu datang.' }
  if (stage === 'kode') return { code: true, note: 'Admin sudah menerbitkan kode. Cek WhatsApp, lalu masukkan di sini.' }
  const g = it.guest_stats || {}
  if (!g.total) return { text: 'Tambah tamu & kirim undangan', to: `/dashboard/${it.slug}`, note: 'Undangan aktif. Masukkan daftar tamu, lalu kirim tautan pribadi lewat WhatsApp.' }
  if (g.sent < g.total) return { text: `Kirim undangan ke ${g.total - g.sent} tamu`, to: `/dashboard/${it.slug}/kirim`, note: 'Undangan aktif. Tamu sudah bisa membukanya.' }
  return { text: 'Lihat Tamu & RSVP', to: `/dashboard/${it.slug}`, note: 'Semua tamu sudah dikirimi undangan.' }
}

// The code, right here: six boxes, then the seal moment.
function CodeEntry({ it, onActivated }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function activate() {
    if (code.length < CODE_LEN) { setErr('Kode aktivasi 6 karakter. Cek pesan dari admin.'); return }
    setBusy(true); setErr('')
    try { await api.post(`/my/invitations/${it.slug}/activate/`, { code }); onActivated() }
    catch (e) { setErr(e.response?.status === 429 ? 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' : e.response?.data?.detail || 'Kode tidak cocok. Periksa lagi pesan dari admin.') }
    finally { setBusy(false) }
  }
  return (
    <div className="mi-code">
      <label className="mi-next-label" htmlFor={`mi-code-${it.slug}-0`}>Kode aktivasi</label>
      <CodeBoxes value={code} onChange={v => { setCode(v); setErr('') }} onEnter={activate} invalid={Boolean(err)} idPrefix={`mi-code-${it.slug}`} />
      <button type="button" className="dg-btn dg-btn-ink" onClick={activate} disabled={busy}>{busy ? 'Memeriksa…' : 'Aktifkan'}</button>
      {err ? <p className="mi-code-err" role="alert">{err}</p> : <p className="mi-code-hint">Tempel seluruh pesan admin: kodenya terisi sendiri.</p>}
    </div>
  )
}

// The couple's own names on their cover when the theme has a text-free painting.
function CoverOf({ it }) {
  const i = LIVE.findIndex(c => c.id === it.theme)
  const [first, second] = it.groom_first ? [it.groom_name, it.bride_name] : [it.bride_name, it.groom_name]
  if (i >= 0) return <LiveCover index={i} bride={first} groom={second} scale={3.1} className="mi-cover mi-cover-live" />
  const cover = getTheme(it.theme)?.previewImage
  return cover ? <img className="mi-cover" src={cover} alt="" /> : <div className="mi-cover" />
}

// The couple's hub: their cover, a status timeline, and ONE next step.
function InvitationCard({ it, reload }) {
  const [seal, setSeal] = useState(false)
  const [first, second] = it.groom_first ? [it.groom_name, it.bride_name] : [it.bride_name, it.groom_name]
  const names = (first || second) ? `${first || '…'} & ${second || '…'}` : it.slug
  const stage = stageOf(it)
  const days = daysTo(it.wedding_date)
  const reached = { coba: 0, menunggu: 0, kode: 1, aktif: days !== null && days <= 0 ? 3 : 2 }[stage]
  const next = nextStep(it, stage)
  const g = it.guest_stats || {}

  return (
    <article className="mi-card">
      <div className="mi-card-main">
        <CoverOf it={it} />
        <div className="mi-card-text">
          <h2>{names}</h2>
          <p className="mi-card-meta">
            {themeName(it.theme)}
            {it.wedding_date ? ` · ${formatDateOnly(it.wedding_date, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
          </p>
          <span className={`mi-badge ${stage}`}>{STAGE_LABEL[stage]}</span>
        </div>
      </div>

      <ol className={`mi-timeline${stage === 'menunggu' ? ' waiting' : ''}`} aria-label="Status undangan" style={{ '--mi-reached': reached }}>
        {NODES.map((n, i) => (
          <li key={n} className={i < reached ? 'done' : i === reached ? 'now' : ''} aria-current={i === reached ? 'step' : undefined}>
            <span aria-hidden="true">{i < reached ? Icon.check : null}</span>{n}
          </li>
        ))}
      </ol>

      <div className="mi-next">
        <p className="mi-next-label">Langkah berikutnya</p>
        {next.note && <p className="mi-next-note">{next.note}</p>}
        {next.code
          ? <CodeEntry it={it} onActivated={() => (alreadySealed(it.slug) ? reload() : setSeal(true))} />
          : <Link className="dg-btn dg-btn-ink" to={next.to}>{next.text} {Icon.arrow}</Link>}
      </div>
      {seal && <SealMoment inv={{ slug: it.slug, theme: it.theme, couple: { bride_name: it.bride_name, groom_name: it.groom_name, groom_first: it.groom_first } }}
        onClose={() => { setSeal(false); reload() }} />}

      {stage === 'aktif' && g.total > 0 && (
        <dl className="mi-counts">
          <div><dt>Diundang</dt><dd className="dg-num">{g.total}</dd></div>
          <div><dt>Terkirim</dt><dd className="dg-num">{g.sent}</dd></div>
          <div><dt>Dibuka</dt><dd className="dg-num">{g.opened}</dd></div>
          <div><dt>Menjawab</dt><dd className="dg-num">{g.responded}</dd></div>
          <div><dt>Orang hadir</dt><dd className="dg-num">{g.attending_pax}</dd></div>
        </dl>
      )}

      <div className="mi-card-actions">
        <Link className="dg-btn dg-btn-line dg-btn-sm" to={`/dashboard/${it.slug}/edit`}>Buka editor</Link>
        <Link className="dg-btn dg-btn-line dg-btn-sm" to={`/dashboard/${it.slug}`}>Tamu &amp; RSVP</Link>
        <a className="dg-btn dg-btn-line dg-btn-sm" href={`/${it.slug}`} target="_blank" rel="noopener noreferrer">Lihat {Icon.external}</a>
      </div>
      {/* Photobooth and Kamera Tamu open to guests on the day; the couple can try them now. */}
      <a className="mi-try" href={`/${it.slug}/photobooth`} target="_blank" rel="noopener noreferrer">
        Uji coba Photobooth &amp; Kamera Tamu {Icon.external}
        <small>Hanya kalian yang bisa mencoba sebelum hari-H. Foto uji coba tidak dihitung dan tidak terlihat tamu.</small>
      </a>
    </article>
  )
}

function Countdown({ items }) {
  const soonest = items.map(it => ({ it, d: daysTo(it.wedding_date) })).filter(x => x.d !== null && x.d >= 0).sort((a, b) => a.d - b.d)[0]
  if (!soonest) return null
  const date = formatDateOnly(soonest.it.wedding_date)
  return <p className="dg-small mi-countdown">{soonest.d === 0 ? `Hari ini · ${date}` : `Pernikahan kalian ${soonest.d} hari lagi · ${date}`}</p>
}

export default function MyInvitationsPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [max, setMax] = useState(1)

  const load = useCallback(() => {
    api.get('/my/invitations/')
      .then(res => { setItems(res.data.invitations || []); setMax(res.data.max_invitations || 1) })
      .catch(err => {
        if (err.response?.status === 401) navigate('/dashboard')
        else setItems([])
      })
  }, [navigate])
  useEffect(load, [load])

  const logout = () => logoutSession(navigate)

  return (
    <div className="dg mi">
      <header className="mi-topbar dg-dark">
        <div className="dg-container mi-topbar-inner">
          <Link to="/" className="dg-brand"><Logo /></Link>
          <div className="mi-topbar-actions">
            <Link to="/tema" className="mi-toplink">Galeri tema</Link>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={logout}>Keluar</button>
          </div>
        </div>
      </header>

      <main className="dg-container mi-body">
        {items === null ? (
          <p className="dg-small mi-loading">Memuat…</p>
        ) : (
          <>
            <div className="mi-head">
              <div>
                <p className="dg-eyebrow">Undangan saya</p>
                <h1 className="dg-h2">{items.length ? <>Selamat datang <em>kembali</em>.</> : <>Mari mulai <em>undangan kalian</em>.</>}</h1>
                {items.length > 0 && <Countdown items={items} />}
              </div>
              {items.length > 0 && (items.length < max ? (
                <Link to="/onboarding" className="dg-btn dg-btn-line">{Icon.plus} Undangan baru</Link>
              ) : (
                <a className="dg-btn dg-btn-wa" target="_blank" rel="noopener noreferrer"
                  href={waLink('Halo admin Vowvella, saya ingin membeli tambahan Undangan Kedua untuk akun saya.')}>
                  {Icon.whatsapp} Beli Undangan Kedua
                </a>
              ))}
            </div>

            {items.length === 0 ? (
              <div className="mi-empty">
                <p>Pilih tema, isi nama dan tanggal. Semuanya bisa diubah nanti.</p>
                <div className="mi-empty-actions">
                  <Link to="/onboarding" className="dg-btn dg-btn-ink">Buat undangan</Link>
                  <Link to="/tema" className="dg-btn dg-btn-line">Lihat tema dulu</Link>
                </div>
              </div>
            ) : (
              <div className="mi-grid">
                {items.map(it => <InvitationCard key={it.slug} it={it} reload={load} />)}
              </div>
            )}
          </>
        )}

        {items !== null && <AccountData invitations={items} />}
      </main>
    </div>
  )
}
