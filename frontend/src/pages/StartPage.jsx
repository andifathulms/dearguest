import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/client.js'
import { selectableThemes } from '../themes/registry.js'
import { variantOptions, variantSummary } from '../copy/copy.js'
import { chosenNames, chosenTheme, rememberNames, rememberTheme, readShortlist } from '../utils/themeChoice.js'
import { storedUtm } from '../utils/funnel.js'
import { formatDateOnly } from '../utils/dates.js'
import { GoogleIdButton } from '../brand/GoogleButton.jsx'
import LiveCover, { LIVE } from '../brand/LiveCover.jsx'
import CalendarSheet from '../brand/CalendarSheet.jsx'
import { NAMES, READY } from '../utils/previewChannel.js'
import Logo from '../brand/Logo.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_HELP } from '../brand/site.js'
import waxSeal from '../brand/art/wax-seal.webp'
import '../brand/brand.css'
import './Start.css'

// "Coba Gratis": try first, account last. The couple types their names and sees
// them on a real painted cover at once; picks a theme, a gaya teks and the date;
// and only at the end, with a draft worth keeping, gives a WhatsApp number and a
// password (or Google). Signed-in couples get the same steps without the account
// block (/onboarding). /register stays the entry URL every CTA points at.

const THEMES = selectableThemes()
const CATEGORIES = [...new Set(THEMES.map(t => t.category))]
const lum = hex => {
  const n = parseInt((hex || '#ffffff').slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const moodOf = t => (lum(t.card?.bg) < 0.45 ? 'gelap' : 'terang')
const STEPS = ['Nama', 'Tema', 'Gaya teks & tanggal', 'Simpan']
const slugPart = s => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')
const today = () => new Date().toISOString().slice(0, 10)
const daysUntil = iso => Math.round((new Date(`${iso}T12:00:00`) - new Date(`${today()}T12:00:00`)) / 86400000)
const normaliseWa = s => {
  const d = (s || '').replace(/\D/g, '')
  return d.startsWith('62') ? `0${d.slice(2)}` : d
}
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function useMe() {
  const [me, setMe] = useState(undefined)   // undefined while checking, then a user or null
  const [mine, setMine] = useState(null)    // { count, max } for signed-in couples
  const load = () => api.get('/auth/me/').then(({ data }) => {
    setMe(data)
    return api.get('/my/invitations/').then(r => setMine({ count: r.data.invitations?.length || 0, max: r.data.max_invitations || 1 })).catch(() => {})
  }).catch(() => setMe(null))
  useEffect(() => { load() }, [])
  return [me, mine, load]
}

// The live preview: the couple's names on the theme's real painting when we have
// it (LiveCover), else the theme's still, marked as an example.
function Preview({ theme, bride, groom, groomFirst, date }) {
  const index = LIVE.findIndex(c => c.id === theme.id)
  const [first, second] = groomFirst ? [groom, bride] : [bride, groom]
  return (
    <div className="st-phone dg-phone">
      <div className="dg-phone-screen">
        {index >= 0
          ? <LiveCover index={index} bride={first} groom={second} date={date} />
          : (
            <>
              <img src={theme.previewImage} alt="" />
              <span className="st-example">Contoh</span>
            </>
          )}
      </div>
    </div>
  )
}

export default function StartPage() {
  const navigate = useNavigate()
  const [me, mine, reloadMe] = useMe()
  const signedIn = Boolean(me)
  const saved = useMemo(chosenNames, [])
  const [step, setStep] = useState(1)
  const [dir, setDir] = useState('fwd')
  const [bride, setBride] = useState(saved.bride)
  const [groom, setGroom] = useState(saved.groom)
  const [groomFirst, setGroomFirst] = useState(false)
  // Themes saved with the heart on /tema come first, and the latest one is preselected.
  const kept = useMemo(() => readShortlist(THEMES.map(t => t.id)), [])
  const [theme, setTheme] = useState(() => chosenTheme(THEMES.map(t => t.id)) || kept.at(-1) || (THEMES.find(t => t.id === 'sage') || THEMES[0])?.id)
  const [cat, setCat] = useState(() => (kept.length > 1 ? 'kept' : 'all'))
  const [mood, setMood] = useState('all')
  // A text style picked on a theme page arrives as ?variant=; still confirmed in step 3.
  const [variant, setVariant] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('variant')
    return variantOptions().some(o => o.id === v) ? v : ''
  })
  const [date, setDate] = useState('')
  const [cal, setCal] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [slugEdit, setSlugEdit] = useState(null)   // null = follow the names
  const [check, setCheck] = useState({ state: 'idle' })
  const [alts, setAlts] = useState([])
  const [wa, setWa] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [wantEmail, setWantEmail] = useState(false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [typing, setTyping] = useState(false)
  const firstField = useRef(null)

  const current = THEMES.find(t => t.id === theme) || THEMES[0]
  const names = groomFirst ? [groom, bride] : [bride, groom]
  const suggested = [slugPart(names[0]), slugPart(names[1])].filter(Boolean).join('-')
  const slug = slugEdit ?? suggested
  const year = date ? date.slice(0, 4) : String(new Date().getFullYear() + 1)
  const dateText = date ? formatDateOnly(date) : 'Sabtu, 12 Desember 2026'
  const atCap = signedIn && mine && mine.count >= mine.max
  const needsWa = !signedIn || me?.needs_whatsapp

  useEffect(() => { document.title = 'Coba Gratis · Vowvella' }, [])
  useEffect(() => { rememberTheme(theme) }, [theme])
  useEffect(() => { rememberNames(bride, groom) }, [bride, groom])

  // The address: checked as it changes (public endpoint), with three alternatives
  // when it's taken.
  useEffect(() => {
    if (step !== 4 || !slug) { setCheck({ state: 'idle' }); return undefined }
    setCheck({ state: 'checking' })
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get('/my/slug-check/', { params: { slug } })
        setCheck({ state: data.available ? 'ok' : data.valid ? 'taken' : 'invalid' })
        if (!data.available && data.valid) {
          const [a, b] = [slugPart(names[0]), slugPart(names[1])]
          const options = [...new Set([`${a}-dan-${b}`, `${a}${b}`, `${a}-${b}-${year}`].filter(o => o !== slug && a && b))]
          const answers = await Promise.all(options.map(o => api.get('/my/slug-check/', { params: { slug: o } }).then(r => r.data).catch(() => null)))
          setAlts(answers.filter(x => x?.available).map(x => x.slug))
        } else setAlts([])
      } catch { setCheck({ state: 'error' }) }
    }, 350)
    return () => clearTimeout(t)
  }, [slug, step]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = THEMES.filter(t => (cat === 'all' || (cat === 'kept' ? kept.includes(t.id) : t.category === cat)) && (mood === 'all' || moodOf(t) === mood))
  const go = n => {
    setDir(n > step ? 'fwd' : 'back')
    setStep(n)
    setErrors({})
    window.scrollTo?.({ top: 0 })
    setTimeout(() => firstField.current?.focus?.({ preventScroll: true }), 320)
  }

  function validate() {
    const e = {}
    if (step === 1) {
      if (!bride.trim()) e.bride = 'Isi nama panggilan mempelai wanita.'
      if (!groom.trim()) e.groom = 'Isi nama panggilan mempelai pria.'
    }
    if (step === 3) {
      if (!variant) e.variant = 'Pilih salah satu gaya teks.'
      if (!date) e.date = 'Pilih tanggal pernikahan, perkiraan pun boleh.'
      else if (date < today()) e.date = 'Tanggal ini sudah lewat.'
    }
    if (step === 4) {
      if (check.state !== 'ok') e.slug = check.state === 'taken' ? 'Alamat ini sudah dipakai. Pilih salah satu saran, atau ubah alamatnya.' : 'Periksa alamat undangan dulu.'
      if (needsWa && !/^08\d{8,12}$/.test(normaliseWa(wa))) e.wa = 'Masukkan nomor WhatsApp yang valid, contoh: 081234567890.'
      if (!signedIn) {
        if (pw.length < 8) e.pw = 'Kata sandi minimal 8 karakter.'
        else if (/^\d+$/.test(pw)) e.pw = 'Kata sandi tidak boleh hanya angka.'
        if (wantEmail && email && !/^\S+@\S+\.\S+$/.test(email)) e.email = 'Periksa alamat email ini.'
      }
    }
    setErrors(e)
    return !Object.keys(e).length
  }

  async function save() {
    setSaving(true)
    try {
      if (!signedIn) {
        try {
          await api.post('/auth/register/', { whatsapp: wa, password: pw, email: wantEmail ? email : '', utm: storedUtm() })
        } catch (err) {
          const d = err.response?.data || {}
          if (err.response?.status === 429) setErrors({ form: 'Terlalu banyak percobaan dari jaringan ini. Coba lagi sebentar lagi, atau minta bantuan admin.' })
          else setErrors({ wa: d.whatsapp?.[0], pw: d.password?.[0], email: d.email?.[0], form: d.detail || (!d.whatsapp && !d.password && !d.email ? 'Pendaftaran gagal. Coba lagi.' : '') })
          setSaving(false)
          return
        }
      } else if (me?.needs_whatsapp) {
        try { await api.patch('/auth/me/', { whatsapp: wa }) } catch (err) {
          setErrors({ wa: err.response?.data?.whatsapp?.[0] || 'Nomor WhatsApp tidak valid.' }); setSaving(false); return
        }
      }
      await api.post('/my/invitations/', {
        slug, theme, wedding_date: date, copy_variant: variant, utm: storedUtm(),
        bride_name: bride.trim(), groom_name: groom.trim(), groom_first: groomFirst,
      })
      setDir('fwd')
      setStep(5)
      setTimeout(() => navigate(`/dashboard/${slug}/edit`, { state: { fresh: true } }), reduced() ? 900 : 2600)
    } catch (err) {
      const d = err.response?.data || {}
      setErrors({ form: d.detail || d.slug?.[0] || 'Gagal membuat undangan. Coba lagi.' })
      if (d.slug) setCheck({ state: 'taken' })
      setSaving(false)
    }
  }

  function next() {
    if (!validate()) return
    if (step < 4) go(step + 1)
    else save()
  }

  async function google(credential) {
    try {
      await api.post('/auth/google/', { credential, utm: storedUtm() })
      await reloadMe()
    } catch (err) {
      setErrors({ form: err.response?.data?.detail || 'Masuk dengan Google gagal. Coba lagi.' })
    }
  }

  const initials = `${(names[0] || 'A').trim()[0] || 'A'} & ${(names[1] || 'B').trim()[0] || 'B'}`.toUpperCase()
  const err = k => errors[k] && <p className="st-err" role="alert">{errors[k]}</p>
  const field = (k, { onChange, ...props }) => ({
    'aria-invalid': errors[k] ? true : undefined, onFocus: () => setTyping(true), onBlur: () => setTyping(false), ...props,
    onChange: e => { onChange(e); if (errors[k]) setErrors(({ [k]: _, ...rest }) => rest) },
  })
  const primary = step === 2 ? `Pakai ${current.name}` : step === 4 ? 'Simpan & buka editor' : 'Lanjut'

  return (
    <div className={`dg st st-step-${step}${typing ? ' is-typing' : ''}`}>
      <aside className="st-stage dg-dark">
        <Link to="/" className="dg-brand st-logo"><Logo /></Link>
        <div className="st-stage-inner">
          <Preview theme={current} bride={bride} groom={groom} groomFirst={groomFirst} date={dateText} />
          {step === 5 && (
            <div className="st-seal" aria-hidden="true">
              <img src={waxSeal} alt="" />
              <span>{initials}</span>
            </div>
          )}
          <p className="st-cap">Tema <b>{current.name}</b> · {current.category}</p>
          {current.demo && step < 5 && (
            <button type="button" className="st-play" onClick={() => setPlaying(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>Putar pembukaan
            </button>
          )}
        </div>
      </aside>

      {playing && <OpeningPlayer theme={current} bride={groomFirst ? groom : bride} groom={groomFirst ? bride : groom} onClose={() => setPlaying(false)} />}
      <main className="st-panel">
        {step < 5 && (
          <div className="st-top">
            {step > 1
              ? <button type="button" className="st-back" onClick={() => go(step - 1)} aria-label="Kembali">{Icon.back}</button>
              : <Link to="/" className="st-back" aria-label="Kembali ke beranda">{Icon.back}</Link>}
            <div className="st-progress">
              <span>Langkah {step} dari 4 · {STEPS[step - 1]}</span>
              <ol aria-hidden="true">{STEPS.map((s, i) => <li key={s} className={i < step ? 'on' : ''} />)}</ol>
            </div>
            {me === null && <Link to="/dashboard" className="st-login">Masuk</Link>}
          </div>
        )}

        {atCap && step < 5 && (
          <div className="st-cap-note">
            Akun kalian sudah memakai {mine.count} dari {mine.max} undangan. Ganti tema undangan yang ada di editor,
            atau tambah Undangan Kedua lewat admin. <Link to="/my">Ke Undangan Saya</Link>
          </div>
        )}

        <div className={`st-body st-dir-${dir}`} key={step}>
          {step === 1 && (
            <section>
              <h1 className="st-title">Siapa yang <em>menikah</em>?</h1>
              <p className="st-lead">Nama yang tampil besar di sampul. Nama lengkap dan orang tua diisi nanti di editor.</p>
              <div className={`st-names${groomFirst ? ' swapped' : ''}`}>
                <label className="dg-field">
                  <span className="dg-label">Nama panggilan mempelai wanita</span>
                  <input ref={firstField} className="dg-input" value={bride} maxLength={40} placeholder="mis. Andini" autoCapitalize="words" autoComplete="off"
                    {...field('bride', { onChange: e => setBride(e.target.value) })} />
                  {err('bride')}
                </label>
                <label className="dg-field">
                  <span className="dg-label">Nama panggilan mempelai pria</span>
                  <input className="dg-input" value={groom} maxLength={40} placeholder="mis. Bagus" autoCapitalize="words" autoComplete="off"
                    {...field('groom', { onChange: e => setGroom(e.target.value) })} />
                  {err('groom')}
                </label>
              </div>
              <button type="button" className="st-text-btn" onClick={() => setGroomFirst(g => !g)} aria-pressed={groomFirst}>
                {groomFirst ? 'Urutan: pria dulu · tukar' : 'Tukar urutan (pria dulu)'}
              </button>
            </section>
          )}

          {step === 2 && (
            <section>
              <h1 className="st-title">Pilih <em>tema</em></h1>
              <p className="st-lead">{current.desc}</p>
              <div className="st-filters">
                <div className="st-chips" role="group" aria-label="Kategori tema">
                  {kept.length > 0 && <button type="button" className="dg-chip" aria-pressed={cat === 'kept'} onClick={() => setCat('kept')}>Simpanan kalian <span className="count">{kept.length}</span></button>}
                  <button type="button" className="dg-chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>Semua <span className="count">{THEMES.length}</span></button>
                  {CATEGORIES.map(c => (
                    <button key={c} type="button" className="dg-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                      {c} <span className="count">{THEMES.filter(t => t.category === c).length}</span>
                    </button>
                  ))}
                </div>
                <div className="st-chips" role="group" aria-label="Suasana">
                  {[['terang', 'Terang'], ['gelap', 'Gelap']].map(([id, label]) => (
                    <button key={id} type="button" className="dg-chip" aria-pressed={mood === id} onClick={() => setMood(m => (m === id ? 'all' : id))}>
                      {label} <span className="count">{THEMES.filter(t => moodOf(t) === id).length}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="st-grid" role="radiogroup" aria-label="Tema">
                {filtered.map(t => (
                  <button key={t.id} type="button" role="radio" aria-checked={t.id === theme} className="st-theme" onClick={() => setTheme(t.id)}>
                    <span className="st-theme-img">{t.previewImage ? <img src={t.previewImage} alt="" loading="lazy" /> : <i style={{ background: t.swatch }} />}
                      {t.id === theme && <b className="st-check">{Icon.check}</b>}
                      {t.badge && <em className="st-badge">{t.badge}</em>}
                    </span>
                    <span className="st-theme-name">{t.name}</span>
                  </button>
                ))}
              </div>
              <p className="st-hint">Tema bisa diganti kapan saja dari editor.</p>
            </section>
          )}

          {step === 3 && (
            <section>
              <h1 className="st-title">Gaya teks &amp; <em>tanggal</em></h1>
              <p className="st-lead">Gaya teks menentukan salam pembuka, ayat, dan nama acara. Bisa diubah nanti di editor.</p>
              <div className="st-variants" role="radiogroup" aria-label="Gaya teks">
                {variantOptions().map(v => {
                  const s = variantSummary(v.id)
                  return (
                    <button key={v.id} type="button" role="radio" aria-checked={variant === v.id} className="st-variant"
                      onClick={() => setVariant(v.id)} ref={variant ? undefined : (v.id === variantOptions()[0].id ? firstField : undefined)}>
                      <b>{s.label}</b>
                      <q>{s.greeting}</q>
                      <small>{s.verse ? `Ayat: ${s.verse}` : 'Tanpa ayat'} · Acara: {s.events.join(' · ')}</small>
                    </button>
                  )
                })}
              </div>
              {err('variant')}
              <div className="dg-field st-date">
                <span className="dg-label" id="st-date-l">Tanggal pernikahan</span>
                <button type="button" className="dg-input st-date-btn" aria-labelledby="st-date-l" aria-invalid={errors.date ? true : undefined} onClick={() => setCal(true)}>
                  {date ? dateText : 'Pilih tanggal'}
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
                </button>
                {cal && <CalendarSheet value={date} min={today()} onClose={() => setCal(false)} onPick={d => { setDate(d); if (errors.date) setErrors(({ date: _, ...rest }) => rest) }} />}
                {date && date >= today() && <span className="st-date-echo">{dateText} · {daysUntil(date) === 0 ? 'hari ini' : `${daysUntil(date)} hari lagi`}</span>}
                {err('date')}
                <span className="st-hint">Belum pasti? Pilih perkiraan, bisa diubah di editor.</span>
              </div>
            </section>
          )}

          {step === 4 && (
            <section>
              <h1 className="st-title">Simpan undangan <em>kalian</em></h1>
              <dl className="st-summary">
                <div><dt>Nama</dt><dd>{names[0]} &amp; {names[1]}</dd><dd><button type="button" onClick={() => go(1)}>Ubah</button></dd></div>
                <div><dt>Tema</dt><dd>{current.name}</dd><dd><button type="button" onClick={() => go(2)}>Ubah</button></dd></div>
                <div><dt>Gaya teks · tanggal</dt><dd>{variantSummary(variant).label} · {dateText}</dd><dd><button type="button" onClick={() => go(3)}>Ubah</button></dd></div>
              </dl>

              <div className="dg-field st-slug">
                <span className="dg-label" id="st-slug-label">Alamat undangan</span>
                {slugEdit === null ? (
                  <p className="st-slug-view" aria-labelledby="st-slug-label">vowvella.id/<b>{slug}</b>
                    <button type="button" className="st-text-btn" onClick={() => setSlugEdit(slug)}>Ubah alamat</button></p>
                ) : (
                  <div className="st-slug-edit">
                    <span>vowvella.id/</span>
                    <input className="dg-input" value={slugEdit} aria-labelledby="st-slug-label"
                      onChange={e => setSlugEdit(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))}
                      onBlur={e => setSlugEdit(e.target.value.replace(/-+/g, '-').replace(/^-|-$/g, ''))} />
                  </div>
                )}
                <p className={`st-status ${check.state}`} aria-live="polite">
                  {check.state === 'checking' && 'Mengecek…'}
                  {check.state === 'ok' && <>{Icon.check} Tersedia</>}
                  {check.state === 'taken' && 'Sudah dipakai'}
                  {check.state === 'invalid' && 'Hanya huruf kecil, angka, dan tanda hubung.'}
                  {check.state === 'error' && 'Tidak bisa mengecek sekarang. Coba lagi.'}
                </p>
                {alts.length > 0 && (
                  <div className="st-alts">
                    {alts.map(a => <button key={a} type="button" className="dg-chip" onClick={() => setSlugEdit(a)}>{a}</button>)}
                  </div>
                )}
                {err('slug')}
                <p className="st-hint">Tamu membuka undangan di alamat ini. Alamat tidak bisa diganti setelah disimpan.</p>
              </div>

              {!signedIn && (
                <div className="st-account">
                  <h2>Akun kalian</h2>
                  <GoogleIdButton onCredential={google} text="signup_with" />
                  <div className="auth-or st-or" aria-hidden="true"><span>atau</span></div>
                </div>
              )}
              {needsWa && (
                <label className="dg-field">
                  <span className="dg-label">Nomor WhatsApp</span>
                  <input className="dg-input" type="tel" inputMode="numeric" autoComplete="tel" value={wa} placeholder="mis. 081234567890"
                    {...field('wa', { onChange: e => setWa(e.target.value) })} />
                  <span className="st-hint">Admin mengirim kode aktivasi ke nomor ini. Tidak ditampilkan ke tamu.</span>
                  {err('wa')}
                </label>
              )}
              {!signedIn && (
                <>
                  <label className="dg-field">
                    <span className="dg-label">Kata sandi</span>
                    <span className="st-pw">
                      <input className="dg-input" type={showPw ? 'text' : 'password'} autoComplete="new-password" value={pw}
                        {...field('pw', { onChange: e => setPw(e.target.value) })} />
                      <button type="button" onClick={() => setShowPw(s => !s)} aria-pressed={showPw}>{showPw ? 'Sembunyikan' : 'Lihat'}</button>
                    </span>
                    <ul className="st-rules">
                      <li className={pw.length >= 8 ? 'ok' : ''}>Minimal 8 karakter</li>
                      <li className={pw && !/^\d+$/.test(pw) ? 'ok' : ''}>Tidak hanya angka</li>
                    </ul>
                    {err('pw')}
                  </label>
                  {wantEmail ? (
                    <label className="dg-field">
                      <span className="dg-label">Email (opsional)</span>
                      <input className="dg-input" type="email" autoComplete="email" value={email} {...field('email', { onChange: e => setEmail(e.target.value) })} />
                      <span className="st-hint">Untuk mengatur ulang kata sandi sendiri. Tanpa email, admin membantu lewat WhatsApp.</span>
                      {err('email')}
                    </label>
                  ) : (
                    <button type="button" className="st-text-btn" onClick={() => setWantEmail(true)}>+ Tambah email (opsional)</button>
                  )}
                </>
              )}
              <p className="st-price">Rp0 untuk membuat dan melihat pratinjau · aktifkan Rp79.000 sekali bayar saat siap dibagikan.</p>
            </section>
          )}

          {step === 5 && (
            <section className="st-done" aria-live="polite">
              <h1 className="st-title">Selamat, <em>{names[0]} &amp; {names[1]}</em>.</h1>
              <p className="st-lead">Draf kalian sudah tersimpan. Berikutnya: acara &amp; lokasi.</p>
              <Link to={`/dashboard/${slug}/edit`} state={{ fresh: true }} className="dg-btn dg-btn-ink">Buka editor {Icon.arrow}</Link>
            </section>
          )}
        </div>

        {step < 5 && (
          <div className="st-foot">
            {errors.form && <p className="st-err st-form-err" role="alert">{errors.form} {/jaringan/.test(errors.form) && <a href={WA_HELP} target="_blank" rel="noopener noreferrer">Tanya Admin</a>}</p>}
            {step === 2 && <span className="st-foot-note">{filtered.length} tema</span>}
            <button type="button" className="dg-btn dg-btn-ink st-next" onClick={next} disabled={saving || atCap} aria-busy={saving}>
              {saving ? 'Menyimpan…' : primary}{!saving && Icon.arrow}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}

// "Putar pembukaan": the theme's demo, full screen in a phone, playing its own
// opening with the couple's names (the demo's try-on channel).
function OpeningPlayer({ theme, bride, groom, onClose }) {
  const frame = useRef(null)
  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage({ type: NAMES, bride, groom }, window.location.origin)
    const onMsg = e => { if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === READY) send() }
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('message', onMsg)
    document.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey) }
  }, [bride, groom, onClose])
  return (
    <div className="dg dg-dark st-player" role="dialog" aria-modal="true" aria-label={`Pembukaan tema ${theme.name}`}>
      <div className="st-player-phone dg-phone">
        <iframe ref={frame} src={`/${theme.demo}`} title={`Pembukaan tema ${theme.name}`} />
      </div>
      <button type="button" className="dg-btn dg-btn-line on-dark dg-btn-sm" onClick={onClose} autoFocus>Tutup</button>
    </div>
  )
}
