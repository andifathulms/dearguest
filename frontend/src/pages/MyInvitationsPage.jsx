import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { formatDateOnly } from '../utils/dates.js'
import api from '../api/client.js'
import { logout as logoutSession } from '../api/session.js'
import { getTheme, themeName } from '../themes/registry.js'
import { Icon } from '../brand/icons.jsx'
import { waLink } from '../brand/site.js'
import AccountData from '../components/AccountData.jsx'
import { stageOf, StatusPill } from '../brand/status.jsx'
import { CountUp } from '../brand/useCountUp.js'
import { PageSkeleton } from '../brand/Skeleton.jsx'
import CodeBoxes, { CODE_LEN } from '../brand/CodeBoxes.jsx'
import LiveCover, { LIVE } from '../brand/LiveCover.jsx'
import SealMoment, { alreadySealed } from '../brand/SealMoment.jsx'
import Logo from '../brand/Logo.jsx'
import '../brand/brand.css'
import './MyInvitations.css'

// The shared status vocabulary (brand/status.jsx); after the day it reads Selesai or Berakhir.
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
  if (stage === 'berakhir') return { text: 'Lihat Tamu & RSVP', to: `/dashboard/${it.slug}`, note: 'Masa aktif undangan sudah berakhir. Unduh datanya di bawah sebelum dihapus.' }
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

// Sebelum Hari-H: what's left before the day, with a ring. Items that need the
// invitation live say so instead of hiding.
function BeforeTheDay({ it, stage }) {
  const g = it.guest_stats || {}
  const live = Boolean(it.is_active)
  const owns = slug => (it.addons || []).includes(slug)
  const items = [
    { label: 'Isi undangan sampai siap', done: (it.progress || []).filter(p => p.key !== 'guests' && p.key !== 'active').every(p => p.done), to: `/dashboard/${it.slug}/edit` },
    { label: 'Aktifkan undangan', done: live, to: `/dashboard/${it.slug}/edit#sec-publikasi` },
    { label: 'Masukkan daftar tamu', done: g.total > 0, to: `/dashboard/${it.slug}?tab=tamu`, locked: !live },
    { label: 'Kirim undangan ke semua tamu', done: g.total > 0 && g.sent >= g.total, to: `/dashboard/${it.slug}/kirim`, locked: !live },
    { label: 'Ingatkan yang belum menjawab', done: g.sent > 0 && g.responded >= g.sent, to: `/dashboard/${it.slug}/kirim?mode=pengingat`, locked: !live },
    // The QR card can't be known to be printed: listed, never counted.
    { label: 'Cetak kartu QR Photobooth', to: `/dashboard/${it.slug}?tab=hari-h`, locked: !live, optional: !owns('photobooth'), extra: true },
  ]
  const counted = items.filter(x => !x.extra)
  const done = counted.filter(x => x.done).length
  const r = 15, len = 2 * Math.PI * r
  return (
    <section className="mi-before" aria-label="Sebelum Hari-H">
      <div className="mi-before-head">
        <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
          <circle cx="19" cy="19" r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="4" />
          <circle cx="19" cy="19" r={r} fill="none" stroke="var(--dg-prada, #c9a84c)" strokeWidth="4" strokeLinecap="round"
            strokeDasharray={len} strokeDashoffset={len * (1 - done / counted.length)} transform="rotate(-90 19 19)" className="mi-before-arc" />
        </svg>
        <p><b>Sebelum Hari-H</b><span>{done} dari {counted.length} selesai</span></p>
      </div>
      <ul>
        {items.map(x => (
          <li key={x.label} className={x.done ? 'done' : x.locked ? 'locked' : ''}>
            <span aria-hidden="true">{x.done ? Icon.check : null}</span>
            {x.locked
              ? <>{x.label}<small>Bisa setelah undangan aktif</small></>
              : x.done ? x.label : <Link to={x.to}>{x.label}{x.optional && <small> · opsional</small>}</Link>}
          </li>
        ))}
      </ul>
    </section>
  )
}

// The couple's hub: their cover, a status timeline, and ONE next step.
function InvitationCard({ it, reload }) {
  const [seal, setSeal] = useState(false)
  const [first, second] = it.groom_first ? [it.groom_name, it.bride_name] : [it.bride_name, it.groom_name]
  const names = (first || second) ? `${first || '…'} & ${second || '…'}` : it.slug
  const stage = stageOf(it)
  const days = daysTo(it.wedding_date)
  const reached = { coba: 0, menunggu: 0, kode: 1, aktif: 2, harih: 3, selesai: 3, berakhir: 3 }[stage]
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
          <StatusPill stage={stage} />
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
          ? <CodeEntry it={it} onActivated={() => (alreadySealed(it.slug, it.sealed_at) ? reload() : setSeal(true))} />
          : <Link className="dg-btn dg-btn-ink" to={next.to}>{next.text} {Icon.arrow}</Link>}
      </div>
      {seal && <SealMoment inv={{ slug: it.slug, theme: it.theme, couple: { bride_name: it.bride_name, groom_name: it.groom_name, groom_first: it.groom_first } }}
        onClose={() => { setSeal(false); reload() }} />}

      {it.is_active && g.total > 0 && (
        <dl className="mi-counts">
          <div><dt>Diundang</dt><dd className="dg-num"><CountUp value={g.total} /></dd></div>
          <div><dt>Terkirim</dt><dd className="dg-num"><CountUp value={g.sent} /></dd></div>
          <div><dt>Dibuka</dt><dd className="dg-num"><CountUp value={g.opened} /></dd></div>
          <div><dt>Menjawab</dt><dd className="dg-num"><CountUp value={g.responded} /></dd></div>
          <div><dt>Orang hadir</dt><dd className="dg-num"><CountUp value={g.attending_pax} /></dd></div>
        </dl>
      )}

      <BeforeTheDay it={it} stage={stage} />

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

// The avatar: galeri, the data download, deleting the account, logging out.
function AccountMenu({ initial, onLogout }) {
  const [open, setOpen] = useState(false)
  const ask = kind => { setOpen(false); window.dispatchEvent(new CustomEvent('vv:privacy', { detail: kind })) }
  return (
    <div className="mi-acct">
      <button type="button" className="mi-avatar" aria-haspopup="menu" aria-expanded={open} aria-label="Menu akun" onClick={() => setOpen(o => !o)}>{(initial || 'V').toUpperCase()}</button>
      {open && (
        <>
          <div className="mi-acct-back" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="mi-acct-list" role="menu">
            <Link role="menuitem" to="/tema">Galeri tema</Link>
            <button type="button" role="menuitem" onClick={() => ask('export')}>Unduh data</button>
            <button type="button" role="menuitem" onClick={() => ask('delete')}>Hapus akun</button>
            <button type="button" role="menuitem" onClick={onLogout}>Keluar</button>
          </div>
        </>
      )}
    </div>
  )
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
            <AccountMenu initial={(items?.[0]?.bride_name || items?.[0]?.groom_name || 'V').trim()[0]} onLogout={logout} />
          </div>
        </div>
      </header>

      <main className="dg-container mi-body">
        {items === null ? (
          <div className="mi-skel"><PageSkeleton label="Memuat undangan kalian" dark={false} cards={1} /></div>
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
