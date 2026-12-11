// "Pakai tema ini" on /tema/:id: the theme survives registration (and a
// login detour) until onboarding preselects it. sessionStorage only: it's a
// convenience, so failures are ignored.
const KEY = 'vowvella.theme'

export function rememberTheme(id) {
  try { if (id) sessionStorage.setItem(KEY, id) } catch { /* private mode */ }
}

export function chosenTheme(validIds) {
  let id = new URLSearchParams(window.location.search).get('theme')
  if (!id) try { id = sessionStorage.getItem(KEY) } catch { id = null }
  return id && validIds.includes(id) ? id : null
}

// The names typed in the landing hero or on a theme page: the start wizard
// prefills them. Only what the visitor typed, never the demo names.
const NAMES = 'vowvella.names'

export function rememberNames(bride, groom) {
  const b = (bride || '').trim(), g = (groom || '').trim()
  try {
    if (b || g) sessionStorage.setItem(NAMES, JSON.stringify({ bride: b.slice(0, 40), groom: g.slice(0, 40) }))
  } catch { /* private mode */ }
}

export function chosenNames() {
  try { return { bride: '', groom: '', ...JSON.parse(sessionStorage.getItem(NAMES) || '{}') } } catch { return { bride: '', groom: '' } }
}
