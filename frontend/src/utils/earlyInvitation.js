// An invitation's first requests, started by the entry module (main.jsx) the
// moment the app's code runs, instead of after the router has loaded the
// InvitationPage chunk. The page then takes these answers (takeEarly) and
// never asks twice. Each answer can be taken once. A refusal (403, 404) comes
// back in axios's error shape, so the page shows the same message; a 401 or a
// network failure is retried through the page's own axios call, which owns
// token refresh. Guest lookups are rate-limited, so none is asked twice.
//
// The CSP allows no inline scripts, so this runs from the entry module.

// First path segments that are app routes, not invitations (App.jsx).
const ROUTES = new Set([
  'tema', 'blog', 'register', 'dashboard', 'forgot-password', 'reset-password',
  'my', 'onboarding', 'penerima', 'backoffice',
])
// Second segments that are an invitation's own pages, not guest codes (App.jsx).
const PAGES = new Set(['photobooth'])
// The shapes nginx routes as invitations (default.conf.template).
const SLUG = /^[-\w]+$/
const CODE = /^[A-Za-z0-9]{4,12}$/

// The API paths the page requests, built the same way here and there.
export function invitationPath(slug, { variant = '', code = '' } = {}) {
  const query = new URLSearchParams()
  if (variant) query.set('variant', variant)
  if (code) query.set('g', code)
  const qs = query.toString()
  return `/invitations/${slug}/${qs ? `?${qs}` : ''}`
}
export function guestPath(slug, code) {
  return `/invitations/${slug}/guest/${encodeURIComponent(code)}/`
}

// What an address asks for, or null when it isn't a public invitation.
export function parseInvitationUrl(pathname, search) {
  const parts = pathname.replace(/^\/+|\/+$/g, '').split('/')
  if (parts.length < 1 || parts.length > 2 || !parts[0]) return null
  const [slug, pathCode = ''] = parts
  if (ROUTES.has(slug) || !SLUG.test(slug) || PAGES.has(pathCode)) return null
  if (pathCode && !CODE.test(pathCode)) return null
  const params = new URLSearchParams(search)
  // The editor's preview reads the draft through the owner's endpoint.
  if (params.get('preview') === '1') return null
  const code = pathCode || params.get('g') || ''
  // An odd legacy ?g= is the page's to handle; don't guess its request.
  if (code && !CODE.test(code)) return null
  return { slug, code, variant: params.get('variant') || '' }
}

const pending = new Map()

function get(base, path) {
  // Same cookies as the axios client (withCredentials).
  const request = fetch(base + path, { credentials: 'include', headers: { Accept: 'application/json' } })
    .then(async res => {
      const data = await res.json().catch(() => ({}))
      if (res.ok) return { data }
      throw Object.assign(new Error(`HTTP ${res.status}`), { response: { status: res.status, data } })
    })
  request.catch(() => { /* handled when the page takes it */ })
  pending.set(path, request)
}

// Called once by main.jsx. Returns true when the address is an invitation.
export function startEarly(base = '/api', location = window.location) {
  const target = parseInvitationUrl(location.pathname, location.search)
  if (!target || typeof fetch !== 'function') return false
  get(base, invitationPath(target.slug, target))
  if (target.code) get(base, guestPath(target.slug, target.code))
  return true
}

// The early answer for this path, once; otherwise the given request.
export function takeEarly(path, request) {
  const early = pending.get(path)
  if (!early) return request()
  pending.delete(path)
  return early.catch(err => {
    const status = err?.response?.status
    if (status && status !== 401) throw err
    return request()
  })
}
