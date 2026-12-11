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
  const frame = useRef(null)
  const postNames = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: NAMES, ...names }, window.location.origin)
  }, [names])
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
  // Other themes: same category first, then the rest; four at most.
  const others = CATALOG.filter(t => t.id !== theme.id && t.status !== 'coming')
    .sort((a, b) => (b.category === theme.category) - (a.category === theme.category))
    .slice(0, 4)
  const use = { to: useHref, label: 'Pakai tema ini' }

  return (
    <div className="dg td-page">
      <SiteNav />
      <main className="td-stage dg-dark">
        <div className="dg-container td-main">
          <div className="td-phone dg-phone">
            {demoUrl ? (
              <iframe ref={frame} key={demoUrl} src={demoUrl} title={`Demo tema ${theme.name}`} />
            ) : (
              <img src={theme.previewImage} alt={`Pratinjau tema ${theme.name}`} />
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
                <p className="td-note">Nama kalian langsung tampil di demo. Tidak disimpan di mana pun sampai kalian membuat undangan.</p>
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

      {others.length > 0 && (
        <section className="dg-band td-others">
          <div className="dg-container">
            <div className="td-others-head">
              <h2 className="dg-h3">Tema lainnya</h2>
              <Link to="/tema" className="dg-link">Semua tema</Link>
            </div>
            <div className="td-others-row">
              {others.map(t => (
                <Link key={t.id} to={`/tema/${t.id}`} className="td-other">
                  <img src={t.previewImage} alt="" loading="lazy" />
                  <span>{t.name}</span>
                  <small>{t.category}</small>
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
