import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client.js'
import { normaliseCode, priceWith, voucherLabel } from '../utils/vouchers.js'
import { selectableThemes } from '../themes/registry.js'
import { variantOptions } from '../copy/copy.js'
import { trackVisit } from '../utils/funnel.js'
import { rememberTheme } from '../utils/themeChoice.js'
import { useSession } from '../api/session.js'
import { SiteNav, SiteFooter, StickyBar, useHashScroll } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_DISPLAY, WA_HELP, waLink } from '../brand/site.js'
import { DEFAULT_ADDONS, DEFAULT_PLANS, formatRp } from '../brand/plans.js'
import { ArticleCard } from './blog/blogShared.jsx'
import './blog/Blog.css'
import '../brand/brand.css'
import './Home.css'
import shotLive from '../brand/shots/editor-live.webp'
import shotThemes from '../brand/shots/editor-themes.webp'
import shotPhoneEdit from '../brand/shots/phone-edit.webp'
import shotPhonePreview from '../brand/shots/phone-preview.webp'
import shotCover from '../brand/shots/product-cover.webp'
import shotGift from '../brand/shots/product-gift.webp'
import shotGuests from '../brand/shots/product-guests.webp'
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
const VARIANTS = variantOptions()

// Hero fan: these three when they exist (a dark lacquer centre between two
// light papers reads best), else the first three themes with a cover.
const HERO_PREFERRED = ['sunda', 'minang', 'navy']
const HERO = (() => {
  const picked = HERO_PREFERRED.map(id => THEMES.find(t => t.id === id)).filter(Boolean)
  return picked.length === 3 ? picked : THEMES.slice(0, 3)
})()

const joinId = list => list.length > 1 ? `${list.slice(0, -1).join(', ')} dan ${list.at(-1)}` : (list[0] || '')

const GROUPS = [
  {
    who: 'Untuk tamu', title: 'Dibuka, lalu dikenang', shot: shotCover,
    alt: 'Sampul undangan dengan nama tamu: Kepada Yth. Bapak Ahmad Fauzi',
    items: ['Nama tamu tampil di sampul undangan', 'Tautan web biasa, bukan file APK', 'Peta lokasi dan "Simpan ke Kalender"'],
  },
  {
    who: 'Untuk kalian', title: 'Tahu siapa yang datang', shot: shotGuests,
    alt: 'Daftar tamu: berapa yang sudah dikirimi, membuka undangan, dan RSVP',
    items: ['RSVP dan jumlah tamu langsung masuk', 'Kirim ke daftar tamu lewat WhatsApp', 'Lihat siapa yang sudah membuka undangan'],
  },
  {
    who: 'Untuk keluarga', title: 'Doa dan hadiah, tersimpan rapi', shot: shotGift,
    alt: 'Amplop digital di undangan: rekening dengan tombol Salin Nomor',
    items: ['Amplop digital, salin rekening sekali tap', 'Dinding ucapan yang bisa kalian saring', `Teks ${joinId(VARIANTS.map(v => v.label))}`],
  },
]

