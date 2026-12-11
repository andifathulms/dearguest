import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { adatList, catalogThemes, selectableThemes } from '../themes/registry.js'
import { adatPath } from '../themes/seo.js'
import ThemePreview from '../themes/ThemePreview.jsx'
import { trackVisit } from '../utils/funnel.js'
import { readShortlist, writeShortlist, SHORT_MAX, rememberTheme } from '../utils/themeChoice.js'
import { SiteNav, SiteFooter, StickyBar } from '../brand/SiteChrome.jsx'
import { Icon } from '../brand/icons.jsx'
import { WA_HELP } from '../brand/site.js'
import '../brand/brand.css'
import './ThemesGalleryPage.css'

const CATALOG = catalogThemes()
const IDS = CATALOG.map(t => t.id)
const ADAT = adatList()
const ADAT_BY_ID = Object.fromEntries(ADAT.map(a => [a.id, a]))
const REGIONS = [...new Set(ADAT.map(a => a.region).filter(Boolean))]
const THEME_COUNT = selectableThemes().length
const FIRST_PAGE = 26

// How many columns the grid lays out, so the first page plus its "tema lagi" tile
// ends on a full row (26 + the tile left one card and the tile alone in five columns).
function useColumns() {
  const [cols, setCols] = useState(0)
  const ro = useRef(null)
  const ref = useCallback(el => {
    ro.current?.disconnect()
    if (!el || typeof ResizeObserver === 'undefined') return
    const read = () => setCols(getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
    ro.current = new ResizeObserver(read)
    ro.current.observe(el)
    read()
  }, [])
  return [cols, ref]
}
const firstPage = cols => (cols > 0 ? cols * Math.max(1, Math.round((FIRST_PAGE + 1) / cols)) - 1 : FIRST_PAGE)

// Filters come from the registry, so new packs and categories appear by
// themselves. Mood (light / dark paper) is read from each card's colour; the
// opening and the berhijab figures from the pack (registry features).
const CATEGORIES = [...new Set(CATALOG.map(t => t.category))]
function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return 1
  const n = parseInt(m[1], 16)
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}
const moodOf = t => (luminance(t.card?.bg) < 0.45 ? 'Gelap' : 'Terang')
const OPENINGS = { curtain: 'Tirai', gate: 'Gerbang', doors: 'Pintu' }

// Search reads the name, category, adat, region and description, accents and case ignored.
const fold = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const haystack = t => fold([t.name, t.category, t.desc, ADAT_BY_ID[t.adat]?.label, ADAT_BY_ID[t.adat]?.region, OPENINGS[t.features?.opening]].join(' '))
const matches = (t, q) => fold(q).split(/\s+/).filter(Boolean).every(w => haystack(t).includes(w))
const TRY = ['melati', 'songket', 'biru', 'emas']

const EMPTY = { cat: '', adat: [], mood: '', opening: '', hijab: false }
function pass(t, f, q) {
  return (!f.cat || t.category === f.cat)
    && (!f.adat.length || f.adat.includes(t.adat))
    && (!f.mood || moodOf(t) === f.mood)
    && (!f.opening || t.features?.opening === f.opening)
    && (!f.hijab || t.features?.hijab)
    && (!q.trim() || matches(t, q))
}

// The shortlist, kept on this device; ?pilihan=a,b (a partner's link) adds to it.
function useShortlist(shared) {
  const [ids, setIds] = useState(() => {
    const mine = readShortlist(IDS)
    const theirs = shared.filter(id => IDS.includes(id) && !mine.includes(id))
    return [...mine, ...theirs].slice(-SHORT_MAX)
  })
  useEffect(() => writeShortlist(ids), [ids])
  return {
    ids,
    has: id => ids.includes(id),
    toggle: id => setIds(cur => (cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id].slice(-SHORT_MAX))),
    clear: () => setIds([]),
  }
}

