import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { catalogThemes, getAdat } from '../themes/registry.js'
import { adatPath, themeMeta } from '../themes/seo.js'
import { usePageMeta } from './blog/blogShared.jsx'
import { variantOptions, variantSummary } from '../copy/copy.js'
import { chosenNames, rememberNames, rememberTheme } from '../utils/themeChoice.js'
import { NAMES, READY } from '../utils/previewChannel.js'
import { useSession } from '../api/session.js'
import { trackVisit } from '../utils/funnel.js'
import { SiteNav, SiteFooter, StickyBar } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import '../brand/brand.css'
import './ThemeDetailPage.css'

const CATALOG = catalogThemes()

// One theme: its live demo in a phone frame, with the visitor's own names tried
// on (posted to the demo, which only listens to its own parent), the copy-variant
// toggle (the server honours ?variant= on demo invitations only) with what it
// changes, and "Pakai tema ini", which carries the theme and names into the
// try-first wizard.
export default function ThemeDetailPage() {
  const { id } = useParams()
  const theme = CATALOG.find(t => t.id === id)
  const [variant, setVariant] = useState('islam')
  const session = useSession()
  const [names, setNames] = useState(chosenNames)
  const [guest, setGuest] = useState('')
  const [replay, setReplay] = useState(0)
  const frame = useRef(null)
  const postNames = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: NAMES, ...names, guest }, window.location.origin)
  }, [names, guest])
  useEffect(postNames, [postNames])
  // The demo says when it's listening (again after a variant reload).
  useEffect(() => {
    const onMsg = e => { if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === READY) postNames() }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [postNames])
  const setName = (k, v) => setNames(n => { const next = { ...n, [k]: v }; rememberNames(next.bride, next.groom); return next })
  const adat = theme?.adat ? getAdat(theme.adat) : null
  const meta = theme ? themeMeta(theme, adat) : null
  usePageMeta(meta?.title || 'Tema tidak ditemukan · Vowvella', meta?.desc)
  useEffect(trackVisit, [])
  useEffect(() => { window.scrollTo(0, 0) }, [id])

  if (!theme) {
    return (
      <div className="dg td-page">
        <SiteNav />
        <div className="dg-container td-missing">
          <h1 className="dg-h2">Tema tidak ditemukan</h1>
          <Link to="/tema" className="dg-btn dg-btn-ink">Lihat semua tema</Link>
        </div>
      </div>
    )
  }

  const live = theme.status !== 'coming' && theme.demo
  const useHref = `${session ? '/onboarding' : '/register'}?theme=${theme.id}&variant=${variant}`
  const demoUrl = live ? `/${theme.demo}?variant=${variant}` : null
  // Tema serumpun: the same adat first, then the same category; four at most.
  const kin = t => (theme.adat && t.adat === theme.adat ? 2 : 0) + (t.category === theme.category ? 1 : 0)
  const others = CATALOG.filter(t => t.id !== theme.id && t.status !== 'coming')
    .sort((a, b) => kin(b) - kin(a))
    .slice(0, 4)
  const use = { to: useHref, label: 'Pakai tema ini' }

  return (
    <div className="dg td-page">
      <SiteNav />
      <main className="td-stage dg-dark">
        <div className="dg-container td-main">
          <div className="td-phone dg-phone">
            {demoUrl ? (
              <iframe ref={frame} key={`${demoUrl}#${replay}`} src={demoUrl} title={`Demo tema ${theme.name}`} />
            ) : (
              <img src={theme.previewImage} alt={`Pratinjau tema ${theme.name}`} />
            )}
            {demoUrl && (
              <button type="button" className="td-replay" onClick={() => setReplay(n => n + 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></svg>
                Putar pembukaan
              </button>
            )}
          </div>

          <div className="td-info">
            <Link to="/tema" className="td-back">{Icon.back} Galeri tema</Link>
            <p className="dg-eyebrow">
              {theme.category}
              {adat && <> · <Link to={adatPath(adat.id)} className="td-adat">Adat {adat.label}</Link></>}
            </p>
            <h1 className="dg-display">{theme.name}</h1>
            <p className="td-desc">{theme.desc}</p>
            <div className="td-swatches" aria-label="Warna tema">
              {theme.colors.map(c => <span key={c} style={{ background: c }} />)}
            </div>

            {live && (
              <fieldset className="td-try">
                <legend>Coba dengan nama kalian</legend>
                <div className="td-try-row">
                  <label><span>Mempelai wanita</span>
                    <input className="dg-input" value={names.bride} maxLength={40} placeholder="Andini" autoComplete="off" onChange={e => setName('bride', e.target.value)} /></label>
                  <span className="td-amp" aria-hidden="true">&amp;</span>
                  <label><span>Mempelai pria</span>
                    <input className="dg-input" value={names.groom} maxLength={40} placeholder="Bagus" autoComplete="off" onChange={e => setName('groom', e.target.value)} /></label>
                </div>
                <label className="td-guest"><span>Nama tamu di sampul</span>
                  <input className="dg-input" value={guest} maxLength={60} placeholder="Bapak Ahmad Fauzi" autoComplete="off" onChange={e => setGuest(e.target.value)} /></label>
                <p className="td-note">Nama kalian dan tamu langsung tampil di demo. Tidak disimpan di mana pun sampai kalian membuat undangan.</p>
              </fieldset>
            )}

            {live && (
              <fieldset className="td-variants">
                <legend>Lihat dengan teks</legend>
                <div className="td-variant-row">
                  {variantOptions().map(v => (
                    <button key={v.id} type="button" aria-pressed={variant === v.id} className="dg-chip" onClick={() => setVariant(v.id)}>
                      {v.label}
                    </button>
                  ))}
                </div>
                <VariantSummary key={variant} variant={variant} />
                <p className="td-note">Kalian bisa mengubahnya kapan saja, kata per kata.</p>
              </fieldset>
            )}

            <div className="td-actions">
              {live ? (
                <>
                  <Link to={useHref} className="dg-btn dg-btn-gold" onClick={() => rememberTheme(theme.id)}>Pakai tema ini</Link>
                  <a href={`${demoUrl}&from=tema`} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-line">Buka demo layar penuh {Icon.external}</a>
                </>
              ) : (
                <span className="td-soon">Segera hadir</span>
              )}
            </div>
            <ul className="td-included">
              <li>{Icon.check}Nama setiap tamu di sampul</li>
              <li>{Icon.check}RSVP, peta, amplop digital, dan ucapan</li>
              <li>{Icon.check}Gratis dicoba, ganti tema kapan saja</li>
            </ul>
          </div>
        </div>
      </main>

      <Inside theme={theme} adat={adat} />

      {others.length > 0 && (
        <section className="dg-band td-others">
          <div className="dg-container">
            <div className="td-others-head">
              <h2 className="dg-h3">{adat && others.some(t => t.adat === adat.id) ? 'Tema serumpun' : 'Tema lainnya'}</h2>
              <Link to="/tema" className="dg-link">Semua tema</Link>
            </div>
            <div className="td-others-row">
              {others.map(t => (
                <Link key={t.id} to={`/tema/${t.id}`} className="td-other">
                  <img src={t.previewImage} alt="" loading="lazy" />
                  <span>{t.name}</span>
                  <small>{t.adat === theme.adat && adat ? `Adat ${adat.label}` : t.category}</small>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <SiteFooter />
      {live && <StickyBar primary={use} secondary={{ to: '/tema', label: 'Tema lain' }} />}
    </div>
  )
}

// What the chosen text style changes, from the same copy the invitation uses.
function VariantSummary({ variant }) {
  const v = variantSummary(variant)
  return (
    <dl className="td-sum">
      <div><dt>Salam pembuka</dt><dd>{v.greeting}</dd></div>
      {v.verse && <div><dt>Ayat atau kutipan</dt><dd>{v.verse}</dd></div>}
      {v.events.length > 0 && <div><dt>Acara</dt><dd>{v.events.join(' · ')}</dd></div>}
    </dl>
  )
}

// What the theme holds and how it moves, from the pack itself (registry features).
const OPENING = {
  curtain: ['Tirai pembuka', 'Tamu menyibak tirai lukisan untuk membuka undangan.'],
  gate: ['Gerbang pembuka', 'Dua sisi gerbang bergeser membuka jalan ke sampul.'],
  doors: ['Pintu pembuka', 'Dua daun pintu berayun terbuka, segel di tengahnya.'],
}
const EXIT = {
  part: 'Saat digulir, lukisan sampul membelah ke dua sisi.',
  curtain: 'Saat digulir, sampul tersibak seperti tirai.',
  bloom: 'Saat digulir, sampul mekar lalu memudar.',
  doors: 'Saat digulir, sampul terbuka seperti pintu.',
  gate: 'Saat digulir, sampul bergeser seperti gerbang.',
}
const SIGNATURE = {
  drift: 'kelopak dan daun melayang pelan',
  sway: 'ranting dan untaian bergoyang',
  shimmer: 'kilau emas menyapu ornamen',
  breathe: 'ornamen bernapas, membesar-mengecil halus',
}

function Inside({ theme, adat }) {
  const f = theme.features || {}
  const items = [
    f.opening && OPENING[f.opening],
    ['Sampul berlukis', 'Lukisan utuh dengan nama kalian dan nama setiap tamu.'],
    f.figures && ['Mempelai bergambar', f.hijab ? 'Lukisan pasangan, juga versi berhijab, tampil sampai foto kalian diunggah.' : 'Lukisan pasangan tampil sampai foto kalian diunggah.'],
    f.attire && ['Busana adat', `Hiasan kepala dan busana${adat ? ` adat ${adat.label}` : ''} sebagai lukisan tersendiri.`],
    f.interlude && ['Lukisan tengah halaman', 'Satu lukisan lagi di belakang hitung mundur.'],
    f.closing && ['Penutup malam', 'Pemandangan sampul di malam hari, di bagian penutup.'],
  ].filter(Boolean)
  const moves = (f.signature || []).map(k => SIGNATURE[k]).filter(Boolean)
  return (
    <section className="dg-band td-inside" aria-labelledby="td-inside-h">
      <div className="dg-container td-inside-grid">
        <div>
          <h2 id="td-inside-h" className="dg-h3">Yang ada di <em>tema ini</em></h2>
          <ul className="td-inside-list">
            {items.map(([title, text], i) => (
              <li key={title} style={{ '--i': i }}><b>{title}</b><span>{text}</span></li>
            ))}
          </ul>
        </div>
        {(f.exit || moves.length > 0) && (
          <div className="td-motion">
            <h2 className="dg-h3">Gerak <em>tema</em></h2>
            {f.exit && <p>{EXIT[f.exit]}</p>}
            {moves.length > 0 && <p>Sepanjang halaman, {moves.join(' dan ')}.</p>}
            <p className="td-motion-note">Pengaturan &ldquo;kurangi gerakan&rdquo; di ponsel tamu menghentikan semua gerak.</p>
          </div>
        )}
      </div>
    </section>
  )
}
