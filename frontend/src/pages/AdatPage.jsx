import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { adatList } from '../themes/registry.js'
import { adatMeta, adatPath } from '../themes/seo.js'
import ThemePreview from '../themes/ThemePreview.jsx'
import { trackVisit } from '../utils/funnel.js'
import { usePageMeta } from './blog/blogShared.jsx'
import { SiteNav, SiteFooter, StickyBar } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_HELP } from '../brand/site.js'
import '../brand/brand.css'
import './ThemesGalleryPage.css'

const ADAT = adatList()

// /tema/adat/<id>: every theme of one adat (Lamming Zamrud and Pinisi Nila for
// Bugis), on the gallery's curtain. The page search engines should rank for
// "undangan pernikahan adat <name>"; the build writes its HTML for crawlers
// (scripts/marketing-pages.js) from the same wording (themes/seo.js).
export default function AdatPage() {
  const { adat: id } = useParams()
  const adat = ADAT.find(a => a.id === id)
  const meta = adat ? adatMeta(adat, adat.themes) : null
  usePageMeta(meta?.title || 'Tema tidak ditemukan · Vowvella', meta?.desc)
  useEffect(trackVisit, [])
  useEffect(() => { window.scrollTo(0, 0) }, [id])

  if (!adat) {
    return (
      <div className="dg tg-page">
        <SiteNav />
        <div className="dg-container tg-empty">
          <p>Belum ada tema untuk adat ini.</p>
          <Link to="/tema" className="dg-btn dg-btn-ink">Lihat semua tema</Link>
        </div>
        <SiteFooter />
      </div>
    )
  }

  const others = ADAT.filter(a => a.id !== adat.id)
  return (
    <div className="dg tg-page">
      <SiteNav />
      <header className="tg-header dg-dark">
        <div className="dg-container tg-header-inner">
          <nav className="tg-crumbs" aria-label="Lokasi halaman">
            <Link to="/tema">Galeri tema</Link><span aria-hidden="true">/</span>
            <span>Pesona Nusantara</span><span aria-hidden="true">/</span>
            <span aria-current="page">Adat {adat.label}</span>
          </nav>
          <h1 className="dg-display">Undangan pernikahan <em>adat {adat.label}</em></h1>
          <p className="dg-lead">{meta.intro}</p>
        </div>
      </header>

      <main className="dg-container tg-main">
        <div className="tg-grid">
          {adat.themes.map((t, i) => (
            <article className="lp-theme-card" key={t.id}>
              <Link to={`/tema/${t.id}`} className="tg-card-link" aria-label={`Lihat tema ${t.name}`}>
                <ThemePreview theme={t} loop eager={i < 2 ? 'high' : i < 4} />
              </Link>
              <div className="tg-card-body">
                <h2><Link to={`/tema/${t.id}`}>{t.name}</Link></h2>
                <p className="tg-card-desc">{t.desc}</p>
                <Link to={`/tema/${t.id}`} className="dg-link">Coba demonya</Link>
              </div>
            </article>
          ))}
        </div>

        {others.length > 0 && (
          <nav className="tg-adat-others" aria-label="Adat lainnya">
            <h2 className="dg-h3">Adat <em>lainnya</em></h2>
            <div className="tg-adat-row">
              {others.map(a => (
                <Link key={a.id} to={adatPath(a.id)} className="dg-chip">{a.label} <span className="count">{a.themes.length}</span></Link>
              ))}
            </div>
          </nav>
        )}
      </main>

      <section className="dg-band paper tg-cta">
        <div className="dg-container tg-cta-inner">
          <h2 className="dg-h2">Coba <em>gratis</em> dulu.</h2>
          <p className="dg-lead">Isi nama, acara, dan foto, lalu lihat undangannya langsung. Bayar hanya saat siap dibagikan.</p>
          <div className="tg-cta-actions">
            <Link to="/register" className="dg-btn dg-btn-ink">Buat Undangan {Icon.arrow}</Link>
            <a href={WA_HELP} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-wa-solid">{Icon.whatsapp} Tanya Admin</a>
          </div>
        </div>
      </section>
      <SiteFooter />
      <StickyBar />
    </div>
  )
}