const STEPS = [
  { key: 'isi', title: 'Pilih tema, isi data', desc: 'Nama mempelai, acara, foto, dan rekening amplop. Pratinjaunya tampil langsung saat kalian mengisi.' },
  { key: 'aktif', title: 'Aktifkan', desc: 'Coba gratis dulu. Bayar sekali saat sudah yakin, tanpa biaya bulanan.' },
  { key: 'kirim', title: 'Kirim ke tamu', desc: 'Masukkan daftar tamu, lalu kirim tautan pribadi satu per satu lewat WhatsApp.' },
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

// The ribbon divider, a plum ribbon held by a wax seal with the V pressed in.
function Ribbon() {
  const ref = useReveal()
  return <span ref={ref} className="hm-ribbon" aria-hidden="true"><i>V</i></span>
}

// Real screenshots of the editor (scripts/capture-landing.mjs, never drawn), in a
// gilded frame.
function Shot({ src, alt, width = 1600, height = 1000 }) {
  const ref = useReveal()
  return (
    <figure ref={ref} className="hm-shot">
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
    </figure>
  )
}

function Phones() {
  const ref = useReveal()
  return (
    <div ref={ref} className="hm-plinth">
      <div className="dg-phone hm-plinth-p1"><img src={shotPhoneEdit} alt="Editor di ponsel: memilih tema" width="560" height="1212" loading="lazy" /></div>
      <div className="dg-phone hm-plinth-p2"><img src={shotPhonePreview} alt="Pratinjau undangan layar penuh di ponsel" width="560" height="1212" loading="lazy" /></div>
    </div>
  )
}

const WHY = [
  {
    key: 'live', eyebrow: 'Editor',
    title: <>Isi sekali, <em>lihat hasilnya saat itu juga</em>.</>,
    text: 'Setiap ketikan langsung tampil di pratinjau di sebelahnya, persis seperti yang nanti dibuka tamu. Nama, teks, dan tema tersimpan sendiri begitu kalian berhenti mengetik.',
    points: ['Pratinjau di samping formulir', 'Tersimpan otomatis, lanjutkan kapan saja', 'Coba gratis sampai yakin'],
    media: <Shot src={shotLive} alt="Editor Vowvella: formulir mempelai di kiri, pratinjau undangan di kanan" />,
  },
  {
    key: 'phone', eyebrow: 'Dari ponsel',
    title: <>Bisa selesai <em>dari ponsel</em>.</>,
    text: 'Ketuk Edit untuk mengisi, Pratinjau untuk melihatnya layar penuh. Cocok diisi sambil berembuk dengan keluarga, tanpa harus membuka laptop.',
    points: ['Langkah demi langkah, dengan tanda yang sudah terisi', 'Foto dan musik diunggah langsung dari galeri'],
    media: <Phones />,
  },
  {
    key: 'themes', eyebrow: 'Tema berlukis',
    title: <>Ganti tema kapan saja, <em>datanya tetap</em>.</>,
    text: `${COUNT} tema dilukis khusus untuk Vowvella, dari ${joinId(CATEGORIES)}. Nama kalian sudah tampil di setiap sampul, dan setiap tema bergerak saat tamu menggulir.`,
    points: ['Pilih dari sampul yang sudah berisi nama kalian', 'Data, foto, dan daftar tamu tetap utuh'],
    media: <Shot src={shotThemes} alt="Memilih tema di editor: sampul setiap tema berisi nama mempelai" />,
  },
]

// "Kenapa Vowvella": past the night window of the hero, the ivory salon. The real
// editor, shown as it is.
function Why() {
  return (
    <section className="hm-why" id="kenapa">
      <div className="hm-salon">
        <div className="dg-container">
          <div className="dg-head hm-salon-head">
            <p className="dg-eyebrow">Kenapa Vowvella</p>
            <h2 className="dg-h2">Butik undangan, <em>bukan pabrik template</em>.</h2>
            <p className="dg-lead">
              Setiap tema dilukis, dan editornya dibuat supaya menyiapkan undangan terasa tenang. Ini tampilannya,
              apa adanya.
            </p>
          </div>
        </div>
      </div>
      <div className="hm-why-rows dg-container">
        <Ribbon />
        {WHY.map((w, i) => (
          <article key={w.key} className={`hm-why-row ${i % 2 ? 'flip' : ''} ${w.key === 'phone' ? 'phones' : ''}`}>
            <div className="hm-why-media">{w.media}</div>
            <div className="hm-why-text">
              <p className="dg-eyebrow">{w.eyebrow}</p>
              <h3 className="dg-h3">{w.title}</h3>
              <p>{w.text}</p>
              <ul>{w.points.map(p => <li key={p}>{Icon.check}<span>{p}</span></li>)}</ul>
            </div>
          </article>
        ))}
        <div className="hm-why-cta">
          <Link to="/register" className="dg-btn dg-btn-ink">Coba Editornya Gratis {Icon.arrow}</Link>
        </div>
      </div>
    </section>
  )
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

function Hero() {
  const [center, ...sides] = [HERO[1], HERO[0], HERO[2]]
  return (
    <section className="hm-hero dg-dark">
      <div className="dg-container hm-hero-grid">
        <div className="hm-hero-copy">
          <p className="dg-eyebrow">Undangan pernikahan digital</p>
          <h1 className="dg-display">Undangan berlukis, dengan <em>nama setiap tamu</em> di sampulnya.</h1>
          <p className="dg-lead">
            {COUNT} tema berlukis, dari {joinId(CATEGORIES)}. RSVP, peta, amplop digital, dan
            dinding ucapan sudah termasuk. Kirim satu tautan lewat WhatsApp.
          </p>
          <div className="hm-actions">
            <a href="#tema" className="dg-btn dg-btn-gold">Pilih Tema {Icon.arrow}</a>
            <Link to="/register" className="dg-btn dg-btn-line">Coba Gratis</Link>
          </div>
          <dl className="hm-proof">
            <div><dt className="dg-num">{COUNT}</dt><dd>tema berlukis</dd></div>
            <div><dt className="dg-num">{VARIANTS.length}</dt><dd>gaya teks: {VARIANTS.map(v => v.label).join(', ')}</dd></div>
            <div><dt className="dg-num">Rp0</dt><dd>untuk mencoba</dd></div>
          </dl>
        </div>
        <div className="hm-fan" aria-hidden="true">
          {sides[0] && <div className="dg-phone hm-p hm-p1"><img src={sides[0].previewImage} alt="" /></div>}
          {center && <div className="dg-phone hm-p hm-p2"><img src={center.previewImage} alt="" fetchpriority="high" /></div>}
          {sides[1] && <div className="dg-phone hm-p hm-p3"><img src={sides[1].previewImage} alt="" /></div>}
          <div className="hm-note hm-note1"><small>Kepada Yth.</small><b>Nama tamu kalian</b><small>tampil otomatis di sampul</small></div>
          <div className="hm-note hm-note2"><b><span className="hm-dot" />Hadir · 2 orang</b><small>RSVP langsung masuk ke dashboard</small></div>
        </div>
      </div>
    </section>
  )
}

function ThemePicker() {
  const session = useSession()
  const [cat, setCat] = useState(CATEGORIES[0])
  const list = useMemo(() => THEMES.filter(t => t.category === cat), [cat])
  const [id, setId] = useState(list[0]?.id)
  const theme = THEMES.find(t => t.id === id) || list[0]
  if (!theme) return null
  const useHref = `${session ? '/onboarding' : '/register'}?theme=${theme.id}`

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

        <div className="hm-stage dg-dark">
          <div className="dg-phone hm-stage-phone">
            <img key={theme.id} src={theme.previewImage} alt={`Sampul tema ${theme.name}`} className="hm-fade" />
          </div>
          <div className="hm-stage-info">
            <div className="hm-tabs" role="group" aria-label="Kategori tema">
              {CATEGORIES.map(c => (
                <button key={c} type="button" className="dg-chip" aria-pressed={c === cat}
                  onClick={() => { setCat(c); setId(THEMES.find(t => t.category === c)?.id) }}>
                  {c} <span className="count">{THEMES.filter(t => t.category === c).length}</span>
                </button>
              ))}
            </div>
            <h3 className="hm-stage-name">{theme.name}</h3>
            <p className="hm-stage-desc">{theme.desc}</p>
            <div className="hm-swatches" aria-label="Warna tema">
              {theme.colors.map(c => <span key={c} style={{ background: c }} />)}
            </div>
            <div className="hm-actions">
              <Link to={useHref} className="dg-btn dg-btn-gold" onClick={() => rememberTheme(theme.id)}>Pakai Tema Ini</Link>
              <Link to={`/tema/${theme.id}`} className="dg-btn dg-btn-line">Coba Demo</Link>
            </div>
            <div className="hm-thumbs" role="group" aria-label={`Tema ${cat}`}>
              {list.map(t => (
                <button key={t.id} type="button" aria-pressed={t.id === theme.id} aria-label={t.name} onClick={() => setId(t.id)}>
                  <img src={t.previewImage} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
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

function Features() {
  return (
    <section className="dg-band" id="fitur">
      <div className="dg-container">
        <div className="dg-head">
          <p className="dg-eyebrow">Semua dalam satu tautan</p>
          <h2 className="dg-h2">Tamu merasa diundang <em>secara pribadi</em>.</h2>
        </div>
        <div className="hm-groups">
          {GROUPS.map(g => (
            <div className="hm-group" key={g.who}>
              <Vitrine src={g.shot} alt={g.alt} />
              <p className="hm-who">{g.who}</p>
              <h3 className="dg-h3">{g.title}</h3>
              <ul>{g.items.map(i => <li key={i}>{Icon.check}<span>{i}</span></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// The day itself: one QR card on the tables, two keepsakes, both add-ons (their
// prices from the live add-ons).
function Moments({ addons }) {
  const ref = useReveal()
  const kamera = addons.filter(a => a.slug.startsWith('kamera-tamu'))
  const from = kamera.length ? Math.min(...kamera.map(a => a.price)) : null
  const booth = addons.find(a => a.slug === 'photobooth')
  return (
    <section className="dg-band dg-dark hm-moments" id="photobooth">
      <div className="dg-container">
        <div className="dg-head center">
          <span className="dg-garland" aria-hidden="true" />
          <p className="dg-eyebrow">Di hari-H</p>
          <h2 className="dg-h2">Satu QR di meja, <em>dua kenangan</em>.</h2>
          <p className="dg-lead">Letakkan kartu QR di meja tamu. Tamu memotret untuk story mereka, dan untuk album kalian.</p>
        </div>
        <div className="hm-moments-grid" ref={ref}>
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
          <article className="hm-moment">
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
          </article>
        </div>
      </div>
    </section>
  )
}

function Steps({ plans }) {
  const media = {
    isi: <Vitrine short src={shotEdit} alt="Editor di ponsel: memilih tema, nama kalian sudah di setiap sampul" />,
    aktif: <PriceTicket plans={plans} />,
    kirim: <Vitrine short src={shotSend} alt="Antrean kirim: pesan untuk tamu berikutnya dan tombol Kirim via WhatsApp" />,
  }
  return (
    <section className="dg-band paper" id="cara-kerja">
      <div className="dg-container">
        <div className="dg-head">
          <p className="dg-eyebrow">Cara kerja</p>
          <h2 className="dg-h2">Buat sendiri dalam <em>tiga langkah</em>.</h2>
        </div>
        <ol className="hm-steps">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <span className="hm-seal" aria-hidden="true"><i>{i + 1}</i></span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              {media[s.key]}
            </li>
          ))}
        </ol>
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
        {addons.length > 0 && (
          <div className="hm-addons">
            <h3 className="hm-addons-title">Tambahan, bila perlu</h3>
            <div className="hm-addon-grid">
              {addons.map(a => (
                <div key={a.slug} className="hm-addon">
                  <div className="hm-addon-top"><span className="hm-addon-name">{a.name}</span><span className="dg-num hm-addon-price">+{formatRp(a.price)}</span></div>
                  {a.description && <p>{a.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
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
          <Link to="/register" className="dg-btn dg-btn-gold">Buat Undangan Gratis</Link>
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
        <Why />
        <Features />
        <Moments addons={addons} />
        <Steps plans={plans} />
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
