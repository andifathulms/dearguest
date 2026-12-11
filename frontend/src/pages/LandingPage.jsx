import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client.js'
import { normaliseCode, priceWith, voucherLabel } from '../utils/vouchers.js'
import { selectableThemes, adatList } from '../themes/registry.js'
import { variantOptions } from '../copy/copy.js'
import { trackVisit } from '../utils/funnel.js'
import { rememberNames, rememberTheme } from '../utils/themeChoice.js'
import LiveCover, { LIVE } from '../brand/LiveCover.jsx'
import { useSession } from '../api/session.js'
import { SiteNav, SiteFooter, StickyBar, useHashScroll } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_DISPLAY, WA_HELP, waLink } from '../brand/site.js'
import { DEFAULT_ADDONS, DEFAULT_PLANS, formatRp } from '../brand/plans.js'
import { ArticleCard } from './blog/blogShared.jsx'
import './blog/Blog.css'
import '../brand/brand.css'
import './Home.css'
import shotCover from '../brand/shots/product-cover.webp'
import shotSend from '../brand/shots/product-send.webp'
import shotEdit from '../brand/shots/product-edit.webp'
import shotPhotobooth from '../brand/shots/product-photobooth.webp'
import shotKamera from '../brand/shots/product-kamera.webp'
import shotQrCard from '../brand/shots/product-qrcard.webp'

// Everything theme-related reads the registry, so a new pack shows up here
// (counts, categories, picker, hero) without touching this file.
const THEMES = selectableThemes().filter(t => t.previewImage)
const COUNT = selectableThemes().length
const CATEGORIES = [...new Set(THEMES.map(t => t.category))]
const ADAT_LABEL = Object.fromEntries(adatList().map(a => [a.id, a.label]))
const VARIANTS = variantOptions()

const joinId = list => list.length > 1 ? `${list.slice(0, -1).join(', ')} dan ${list.at(-1)}` : (list[0] || '')


// The one story: three steps, each with what it gives guests, the couple and family.
const STEPS = [
  { key: 'isi', title: 'Pilih tema, isi data', desc: 'Nama mempelai, acara, foto, dan rekening amplop. Pratinjaunya tampil langsung saat kalian mengisi.',
    shot: shotEdit, alt: 'Editor di ponsel: memilih tema, nama kalian sudah di setiap sampul',
    items: ['Nama setiap tamu tampil di sampul', `Teks ${joinId(VARIANTS.map(v => v.label))}`, 'Amplop digital, salin rekening sekali tap'] },
  { key: 'aktif', title: 'Aktifkan', desc: 'Coba gratis dulu. Bayar sekali saat sudah yakin, tanpa biaya bulanan.',
    shot: shotCover, alt: 'Sampul undangan dengan nama tamu: Kepada Yth. Bapak Ahmad Fauzi',
    items: ['Tautan web biasa, bukan file APK', 'Peta lokasi dan "Simpan ke Kalender"', 'Dinding ucapan yang bisa kalian saring'] },
  { key: 'kirim', title: 'Kirim ke tamu', desc: 'Masukkan daftar tamu, lalu kirim tautan pribadi satu per satu lewat WhatsApp.',
    shot: shotSend, alt: 'Antrean kirim: pesan untuk tamu berikutnya dan tombol Kirim via WhatsApp',
    items: ['RSVP dan jumlah tamu langsung masuk', 'Lihat siapa yang sudah membuka undangan', 'Ingatkan yang belum menjawab'] },
]

