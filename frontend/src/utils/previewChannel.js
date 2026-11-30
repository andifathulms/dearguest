// The editor ↔ live preview channel. The preview is the invitation page in an
// iframe (/<slug>?preview=1) on the same origin. The editor posts the draft
// invitation as the couple types, and which section they're on; the preview
// re-renders from the draft and scrolls to that section. Messages are only
// accepted from the same origin, between the editor and its own iframe.

export const DRAFT = 'vv:draft'
export const FOCUS = 'vv:focus'
export const READY = 'vv:ready'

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
export function scrollPreviewTo(section) {
  if (section === 'tema') { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
  const el = SECTION_SELECTORS[section] && document.querySelector(SECTION_SELECTORS[section])
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' })
}

// In the preview: listen to the editor. Returns a cleanup function.
export function listenToEditor({ onDraft, onFocus }) {
  if (window.parent === window) return () => {}
  const origin = window.location.origin
  function onMessage(e) {
    if (e.origin !== origin || e.source !== window.parent) return
    const msg = e.data || {}
    if (msg.type === DRAFT && msg.invitation) onDraft(msg.invitation)
    else if (msg.type === FOCUS) onFocus(msg.section)
  }
  window.addEventListener('message', onMessage)
  window.parent.postMessage({ type: READY }, origin)
  return () => window.removeEventListener('message', onMessage)
}

// In the editor: post to the preview iframe, if it's there.
export function postToPreview(iframe, msg) {
  iframe?.contentWindow?.postMessage(msg, window.location.origin)
}
