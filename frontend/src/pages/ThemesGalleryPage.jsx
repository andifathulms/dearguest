import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { adatList, catalogThemes, selectableThemes } from '../themes/registry.js'
import { adatPath } from '../themes/seo.js'
import ThemePreview from '../themes/ThemePreview.jsx'
import { trackVisit } from '../utils/funnel.js'
import { SiteNav, SiteFooter, StickyBar } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_HELP } from '../brand/site.js'
import '../brand/brand.css'
import './ThemesGalleryPage.css'

const CATALOG = catalogThemes()
const ADAT = adatList()
const THEME_COUNT = selectableThemes().length

// Filters come from the registry, so new packs and categories appear by
// themselves: "Cinematic" when that collection is listed, then each category in
// first-seen order. Mood (light / dark paper) is read from each card's colour.
const CATEGORIES = [
  'Semua',
  ...(CATALOG.some(t => t.collection === 'cinematic') ? ['Cinematic'] : []),
  ...new Set(CATALOG.map(t => t.category)),
]
const matchCat = (t, cat) =>
  cat === 'Semua' ? true : cat === 'Cinematic' ? t.collection === 'cinematic' : t.category === cat

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return 1
  const n = parseInt(m[1], 16)
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}
const moodOf = t => (luminance(t.card?.bg) < 0.45 ? 'Gelap' : 'Terang')
const MOODS = ['Semua suasana', ...['Terang', 'Gelap'].filter(m => CATALOG.some(t => moodOf(t) === m))]
const ADAT_BY_ID = Object.fromEntries(ADAT.map(a => [a.id, a]))
const REGIONS = [...new Set(ADAT.map(a => a.region).filter(Boolean))]

// Search reads the name, category, adat, region and description, accents and case ignored.
const fold = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const haystack = t => fold([t.name, t.category, t.desc, ADAT_BY_ID[t.adat]?.label, ADAT_BY_ID[t.adat]?.region].join(' '))
const matches = (t, q) => fold(q).split(/\s+/).filter(Boolean).every(w => haystack(t).includes(w))

// The shortlist: themes a couple marks while browsing, kept on this device.
const SHORT_KEY = 'vv:shortlist'
const readShort = () => { try { return JSON.parse(localStorage.getItem(SHORT_KEY) || '[]').filter(id => CATALOG.some(t => t.id === id)) } catch { return [] } }
function useShortlist() {
  const [ids, setIds] = useState(readShort)
  const save = next => { setIds(next); try { localStorage.setItem(SHORT_KEY, JSON.stringify(next)) } catch { /* private mode */ } }
  return {
    ids,
    has: id => ids.includes(id),
    toggle: id => save(ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id].slice(-6)),
    clear: () => save([]),
  }
}