const FAQS = [
  { q: 'Berapa lama membuat undangannya?', a: 'Isi data mempelai, acara, dan foto, lalu lihat pratinjaunya langsung. Semua tersimpan, jadi bisa dilanjutkan kapan saja.' },
  { q: 'Apakah nama tamu bisa muncul otomatis?', a: 'Bisa. Masukkan daftar tamu (bisa ditempel dari Excel atau Google Sheets), dan setiap tamu mendapat tautan pribadi dengan namanya di sampul undangan.' },
  { q: 'Apakah tautannya aman dibuka tamu?', a: 'Aman. Undangan ini tautan web biasa yang dibuka di browser, bukan file APK yang harus diunduh atau dipasang. Di WhatsApp, pratinjau tautan pribadi menampilkan sampul undangan dan nama tamu itu sendiri, jadi tamu tahu pesannya memang dari kalian.' },
  { q: 'Apa itu Photobooth dan Kamera Tamu?', a: 'Dua keseruan dari satu kartu QR di meja tamu. Keduanya tambahan, boleh dipilih salah satu atau keduanya. Photobooth: tamu memasang bingkai undangan kalian di foto mereka (1 foto, strip 3 foto, atau grid 4 foto) lalu membagikannya ke story. Kamera Tamu: seperti kamera sekali pakai, setiap tamu menulis nama dan ucapan lalu memotret 5 atau 10 foto dari HP-nya. Fotonya langsung masuk ke album kalian (atau "dicuci" semalam, kalian yang pilih), hanya untuk kalian. Tamu tidak perlu memasang aplikasi.' },
  { q: 'Bagaimana cara membayar?', a: 'Coba gratis dulu. Saat siap, pilih tambahan bila perlu, bayar lewat QRIS atau transfer dari editor, lalu kirim bukti ke admin lewat WhatsApp. Admin mengirim kode aktivasi, dan undangan langsung aktif tanpa watermark.' },
  { q: 'Apakah ada pilihan untuk agama selain Islam?', a: `Ada. Pilih gaya teks ${joinId(VARIANTS.map(v => v.label))}. Salam pembuka, nama acara, dan ayat mengikuti pilihan itu, dan bisa diubah kapan saja.` },
  { q: 'Bisakah ganti tema setelah undangan dibuat?', a: 'Bisa, kapan saja dari editor. Data, foto, dan daftar tamu tetap utuh.' },
  { q: 'Berapa lama undangan bisa diakses?', a: 'Undangan aktif hingga 90 hari setelah tanggal pernikahan. Selama masih coba gratis, undangan belum bisa dibuka tamu.' },
]

