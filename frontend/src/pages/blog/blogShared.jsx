import { useEffect } from 'react'
import { Link } from 'react-router-dom'

// Tab title and description for people. Search engines and link previews get
// the server-rendered page instead (backend apps/invitations/blog.py).
export function usePageMeta(title, description) {
  useEffect(() => {
    const before = document.title
    document.title = title
    const tag = document.querySelector('meta[name="description"]')
    const was = tag?.getAttribute('content')
    if (tag && description) tag.setAttribute('content', description)
    return () => {
      document.title = before
      if (tag && was != null) tag.setAttribute('content', was)
    }
  }, [title, description])
}

// The publishing day in WIB, where the articles are written ("29 November 2026").
const DAY = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
export const articleDate = iso => (iso ? DAY.format(new Date(iso)) : '')

// "120 pembaca", "1,2 rb pembaca". The API sends a count only once it reaches
// the threshold set in the backoffice; below that it's null and nothing shows.
const COMPACT = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
export const readers = n => (n == null ? '' : `${n < 1000 ? n.toLocaleString('id-ID') : COMPACT.format(n)} pembaca`)

// Count a reading once per browser session; the server also ignores repeats.
// A link from the share buttons carries utm_medium=share: sent along (so the
// reader counts as coming from a share), then dropped from the address bar so
// a reader who copies the address doesn't pass the tag on.
export function countView(api, slug) {
  const params = new URLSearchParams(window.location.search)
  const medium = params.get('utm_medium') || ''
  if (params.has('utm_source') || params.has('utm_medium')) {
    params.delete('utm_source')
    params.delete('utm_medium')
    const rest = params.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`)
  }
  const key = `bl-viewed:${slug}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch { /* private mode: the server's own check still applies */ }
  api.post(`/blog/${slug}/view/`, { referrer: document.referrer || '', utm_medium: medium }).catch(() => {})
}

// One article as a card: cover, category, title, excerpt, date and reading time.
export function ArticleCard({ a, big = false }) {
  return (
    <article className={`bl-card${big ? ' big' : ''}`}>
      <Link to={`/blog/${a.slug}`} className="bl-card-cover" tabIndex={-1} aria-hidden="true">
        {a.cover ? <img src={a.cover} alt="" loading="lazy" /> : <span className="bl-card-blank" />}
      </Link>
      <div className="bl-card-text">
        <p className="dg-eyebrow">{a.category_label}</p>
        <h3><Link to={`/blog/${a.slug}`}>{a.title}</Link></h3>
        <p className="bl-card-excerpt">{a.excerpt}</p>
        <p className="bl-meta">
          {articleDate(a.published_at)} · {a.reading_minutes} menit baca{a.views != null && ` · ${readers(a.views)}`}
        </p>
      </div>
    </article>
  )
}
