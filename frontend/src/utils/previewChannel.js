// The editor ↔ live preview channel. The preview is the invitation page in an
// iframe (/<slug>?preview=1) on the same origin. The editor posts the draft
// invitation as the couple types, and which section they're on; the preview
// re-renders from the draft and scrolls to that section. Messages are only
// accepted from the same origin, between the editor and its own iframe.

export const DRAFT = 'vv:draft'
export const FOCUS = 'vv:focus'
export const READY = 'vv:ready'
// The theme page's try-on: a visitor types their names and the demo in the
// frame shows them. Only demo invitations listen, and only to their own parent.
export const NAMES = 'vv:names'
// The editor's 'Lihat sebagai tamu': a guest's name on the preview's cover.
export const GUEST = 'vv:guest'

// Editor section → the part of the invitation it fills.
const SECTION_SELECTORS = {
  mempelai: '.profile-section',
  acara: '.events-section',
  teks: '.greeting-section',
  kisah: '.story-section',
  galeri: '.gallery-section',
  amplop: '.amplod-section',
}

// window.scrollTo, never scrollIntoView: in an iframe, scrollIntoView also
// scrolls the editor page around the frame, which cancels the editor's own
// smooth scroll halfway and leaves both in the wrong place.
// The section the couple is editing gets a short gold outline when it comes into view.
let flashStyle = false
function flash(el) {
  if (!flashStyle) {
    const st = document.createElement('style')
    st.textContent = '.vv-flash{outline:2px solid rgba(201,168,76,.9);outline-offset:-6px;border-radius:10px;transition:outline-color 1.2s ease}'
      + '.vv-flash.vv-flash-out{outline-color:rgba(201,168,76,0)}@media (prefers-reduced-motion:reduce){.vv-flash{transition:none}}'
    document.head.appendChild(st)
    flashStyle = true
  }
  el.classList.remove('vv-flash', 'vv-flash-out')
  el.classList.add('vv-flash')
  setTimeout(() => el.classList.add('vv-flash-out'), 900)
  setTimeout(() => el.classList.remove('vv-flash', 'vv-flash-out'), 2200)
}

export function scrollPreviewTo(section) {
  if (section === 'tema' || section === 'sampul') { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
  const el = SECTION_SELECTORS[section] && document.querySelector(SECTION_SELECTORS[section])
  if (el) { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' }); flash(el) }
}

// In the preview: listen to the editor. Returns a cleanup function.
export function listenToEditor({ onDraft, onFocus, onGuest }) {
  if (window.parent === window) return () => {}
  const origin = window.location.origin
  function onMessage(e) {
    if (e.origin !== origin || e.source !== window.parent) return
    const msg = e.data || {}
    if (msg.type === DRAFT && msg.invitation) onDraft(msg.invitation)
    else if (msg.type === FOCUS) onFocus(msg.section)
    else if (msg.type === GUEST) onGuest?.(String(msg.name || '').slice(0, 60))
  }
  window.addEventListener('message', onMessage)
  window.parent.postMessage({ type: READY }, origin)
  return () => window.removeEventListener('message', onMessage)
}

// In the editor: post to the preview iframe, if it's there.
export function postToPreview(iframe, msg) {
  iframe?.contentWindow?.postMessage(msg, window.location.origin)
}

// In a demo invitation framed by the theme page: take the visitor's names.
export function listenForNames(onNames) {
  if (window.parent === window) return () => {}
  const origin = window.location.origin
  function onMessage(e) {
    if (e.origin !== origin || e.source !== window.parent) return
    const msg = e.data || {}
    if (msg.type === NAMES) onNames({ bride: String(msg.bride || '').slice(0, 40), groom: String(msg.groom || '').slice(0, 40), guest: String(msg.guest || '').slice(0, 60) })
  }
  window.addEventListener('message', onMessage)
  window.parent.postMessage({ type: READY }, origin)
  return () => window.removeEventListener('message', onMessage)
}