// Adds .is-in once the element scrolls into view, for the boutique's entrances
// (Home.css: the phones settle on the plinth, the ribbon slides out of its seal,
// gilded corners draw in). Without IntersectionObserver, or with reduced motion,
// everything simply shows.
function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return undefined }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { el.classList.add('is-in'); io.disconnect() }
    }, { rootMargin: '0px 0px -12% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

function useMarketing() {
  const [data, setData] = useState({ plans: DEFAULT_PLANS, addons: DEFAULT_ADDONS, testimonials: [] })
  useEffect(() => {
    let live = true
    api.get('/site/marketing/')
      .then(({ data: d }) => live && setData({
        plans: d.plans?.length ? d.plans : DEFAULT_PLANS, addons: d.addons || DEFAULT_ADDONS, testimonials: d.testimonials || [],
      }))
      .catch(() => {})
    return () => { live = false }
  }, [])
  return data
}

// The hero: the visitor types their names and sees them on a real painted cover
// (LiveCover). The covers cycle until they type or pick one; "Coba gratis"
// carries the names and the theme into the start wizard. The headline stays
// static: it is the page's largest paint.
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const slugPart = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')

function Hero() {
  const session = useSession()
  const [bride, setBride] = useState('')
  const [groom, setGroom] = useState('')
  const [index, setIndex] = useState(0)
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (touched || reducedMotion() || LIVE.length < 2) return undefined
    const t = setInterval(() => setIndex(i => (i + 1) % LIVE.length), 4200)
    return () => clearInterval(t)
  }, [touched])
  const live = LIVE[index]
  const theme = live && THEMES.find(t => t.id === live.id)
  const typed = bride.trim() || groom.trim()
  const slug = typed ? [slugPart(bride || 'mempelai'), slugPart(groom || 'mempelai')].filter(Boolean).join('-') : ''
  const start = () => { if (theme) rememberTheme(theme.id); rememberNames(bride, groom) }
  const href = `${session ? '/onboarding' : '/register'}${theme ? `?theme=${theme.id}` : ''}`
  const type = set => e => { set(e.target.value.slice(0, 24)); setTouched(true) }

  return (
    <section className="hm-hero dg-dark">
      <div className="dg-container hm-hero-grid">
        <div className="hm-hero-copy">
          <p className="dg-eyebrow">Undangan pernikahan digital</p>
          <h1 className="dg-display">Undangan berlukis, dengan <em>nama setiap tamu</em> di sampulnya.</h1>
          <p className="dg-lead">
            {COUNT} tema berlukis, dari {joinId(CATEGORIES)}. Ketik nama kalian, dan lihat sampulnya hidup sekarang juga.
          </p>
        </div>
        <div className="hm-hero-form">
          <div className="hm-names">
            <div className="hm-names-row">
              <label>Nama panggilan mempelai wanita
                <input className="dg-input" value={bride} onChange={type(setBride)} placeholder="mis. Andini" autoComplete="off" autoCapitalize="words" />
              </label>
              <span className="hm-amp" aria-hidden="true">&amp;</span>
              <label>Nama panggilan mempelai pria
                <input className="dg-input" value={groom} onChange={type(setGroom)} placeholder="mis. Bagus" autoComplete="off" autoCapitalize="words" />
              </label>
            </div>
            <div className="hm-names-go">
              <Link to={href} className="dg-btn dg-btn-gold" onClick={start}>{typed ? 'Coba gratis dengan nama ini' : 'Coba Gratis'} {Icon.arrow}</Link>
              {slug && <span className="hm-slug">Alamat undangan: <b>vowvella.id/{slug}</b></span>}
            </div>
          </div>
          <p className="hm-hero-small">Tanpa transfer dulu. Bayar sekali saat siap dibagikan. <a href="#tema" className="dg-link">Lihat {COUNT} tema</a></p>
        </div>
        <div className="hm-live">
          <div className="hm-live-phone">
            <div className="dg-phone hm-p">
              <div className="dg-phone-screen" role="img" aria-label={`Sampul undangan dengan nama ${bride.trim() || 'Andini'} dan ${groom.trim() || 'Bagus'}, tema ${theme?.name || ''}`}>
                <LiveCover index={index} bride={bride} groom={groom} guest="Bapak Ahmad Fauzi" />
              </div>
            </div>
            <div className="hm-note hm-note1" aria-hidden="true"><small>Kepada Yth.</small><b>Nama tamu kalian</b><small>tampil otomatis di sampul</small></div>
            <div className="hm-note hm-note2" aria-hidden="true"><b><span className="hm-dot" />Hadir · 2 orang</b><small>RSVP langsung masuk ke dashboard</small></div>
          </div>
          <div className="hm-live-pick" role="radiogroup" aria-label="Coba tema lain">
            {LIVE.map((c, i) => {
              const t = THEMES.find(x => x.id === c.id)
              return (
                <button key={c.id} type="button" role="radio" aria-checked={i === index} aria-label={t?.name || c.id}
                  onClick={() => { setIndex(i); setTouched(true) }}>
                  <img src={c.dot || c.painting} alt="" width="96" height="96" loading="lazy" />
                </button>
              )
            })}
          </div>
          {theme && <p className="hm-live-name" aria-live="polite"><b>{theme.name}</b> · {theme.category}</p>}
        </div>
      </div>
      <div className="dg-container">
        <dl className="hm-proof">
          <div><dt className="dg-num">{COUNT}</dt><dd>tema berlukis</dd></div>
          <div><dt className="dg-num">{VARIANTS.length}</dt><dd>gaya teks: {VARIANTS.map(v => v.label).join(', ')}</dd></div>
          <div><dt className="dg-num">Rp0</dt><dd>untuk mencoba, sepuasnya</dd></div>
        </dl>
      </div>
    </section>
  )
}

