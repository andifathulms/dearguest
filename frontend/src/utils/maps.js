// The browser copy of backend/apps/invitations/maps.py, for the editor's live
// preview of an event that isn't saved yet: what the couple pasted -> the
// "Buka Peta" link and the small map. Saving still goes through the server,
// which validates the link and looks up a short link's pin. The iframe URL is
// only ever built here from coordinates or the venue text, never pasted.

const COORDS = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/
const PLACE_PIN = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/
const SEARCH_COORDS = /\/maps\/search\/(-?\d+(?:\.\d+)?),\+?\s*(-?\d+(?:\.\d+)?)/
const VIEWPORT = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/
const URL_IN_TEXT = /(?:https?:\/\/)?(?:maps\.app\.goo\.gl|goo\.gl|g\.co|(?:www\.|maps\.)?google\.(?:com|co\.id))\/\S*/i
const GOOGLE_HOST = /^(?:www\.|maps\.)?google\.(?:com|co\.id)$/

const inRange = (lat, lng) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180
const fixed = n => Number(n).toFixed(6)

function isMapsUrl(u) {
  const host = u.hostname.toLowerCase()
  if (['maps.app.goo.gl', 'maps.google.com', 'maps.google.co.id'].includes(host)) return true
  if (host === 'goo.gl' || host === 'g.co') return u.pathname.startsWith('/maps') || u.pathname.startsWith('/kgs')
  return GOOGLE_HOST.test(host) && u.pathname.startsWith('/maps')
}

function coordsFromUrl(url, u) {
  for (const re of [PLACE_PIN, SEARCH_COORDS, VIEWPORT]) {
    const m = url.match(re)
    if (m && inRange(+m[1], +m[2])) return [fixed(m[1]), fixed(m[2])]
  }
  for (const key of ['q', 'query', 'll', 'destination']) {
    const m = (u.searchParams.get(key) || '').match(COORDS)
    if (m && inRange(+m[1], +m[2])) return [fixed(m[1]), fixed(m[2])]
  }
  return null
}

// -> { link, coords: [lat, lng] | null } or { error } for text the server would refuse.
export function readMapsInput(text) {
  let s = (text || '').trim()
  if (!s) return { link: '', coords: null }
  if (s.includes('<') || /iframe/i.test(s)) return { error: 'Tempel link Google Maps, bukan kode embed.' }
  const c = s.match(COORDS)
  if (c) return inRange(+c[1], +c[2]) ? { link: '', coords: [fixed(c[1]), fixed(c[2])] } : { error: 'Koordinat tidak valid.' }
  if (/\s/.test(s)) {
    const found = s.match(URL_IN_TEXT)
    if (found) s = found[0].replace(/[.,;)]+$/, '')
  }
  const url = /^https?:\/\//i.test(s) ? s : `https://${s}`
  let u
  try { u = new URL(url) } catch { u = null }
  if (!u || /\s/.test(url) || !isMapsUrl(u)) {
    return { error: 'Tempel link dari Google Maps (Bagikan → Salin link) atau koordinat seperti -7.80, 110.36.' }
  }
  u.protocol = 'https:'
  u.hash = ''
  return { link: u.toString(), coords: coordsFromUrl(url, u) }
}

const venueQuery = ev => [ev.venue_name, ev.address].filter(Boolean).join(', ')
const plus = s => encodeURIComponent(s).replace(/%20/g, '+')

// The preview's maps_url / embed_url for an unsaved event (maps.open_url / embed_url).
export function previewMapUrls(ev) {
  const read = readMapsInput(ev.maps_link)
  const coords = read.coords || null
  const q = venueQuery(ev)
  const maps_url = read.link
    || (coords ? `https://www.google.com/maps/search/?api=1&query=${coords[0]},${coords[1]}`
      : q ? `https://www.google.com/maps/search/?api=1&query=${plus(q)}` : '')
  const embedQ = coords ? `${coords[0]},${coords[1]}` : q
  const embed_url = embedQ ? `https://www.google.com/maps?q=${plus(embedQ)}&z=16&output=embed` : ''
  return { maps_url, embed_url }
}