export default function ThemesGalleryPage() {
  const [category, setCategory] = useState('Semua')
  const [mood, setMood] = useState(MOODS[0])
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('')
  const short = useShortlist()
  useEffect(trackVisit, [])
  const nusantara = category === 'Pesona Nusantara'
  const list = useMemo(() => CATALOG.filter(t => matchCat(t, category)
    && (mood === MOODS[0] || moodOf(t) === mood)
    && (!nusantara || !region || ADAT_BY_ID[t.adat]?.region === region)
    && (!query.trim() || matches(t, query))), [category, mood, region, query, nusantara])
  const reset = () => { setCategory('Semua'); setMood(MOODS[0]); setRegion(''); setQuery('') }
  const regionAdat = ADAT.filter(a => !region || a.region === region)

  return (
    <div className="dg tg-page">
      <SiteNav />
      <header className="tg-header dg-dark">
        <div className="dg-container tg-header-inner">
          <p className="dg-eyebrow">Galeri tema</p>
          <h1 className="dg-display">{THEME_COUNT} tema <em>berlukis</em></h1>
          <p className="dg-lead">
            Setiap sampul ditampilkan utuh, persis seperti yang dibuka tamu. Arahkan kursor (atau gulir di
            ponsel) untuk melihatnya bergerak, lalu buka tema untuk mencoba demonya.
          </p>
        </div>
      </header>

      <div className="tg-filter-wrap">
        <div className="dg-container tg-filter">
          <label className="tg-search">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
            <input type="search" aria-label="Cari tema" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari: bali, emas, bunga…" />
          </label>
          <div className="tg-filter-group" role="group" aria-label="Kategori">
            {CATEGORIES.map(cat => (
              <button key={cat} type="button" className="dg-chip" aria-pressed={category === cat} onClick={() => setCategory(cat)}>
                {cat} <span className="count">{CATALOG.filter(t => matchCat(t, cat)).length}</span>
              </button>
            ))}
          </div>
          {MOODS.length > 2 && (
            <div className="tg-filter-group" role="group" aria-label="Suasana">
              {MOODS.map(m => (
                <button key={m} type="button" className="dg-chip" aria-pressed={mood === m} onClick={() => setMood(m)}>{m}</button>
              ))}
            </div>
          )}
        </div>
        {/* Pesona Nusantara: narrow by region here; each adat is a page of its own (/tema/adat/<id>) */}
        {nusantara && REGIONS.length > 1 && (
          <div className="dg-container tg-adat" role="group" aria-label="Daerah">
            <span>Daerah</span>
            <button type="button" className="dg-chip" aria-pressed={!region} onClick={() => setRegion('')}>Semua</button>
            {REGIONS.map(r => (
              <button key={r} type="button" className="dg-chip" aria-pressed={region === r} onClick={() => setRegion(region === r ? '' : r)}>{r}</button>
            ))}
          </div>
        )}
        {nusantara && regionAdat.length > 0 && (
          <nav className="dg-container tg-adat" aria-label="Tema per adat">
            <span>Per adat</span>
            {regionAdat.map(a => (
              <Link key={a.id} to={adatPath(a.id)} className="dg-chip">{a.label} <span className="count">{a.themes.length}</span></Link>
            ))}
          </nav>
        )}
      </div>

      <main className="dg-container tg-main">
        <p className="tg-count" aria-live="polite">
          {list.length === CATALOG.length ? `${list.length} tema` : `${list.length} dari ${CATALOG.length} tema`}
          {query.trim() && <> untuk “{query.trim()}”</>}
        </p>
        {list.length === 0 ? (
          <div className="tg-empty">
            <p>{query.trim() ? `Belum ada tema yang cocok dengan “${query.trim()}”.` : 'Belum ada tema dengan pilihan ini.'}</p>
            <button type="button" className="dg-btn dg-btn-line" onClick={reset}>Tampilkan semua</button>
          </div>
        ) : (
          <div className="tg-grid">
            {list.map((t, i) => {
              const soon = t.status === 'coming' || !t.demo
              return (
                <article className="lp-theme-card" key={t.id}>
                  <button type="button" className="tg-keep" aria-pressed={short.has(t.id)} onClick={() => short.toggle(t.id)}
                    aria-label={short.has(t.id) ? `Hapus ${t.name} dari pilihan` : `Simpan ${t.name} ke pilihan`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5Z" /></svg>
                  </button>
                  <Link to={`/tema/${t.id}`} className="tg-card-link" aria-label={`Lihat tema ${t.name}`}>
                    <ThemePreview theme={t} loop badge={soon ? 'Segera hadir' : undefined} eager={i < 2 ? 'high' : i < 4} />
                  </Link>
                  <div className="tg-card-body">
                    <h2><Link to={`/tema/${t.id}`}>{t.name}</Link></h2>
                    <p>{t.adat ? `Adat ${ADAT.find(a => a.id === t.adat)?.label}` : t.category} · {moodOf(t)}</p>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      <section className="dg-band paper tg-cta">
        <div className="dg-container tg-cta-inner">
          <h2 className="dg-h2">Sudah menemukan <em>yang cocok</em>?</h2>
          <p className="dg-lead">Buat undangannya sekarang, gratis untuk dicoba. Tema bisa diganti kapan saja.</p>
          <div className="tg-cta-actions">
            <Link to="/register" className="dg-btn dg-btn-ink">Buat Undangan {Icon.arrow}</Link>
            <a href={WA_HELP} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-wa">{Icon.whatsapp} Tanya Admin</a>
          </div>
        </div>
      </section>
      <SiteFooter />
      {short.ids.length > 0 && <Shortlist ids={short.ids} onRemove={short.toggle} onClear={short.clear} />}
      <StickyBar />
    </div>
  )
}

// The tray: the themes kept while browsing, each a step from its page.
function Shortlist({ ids, onRemove, onClear }) {
  const themes = ids.map(id => CATALOG.find(t => t.id === id)).filter(Boolean)
  return (
    <aside className="tg-tray" aria-label="Tema pilihan kalian">
      <div className="tg-tray-inner">
        <p><b>Pilihan kalian</b><span>{themes.length} tema</span></p>
        <ul>
          {themes.map(t => (
            <li key={t.id}>
              <Link to={`/tema/${t.id}`} title={t.name}><img src={t.previewImage} alt="" /><span>{t.name}</span></Link>
              <button type="button" onClick={() => onRemove(t.id)} aria-label={`Hapus ${t.name}`}>×</button>
            </li>
          ))}
        </ul>
        <button type="button" className="dg-link tg-tray-clear" onClick={onClear}>Kosongkan</button>
      </div>
    </aside>
  )
}