export default function ThemesGalleryPage() {
  const [params] = useSearchParams()
  const shared = useMemo(() => (params.get('pilihan') || '').split(',').filter(Boolean), [params])
  const [f, setF] = useState(EMPTY)
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const [panel, setPanel] = useState(false)
  const [compare, setCompare] = useState(false)
  const short = useShortlist(shared)
  useEffect(trackVisit, [])
  const set = (k, v) => setF(cur => ({ ...cur, [k]: v }))
  const list = useMemo(() => CATALOG.filter(t => pass(t, f, query)), [f, query])
  const [cols, gridRef] = useColumns()
  const first = firstPage(cols)
  const shown = all ? list : list.slice(0, first)
  const reset = () => { setF(EMPTY); setQuery('') }
  // How many themes each choice would leave, given the other filters.
  const countWith = patch => CATALOG.filter(t => pass(t, { ...f, ...patch }, query)).length

  const pills = [
    f.cat && { label: f.cat, clear: () => set('cat', '') },
    ...f.adat.map(id => ({ label: `Adat ${ADAT_BY_ID[id]?.label || id}`, clear: () => set('adat', f.adat.filter(x => x !== id)) })),
    f.mood && { label: f.mood, clear: () => set('mood', '') },
    f.opening && { label: `Pembuka: ${OPENINGS[f.opening]}`, clear: () => set('opening', '') },
    f.hijab && { label: 'Mempelai berhijab', clear: () => set('hijab', false) },
  ].filter(Boolean)
  const panelCount = pills.length - (f.cat ? 1 : 0)

  return (
    <div className="dg tg-page">
      <SiteNav />
      <header className="tg-header dg-dark">
        <div className="dg-container tg-header-inner">
          <p className="dg-eyebrow">Galeri tema</p>
          <h1 className="dg-display">{THEME_COUNT} tema <em>berlukis</em></h1>
          <p className="dg-lead">Setiap sampul utuh, persis seperti yang dibuka tamu. Simpan yang kalian suka, bandingkan, lalu coba dengan nama kalian.</p>
        </div>
      </header>

      <div className="tg-filter-wrap">
        <div className="dg-container tg-filter">
          <label className="tg-search">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
            <input type="search" aria-label="Cari tema" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama, adat, warna, bunga…" />
          </label>
          <div className="tg-filter-group" role="group" aria-label="Kategori">
            <button type="button" className="dg-chip" aria-pressed={!f.cat} onClick={() => set('cat', '')}>Semua <span className="count">{countWith({ cat: '' })}</span></button>
            {CATEGORIES.map(cat => (
              <button key={cat} type="button" className="dg-chip" aria-pressed={f.cat === cat} onClick={() => set('cat', f.cat === cat ? '' : cat)}>
                {cat} <span className="count">{countWith({ cat })}</span>
              </button>
            ))}
          </div>
          <button type="button" className="dg-chip tg-filter-btn" aria-expanded={panel} aria-controls="tg-panel" onClick={() => setPanel(p => !p)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
            Filter{panelCount > 0 && <span className="tg-badge">{panelCount}</span>}
          </button>
        </div>
        {panel && <FilterPanel f={f} set={set} countWith={countWith} onClose={() => setPanel(false)} />}
        {(pills.length > 0 || !query) && (
          <div className="dg-container tg-pills">
            {pills.length > 0 ? (
              <>
                <span>Filter aktif</span>
                {pills.map(p => <button key={p.label} type="button" className="tg-pill" onClick={p.clear} aria-label={`Hapus filter ${p.label}`}>{p.label} <b aria-hidden="true">×</b></button>)}
                <button type="button" className="dg-link tg-pill-reset" onClick={reset}>Hapus semua</button>
              </>
            ) : (
              <>
                <span>Coba cari</span>
                {TRY.map(w => <button key={w} type="button" className="tg-pill try" onClick={() => setQuery(w)}>{w}</button>)}
              </>
            )}
          </div>
        )}
      </div>

      <main className="dg-container tg-main">
        <p className="tg-count" aria-live="polite">
          Menampilkan {list.length === CATALOG.length ? `${list.length} tema` : `${list.length} dari ${CATALOG.length} tema`}
          {query.trim() && <> untuk “{query.trim()}”</>}
        </p>
        {shared.length > 0 && <p className="tg-shared">Pilihan dari pasangan kalian sudah ditambahkan ke daftar simpanan.</p>}
        {list.length === 0 ? (
          <div className="tg-empty">
            <p>{query.trim() ? `Belum ada tema yang cocok dengan “${query.trim()}”.` : 'Belum ada tema dengan pilihan ini.'}</p>
            <button type="button" className="dg-btn dg-btn-line" onClick={reset}>Tampilkan semua</button>
          </div>
        ) : (
          <div className="tg-grid" ref={gridRef} key={`${query}|${JSON.stringify(f)}`}>
            {shown.map((t, i) => {
              const soon = t.status === 'coming' || !t.demo
              return (
                <article className="lp-theme-card" key={t.id} style={{ '--i': Math.min(i, 20) }}>
                  <button type="button" className="tg-keep" aria-pressed={short.has(t.id)} onClick={() => short.toggle(t.id)}
                    aria-label={short.has(t.id) ? `Hapus ${t.name} dari simpanan` : `Simpan ${t.name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5Z" /></svg>
                  </button>
                  <div className="tg-card-media">
                    <Link to={`/tema/${t.id}`} className="tg-card-link" aria-label={`Lihat tema ${t.name}`}>
                      <ThemePreview theme={t} loop badge={soon ? 'Segera hadir' : undefined} eager={i < 2 ? 'high' : i < 5} />
                    </Link>
                    {!soon && (
                      <div className="tg-card-hover">
                        <Link to={`/tema/${t.id}`} className="dg-btn dg-btn-gold dg-btn-sm">Coba demo</Link>
                        <Link to={`/register?theme=${t.id}`} className="dg-btn dg-btn-line on-dark dg-btn-sm" onClick={() => rememberTheme(t.id)}>Pakai tema ini</Link>
                      </div>
                    )}
                  </div>
                  <div className="tg-card-body">
                    <h2><Link to={`/tema/${t.id}`}>{t.name}</Link></h2>
                    <p>{t.adat ? `Adat ${ADAT_BY_ID[t.adat]?.label}` : t.category} · {moodOf(t)}</p>
                  </div>
                </article>
              )
            })}
            {!all && list.length > first && (
              <button type="button" className="tg-more" onClick={() => setAll(true)}>
                <b className="dg-num">{list.length - first}</b> tema lagi <span>Tampilkan semua {Icon.arrow}</span>
              </button>
            )}
          </div>
        )}

        {ADAT.length > 0 && (
          <section className="tg-index" aria-labelledby="tg-index-h">
            <h2 id="tg-index-h" className="dg-h3">Jelajahi menurut <em>adat</em></h2>
            <div className="tg-index-grid">
              {REGIONS.map(r => (
                <div key={r} className="tg-index-region">
                  <h3>{r}</h3>
                  <ul>
                    {ADAT.filter(a => a.region === r).map(a => (
                      <li key={a.id}><Link to={adatPath(a.id)}>{a.label} <span>{a.themes.length}</span></Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <section className="dg-band paper tg-cta">
        <div className="dg-container tg-cta-inner">
          <h2 className="dg-h2">Sudah menemukan <em>yang cocok</em>?</h2>
          <p className="dg-lead">Coba gratis dengan nama kalian. Tema yang kalian simpan muncul paling depan, dan bisa diganti kapan saja.</p>
          <div className="tg-cta-actions">
            <Link to="/register" className="dg-btn dg-btn-ink">Coba Gratis {Icon.arrow}</Link>
            <a href={WA_HELP} target="_blank" rel="noopener noreferrer" className="dg-btn dg-btn-wa">{Icon.whatsapp} Tanya Admin</a>
          </div>
        </div>
      </section>
      <SiteFooter />
      {short.ids.length > 0 && <Shortlist ids={short.ids} onRemove={short.toggle} onClear={short.clear} onCompare={() => setCompare(true)} />}
      {compare && <Compare ids={short.ids.slice(-3)} onClose={() => setCompare(false)} />}
      <StickyBar />
    </div>
  )
}

// Everything past the category: adat by region, mood, the opening, berhijab figures.
function FilterPanel({ f, set, countWith, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    ref.current?.querySelector('button')?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const toggleAdat = id => set('adat', f.adat.includes(id) ? f.adat.filter(x => x !== id) : [...f.adat, id])
  // Phones get a bottom sheet, rendered at the page root: the sticky filter bar's
  // backdrop blur would otherwise trap a fixed panel inside it.
  const phone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches
  const body = (
    <div className="dg-container">
      <div className="tg-panel" id="tg-panel" ref={ref} role={phone ? 'dialog' : 'region'} aria-modal={phone || undefined} aria-label="Filter tema">
        <fieldset>
          <legend>Nuansa adat</legend>
          {REGIONS.map(r => (
            <div key={r} className="tg-panel-region">
              <span>{r}</span>
              {ADAT.filter(a => a.region === r).map(a => (
                <button key={a.id} type="button" className="dg-chip" aria-pressed={f.adat.includes(a.id)} onClick={() => toggleAdat(a.id)}>
                  {a.label} <span className="count">{countWith({ adat: [a.id] })}</span>
                </button>
              ))}
            </div>
          ))}
        </fieldset>
        <div className="tg-panel-row">
          <fieldset>
            <legend>Suasana</legend>
            {['Terang', 'Gelap'].map(m => (
              <button key={m} type="button" className="dg-chip" aria-pressed={f.mood === m} onClick={() => set('mood', f.mood === m ? '' : m)}>{m} <span className="count">{countWith({ mood: m })}</span></button>
            ))}
          </fieldset>
          <fieldset>
            <legend>Pembuka</legend>
            {Object.entries(OPENINGS).map(([id, label]) => (
              <button key={id} type="button" className="dg-chip" aria-pressed={f.opening === id} onClick={() => set('opening', f.opening === id ? '' : id)}>{label} <span className="count">{countWith({ opening: id })}</span></button>
            ))}
          </fieldset>
          <fieldset>
            <legend>Mempelai bergambar</legend>
            <button type="button" role="switch" aria-checked={f.hijab} className="tg-switch" onClick={() => set('hijab', !f.hijab)}>
              <i aria-hidden="true" /> Versi berhijab tersedia <span className="count">{countWith({ hijab: true })}</span>
            </button>
          </fieldset>
        </div>
        <button type="button" className="dg-btn dg-btn-ink dg-btn-sm tg-panel-done" onClick={onClose}>Selesai</button>
      </div>
    </div>
  )
  if (!phone) return body
  return createPortal(<div className="dg tg-sheet-root"><div className="tg-sheet-back" onClick={onClose} aria-hidden="true" />{body}</div>, document.body)
}

// The tray: the themes kept while browsing; compare them, or send them to the partner.
function Shortlist({ ids, onRemove, onClear, onCompare }) {
  const themes = ids.map(id => CATALOG.find(t => t.id === id)).filter(Boolean)
  const link = `${window.location.origin}/tema?pilihan=${ids.join(',')}`
  const wa = `https://wa.me/?text=${encodeURIComponent(`Ini pilihan tema undangan kita, mana yang paling kamu suka? ${link}`)}`
  return (
    <aside className="tg-tray" aria-label="Tema simpanan kalian">
      <div className="tg-tray-inner">
        <p><b>Simpanan kalian</b><span>{themes.length} tema</span></p>
        <ul>
          {themes.map(t => (
            <li key={t.id}>
              <Link to={`/tema/${t.id}`} title={t.name}><img src={t.previewImage} alt="" /><span>{t.name}</span></Link>
              <button type="button" onClick={() => onRemove(t.id)} aria-label={`Hapus ${t.name}`}>×</button>
            </li>
          ))}
        </ul>
        <div className="tg-tray-actions">
          {themes.length > 1 && <button type="button" className="dg-btn dg-btn-gold dg-btn-sm" onClick={onCompare}>Bandingkan</button>}
          <a className="dg-btn dg-btn-sm tg-tray-wa" href={wa} target="_blank" rel="noopener noreferrer">{Icon.whatsapp}<span>Kirim ke pasangan</span></a>
          <button type="button" className="tg-tray-clear" onClick={onClear}>Kosongkan</button>
        </div>
      </div>
    </aside>
  )
}

// Up to three kept themes side by side, each a step from its page or the wizard.
function Compare({ ids, onClose }) {
  const themes = ids.map(id => CATALOG.find(t => t.id === id)).filter(Boolean)
  const close = useRef(null)
  useEffect(() => {
    close.current?.focus()
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div className="tg-compare dg-dark" role="dialog" aria-modal="true" aria-label="Bandingkan tema">
      <div className="tg-compare-head">
        <h2 className="dg-h3">Bandingkan <em>tema</em></h2>
        <button type="button" ref={close} className="dg-btn dg-btn-line on-dark dg-btn-sm" onClick={onClose}>Tutup</button>
      </div>
      <div className="tg-compare-row">
        {themes.map((t, i) => (
          <article key={t.id} style={{ '--i': i }}>
            <div className="tg-compare-phone dg-phone"><img src={t.previewImage} alt={`Sampul ${t.name}`} /></div>
            <h3>{t.name}</h3>
            <p className="tg-compare-meta">{t.adat ? `Adat ${ADAT_BY_ID[t.adat]?.label}` : t.category} · {moodOf(t)}{t.features?.opening ? ` · Pembuka ${OPENINGS[t.features.opening].toLowerCase()}` : ''}</p>
            <p className="tg-compare-desc">{t.desc}</p>
            <div className="tg-compare-actions">
              <Link to={`/register?theme=${t.id}`} className="dg-btn dg-btn-gold dg-btn-sm" onClick={() => rememberTheme(t.id)}>Pakai tema ini</Link>
              <Link to={`/tema/${t.id}`} className="dg-link on-dark">Coba demo</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