// The theme shelf: category tabs over a row of whole covers, each a step from its
// page; the last tile opens the gallery.
function ThemePicker() {
  const [cat, setCat] = useState(CATEGORIES[0])
  const list = useMemo(() => THEMES.filter(t => t.category === cat).slice(0, 10), [cat])
  const total = THEMES.filter(t => t.category === cat).length
  const shelf = useRef(null)
  const slide = dir => shelf.current?.scrollBy({ left: dir * shelf.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className="dg-band paper" id="tema">
      <div className="dg-container">
        <div className="dg-head hm-head-row">
          <div className="hm-head-text">
            <p className="dg-eyebrow">Galeri tema</p>
            <h2 className="dg-h2">Pilih gayanya, <em>lihat sampulnya utuh</em>.</h2>
            <p className="dg-lead">Persis seperti yang dibuka tamu di ponselnya. Nama, tanggal, dan nama tamu sudah di tempatnya.</p>
          </div>
          <Link to="/tema" className="dg-link hm-all">Lihat semua {COUNT} tema</Link>
        </div>
        <div className="hm-shelf-bar">
          <div className="hm-tabs" role="tablist" aria-label="Kategori tema">
            {CATEGORIES.map(c => (
              <button key={c} type="button" role="tab" className="dg-chip" aria-selected={c === cat} aria-pressed={c === cat}
                onClick={() => { setCat(c); shelf.current?.scrollTo({ left: 0 }) }}>
                {c} <span className="count">{THEMES.filter(t => t.category === c).length}</span>
              </button>
            ))}
          </div>
          <div className="hm-shelf-nav">
            <button type="button" aria-label="Geser ke kiri" onClick={() => slide(-1)}>{Icon.back}</button>
            <button type="button" aria-label="Geser ke kanan" onClick={() => slide(1)}>{Icon.arrow}</button>
          </div>
        </div>
        <div className="hm-shelf" ref={shelf} key={cat}>
          {list.map((t, i) => (
            <Link key={t.id} to={`/tema/${t.id}`} className="hm-shelf-card" style={{ '--i': i }}>
              <span className="hm-shelf-img"><img src={t.previewImage} alt={`Sampul tema ${t.name}`} loading="lazy" decoding="async" width="360" height="560" /></span>
              <b>{t.name}</b>
              <small>{t.adat ? `Adat ${ADAT_LABEL[t.adat] || t.adat}` : t.category}</small>
            </Link>
          ))}
          <Link to="/tema" className="hm-shelf-card hm-shelf-more">
            <span className="hm-shelf-img"><b className="dg-num">{total > list.length ? `+${total - list.length}` : COUNT}</b><span>{total > list.length ? `tema ${cat} lagi` : 'tema berlukis'}</span></span>
            <b>Lihat semua</b><small>Cari, simpan, bandingkan</small>
          </Link>
        </div>
      </div>
    </section>
  )
}

// A real phone screen (scripts/capture-landing.mjs, demo data) in a display case.
function Vitrine({ src, alt, short = false }) {
  const ref = useReveal()
  return (
    <figure ref={ref} className={`hm-vitrine ${short ? 'short' : ''}`}>
      <img src={src} alt={alt} width="520" height="800" loading="lazy" decoding="async" />
    </figure>
  )
}

// Step 2 shows the price itself: trying costs nothing, the invitation is paid once.
function PriceTicket({ plans }) {
  const ref = useReveal()
  const paid = plans.find(p => p.is_featured) || plans.find(p => p.price > 0)
  return (
    <figure ref={ref} className="hm-vitrine short hm-ticket" aria-label="Harga">
      <div className="hm-ticket-row">
        <span>Coba &amp; pratinjau</span>
        <b className="dg-num">Rp0</b>
        <small>Isi semuanya dulu, sepuasnya</small>
      </div>
      <div className="hm-ticket-cut" aria-hidden="true" />
      {paid && (
        <div className="hm-ticket-row">
          <span>Aktifkan</span>
          <b className="dg-num">{formatRp(paid.price)}</b>
          <small>Sekali bayar, tanpa biaya bulanan</small>
        </div>
      )}
    </figure>
  )
}

// "Lebih suka dibantu?": the admin's WhatsApp, as a button nobody can miss.
function HelpCard() {
  return (
    <div className="hm-helpcard dg-dark">
      <div className="hm-helpcard-text">
        <p className="dg-eyebrow">Lebih suka dibantu?</p>
        <h3 className="dg-h3">Tanya admin dulu, <em>gratis</em>.</h3>
        <p>
          Bingung memilih tema, soal harga, atau cara mengisi? Chat saja, admin siap membantu.
        </p>
      </div>
      <div className="hm-helpcard-act">
        <a href={WA_HELP} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-wa-solid">{Icon.whatsapp}Chat Admin di WhatsApp</a>
        <small>WhatsApp {WA_DISPLAY}</small>
      </div>
    </div>
  )
}

// The day itself: one QR card on the tables, two keepsakes, both add-ons (their
// prices from the live add-ons).
function Moments({ addons }) {
  const ref = useReveal()
  const kamera = addons.filter(a => a.slug.startsWith('kamera-tamu'))
  const from = kamera.length ? Math.min(...kamera.map(a => a.price)) : null
  const booth = addons.find(a => a.slug === 'photobooth')
  // Kamera Tamu shows only while it is on sale (it ships off sale until its storage
  // is set); before the add-ons load, both show.
  const camera = addons.length === 0 || kamera.length > 0
  return (
    <section className="dg-band dg-dark hm-moments" id="photobooth">
      <div className="dg-container">
        <div className="dg-head center">
          <span className="dg-garland" aria-hidden="true" />
          <p className="dg-eyebrow">Di hari-H</p>
          {camera ? <>
            <h2 className="dg-h2">Satu QR di meja, <em>dua kenangan</em>.</h2>
            <p className="dg-lead">Letakkan kartu QR di meja tamu. Tamu memotret untuk story mereka, dan untuk album kalian.</p>
          </> : <>
            <h2 className="dg-h2">Satu QR di meja, <em>bingkai di setiap foto</em>.</h2>
            <p className="dg-lead">Letakkan kartu QR di meja tamu. Tamu memotret dengan bingkai undangan kalian, lalu membagikannya ke story.</p>
          </>}
        </div>
        <div className={`hm-moments-grid${camera ? '' : ' one'}`} ref={ref}>
          <article className="hm-moment">
            <figure className="hm-moment-art hm-moment-strip">
              <img src={shotPhotobooth} alt="Strip tiga foto dalam bingkai tema Sulam Perak, dengan nama mempelai dan tanggal" width="540" height="960" loading="lazy" decoding="async" />
            </figure>
            <span className="hm-moment-tag gold">{booth ? `Tambahan, ${formatRp(booth.price)}` : 'Tambahan'}</span>
            <h3 className="dg-h3">Photobooth</h3>
            <p>Bingkai undangan kalian untuk foto tamu: 1 foto, strip 3 foto, atau grid 4 foto, lengkap dengan nama dan tanggal kalian.</p>
            <ul>
              {['Bingkai mengikuti tema undangan', 'Kamera dengan hitungan mundur, atau pilih dari galeri', 'Langsung simpan atau bagikan ke story'].map(i => (
                <li key={i}>{Icon.check}<span>{i}</span></li>
              ))}
            </ul>
          </article>
          <figure className="hm-moment-card">
            <img src={shotQrCard} alt="Kartu QR Kamera Tamu siap cetak dalam tema undangan" width="620" height="874" loading="lazy" decoding="async" />
            <figcaption>Kartu QR siap cetak, dalam tema undangan kalian. Pindai untuk mencoba contohnya.</figcaption>
          </figure>
          {camera && <article className="hm-moment">
            <figure className="hm-moment-art hm-moment-film">
              <img src={shotKamera} alt="Foto Kamera Tamu dengan efek film dan cap tanggal oranye" width="600" height="800" loading="lazy" decoding="async" />
              <span className="hm-moment-counter" aria-hidden="true">7</span>
            </figure>
            <span className="hm-moment-tag gold">{from ? `Tambahan, mulai ${formatRp(from)}` : 'Tambahan'}</span>
            <h3 className="dg-h3">Kamera Tamu</h3>
            <p>Seperti kamera sekali pakai: setiap tamu menulis nama dan ucapan, lalu memotret 5 atau 10 foto dengan HP-nya. Fotonya langsung masuk ke album kalian, lengkap dengan siapa fotografernya.</p>
            <ul>
              {['Tanpa aplikasi, cukup pindai QR', 'Efek film dan cap tanggal seperti kamera analog', 'Unduh semua foto sekaligus'].map(i => (
                <li key={i}>{Icon.check}<span>{i}</span></li>
              ))}
            </ul>
          </article>}
        </div>
      </div>
    </section>
  )
}

// Features and "Cara kerja" in one story. On wide screens the phone beside the
// steps follows the one in view; on phones each step carries its own screen.
function Story({ plans }) {
  const [at, setAt] = useState(0)
  const refs = useRef([])
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setAt(Number(e.target.dataset.i))
    }, { rootMargin: '-45% 0px -45% 0px' })
    refs.current.forEach(el => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <section className="dg-band paper" id="cara-kerja">
      <div className="dg-container">
        <div className="dg-head">
          <p className="dg-eyebrow">Cara kerja</p>
          <h2 className="dg-h2">Buat sendiri dalam <em>tiga langkah</em>.</h2>
        </div>
        <div className="hm-story">
          <div className="hm-story-phone" aria-hidden="true">
            {STEPS.map((st, i) => (
              <img key={st.key} src={st.shot} alt="" width="520" height="800" loading="lazy" decoding="async" className={i === at ? 'on' : ''} />
            ))}
          </div>
          {/* Phones: the three screens as one swipeable strip instead of one per step. */}
          <div className="hm-story-strip" aria-hidden="true">
            {STEPS.map(st => <img key={st.key} src={st.shot} alt="" width="520" height="800" loading="lazy" decoding="async" />)}
          </div>
          <ol className="hm-steps hm-story-steps">
            {STEPS.map((st, i) => (
              <li key={st.key} data-i={i} ref={el => { refs.current[i] = el }} className={i === at ? 'on' : ''}>
                <span className="hm-seal" aria-hidden="true"><i>{i + 1}</i></span>
                <h3>{st.title}</h3>
                <p>{st.desc}</p>
                <ul>{st.items.map(x => <li key={x}>{Icon.check}<span>{x}</span></li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
        <HelpCard />
      </div>
    </section>
  )
}

function Coupon({ coupon, setCoupon }) {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [reason, setReason] = useState('')
  async function apply(e) {
    e.preventDefault()
    const clean = normaliseCode(code)
    if (!clean) return
    setStatus('checking')
    try {
      const res = await api.get('/coupons/validate/', { params: { code: clean } })
      if (res.data.valid) { setCoupon(res.data); setStatus('ok') } else { setCoupon(null); setReason(res.data.reason || ''); setStatus('bad') }
    } catch (err) {
      setCoupon(null)
      setReason(err.response?.status === 429 ? 'Terlalu banyak percobaan. Coba lagi sebentar lagi.' : '')
      setStatus('bad')
    }
  }
  if (!open && !coupon) {
    return <button type="button" className="hm-promo-toggle" onClick={() => setOpen(true)}>Punya kode promo?</button>
  }
  return (
    <form className="hm-coupon" onSubmit={apply}>
      <label htmlFor="hm-coupon" className="dg-label">Kode promo</label>
      <div className="hm-coupon-row">
        <input id="hm-coupon" className="dg-input" value={code} autoFocus={!coupon}
          onChange={e => setCode(e.target.value.toUpperCase())} placeholder="tempel kode voucher" />
        <button type="submit" className="dg-btn dg-btn-line" disabled={status === 'checking'}>Pakai</button>
      </div>
      {status === 'ok' && coupon && (
        <p className="hm-coupon-ok">
          {coupon.code}: potongan {voucherLabel(coupon)} diterapkan pada harga di atas.
          {' '}Tempel kode ini lagi saat mengaktifkan undangan.
        </p>
      )}
      {status === 'bad' && <p className="hm-coupon-bad">{reason || 'Kode tidak berlaku. Periksa ejaannya atau tanyakan ke admin.'}</p>}
    </form>
  )
}

// The price as one ticket: try for nothing, then pay once; torn between the two.
function OneTicket({ plans, coupon }) {
  const paid = plans.find(p => p.price > 0)
  const final = coupon ? priceWith(coupon, paid.slug, paid.price) : paid.price
  const was = final !== paid.price ? paid.price : paid.compare_at_price
  return (
    <div className="hm-one">
      <div className="hm-one-half">
        <span className="hm-plan-name">Coba &amp; pratinjau</span>
        <div className="hm-amount"><span className="dg-num"><small>Rp</small>0</span></div>
        <p className="hm-aud">Pilih tema, isi semuanya, lihat pratinjaunya. Tanpa batas waktu, tanpa kartu.</p>
        <Link to="/register" className="dg-btn dg-btn-line dg-btn-block">Coba Gratis</Link>
      </div>
      <div className="hm-one-cut" aria-hidden="true" />
      <div className="hm-one-half dg-dark">
        <div className="hm-plan-top"><span className="hm-plan-name">{paid.name}</span>{paid.badge && <span className="hm-badge">{paid.badge}</span>}</div>
        <div className="hm-amount">
          {was ? <s className="dg-num">{formatRp(was)}</s> : null}
          <span className="dg-num"><small>Rp</small>{formatRp(final, false)}</span>
        </div>
        <p className="hm-aud">Sekali bayar saat siap dibagikan. Tanpa biaya bulanan.</p>
        <ul>{paid.features.map(f => <li key={f}>{Icon.check}<span>{f}</span></li>)}</ul>
      </div>
    </div>
  )
}

function Pricing({ plans, addons }) {
  const [coupon, setCoupon] = useState(null)
  return (
    <section className="dg-band" id="harga">
      <div className="dg-container">
        <div className="dg-head center">
          <span className="dg-garland" aria-hidden="true" />
          <p className="dg-eyebrow">Harga</p>
          <h2 className="dg-h2">Satu harga per undangan, <em>tanpa biaya bulanan</em>.</h2>
          <p className="dg-lead">Mulai gratis. Bayar saat undangan siap dibagikan, tambah fitur hanya bila perlu.</p>
        </div>
        {plans.filter(p => p.price > 0).length === 1 ? <OneTicket plans={plans} coupon={coupon} /> : (
        <div className="hm-prices" style={{ '--cols': `repeat(${Math.min(plans.length, 3)}, minmax(0, 1fr))` }}>
          {plans.map(p => {
            const final = coupon ? priceWith(coupon, p.slug, p.price) : p.price
            const was = final !== p.price ? p.price : p.compare_at_price
            return (
              <div key={p.slug} className={`hm-plan ${p.is_featured ? 'dg-dark featured' : ''}`}>
                <div className="hm-plan-top">
                  <span className="hm-plan-name">{p.name}</span>
                  {p.badge && <span className="hm-badge">{p.badge}</span>}
                </div>
                <div className="hm-amount">
                  {was ? <s className="dg-num">{formatRp(was)}</s> : null}
                  <span className="dg-num"><small>Rp</small>{formatRp(final, false)}</span>
                </div>
                {p.audience && <p className="hm-aud">{p.audience}</p>}
                <ul>{p.features.map(f => <li key={f}>{Icon.check}<span>{f}</span></li>)}</ul>
                <Link to="/register" className={`dg-btn dg-btn-block ${p.is_featured ? 'dg-btn-gold' : 'dg-btn-line'}`}>{p.cta_label}</Link>
              </div>
            )
          })}
        </div>
        )}
        {addons.length > 0 && (
          <div className="hm-addons">
            <h3 className="hm-addons-title">Tambahan, bila perlu</h3>
            <div className="hm-addon-row">
              {addons.map(a => (
                <span key={a.slug} className="hm-addon-chip" title={a.description || undefined}>
                  {a.name} <b className="dg-num">+{formatRp(a.price)}</b>
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="hm-howpay">
          <p className="dg-eyebrow">Cara bayar</p>
          <ol>
            <li><span>1</span>Bayar lewat QRIS atau transfer, langsung dari editor.</li>
            <li><span>2</span>Kirim bukti bayar ke admin lewat WhatsApp.</li>
            <li><span>3</span>Masukkan kode aktivasi dari admin: undangan aktif, tanpa watermark.</li>
          </ol>
        </div>
        <div className="hm-price-foot">
          <Coupon coupon={coupon} setCoupon={setCoupon} />
          <a className="dg-link" target="_blank" rel="noopener noreferrer"
            href={waLink(`Halo, saya ingin dibantu membuat undangan digital${coupon ? ` (kode promo ${coupon.code})` : ''}`)}>
            Ingin dibantu admin? Chat WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}

const monthYear = ym => new Date(`${ym}-01T12:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })

// Real couples, published from backoffice → Testimoni with their consent: their
// photo (or their theme's cover) in an oval gilded frame, and their invitation
// when they allowed it and guests can still open it.
function Testimonials({ items }) {
  if (!items.length) return null
  const cover = id => THEMES.find(t => t.id === id)
  return (
    <section className="dg-band dg-dark hm-quotes" id="testimoni">
      <div className="dg-container">
        <div className="dg-head center">
          <p className="dg-eyebrow">Dari pasangan Vowvella</p>
          <h2 className="dg-h2">Kata mereka yang <em>sudah mengirim</em>.</h2>
        </div>
        <div className="hm-quote-grid" style={{ '--cols': `repeat(${Math.min(items.length, 3)}, minmax(0, 1fr))` }}>
          {items.map(t => {
            const th = cover(t.theme)
            const meta = [t.city, t.wedding_month && `menikah ${monthYear(t.wedding_month)}`].filter(Boolean)
            return (
              <figure key={t.id} className="hm-quote">
                {(t.photo || th) && (
                  <div className={`hm-quote-frame ${t.photo ? '' : 'cover'}`}>
                    {t.photo
                      ? <img src={t.photo.fallback} srcSet={t.photo.srcset || undefined} sizes="220px" alt={t.names} loading="lazy" />
                      : <img src={th.previewImage} alt="" loading="lazy" />}
                  </div>
                )}
                <blockquote>“{t.quote}”</blockquote>
                <figcaption>
                  <b>{t.names}</b>
                  {meta.length > 0 && <span>{meta.join(' · ')}</span>}
                  {t.theme_name && <span>tema {t.theme_name}</span>}
                  {t.invitation_url && (
                    <a href={t.invitation_url} target="_blank" rel="noopener" className="dg-link hm-quote-link">
                      Lihat undangan mereka {Icon.external}
                    </a>
                  )}
                </figcaption>
              </figure>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// The three newest articles; the section stays away until there is one.
function FromTheBlog() {
  const [articles, setArticles] = useState([])
  useEffect(() => {
    api.get('/blog/', { params: { limit: 3 } }).then(res => setArticles(res.data.results)).catch(() => {})
  }, [])
  if (!articles.length) return null
  return (
    <section className="dg-band paper" id="blog">
      <div className="dg-container">
        <div className="dg-head hm-head-row">
          <div className="hm-head-text">
            <p className="dg-eyebrow">Dari blog</p>
            <h2 className="dg-h2">Cerita, adat, dan <em>persiapan</em></h2>
          </div>
          <Link to="/blog" className="dg-link hm-all">Semua artikel</Link>
        </div>
        <div className="bl-grid">{articles.map(a => <ArticleCard key={a.slug} a={a} />)}</div>
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="dg-band paper" id="faq">
      <div className="dg-container hm-faq-grid">
        <div className="dg-head">
          <p className="dg-eyebrow">FAQ</p>
          <h2 className="dg-h2">Yang sering <em>ditanyakan</em>.</h2>
          <div className="hm-faq-ask">
            <p>Belum terjawab? Tanyakan saja ke admin lewat WhatsApp.</p>
            <a href={WA_HELP} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-wa-solid">{Icon.whatsapp}Tanya Admin</a>
          </div>
        </div>
        <div className="hm-faq">
          {FAQS.map((f, i) => (
            <div key={f.q} className="hm-faq-item">
              <h3>
                <button type="button" aria-expanded={open === i} aria-controls={`faq-${i}`} id={`faq-q-${i}`}
                  onClick={() => setOpen(o => (o === i ? -1 : i))}>
                  <span>{f.q}</span><span className="hm-faq-ic">{Icon.plus}</span>
                </button>
              </h3>
              <div id={`faq-${i}`} role="region" aria-labelledby={`faq-q-${i}`} hidden={open !== i}>
                <p>{f.a}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="dg-band dg-dark hm-closing">
      <div className="dg-container hm-closing-inner">
        <span className="dg-garland" aria-hidden="true" />
        <h2 className="dg-display">Hari kalian layak <em>dirayakan dengan indah</em>.</h2>
        <div className="hm-actions">
          <Link to="/register" className="dg-btn dg-btn-gold">Coba Gratis</Link>
          <Link to="/tema" className="dg-btn dg-btn-line">Lihat Semua Tema</Link>
        </div>
      </div>
    </section>
  )
}

export default function LandingPage() {
  const { plans, addons, testimonials } = useMarketing()
  useEffect(trackVisit, [])
  useHashScroll()
  return (
    <div className="dg hm">
      <SiteNav />
      <main>
        <Hero />
        <ThemePicker />
        <Story plans={plans} />
        <Moments addons={addons} />
        <Pricing plans={plans} addons={addons} />
        <Testimonials items={testimonials} />
        <FromTheBlog />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
      <StickyBar />
    </div>
  )
}
