// The editor's steps, one on screen at a time, and what "complete" means for
// each. Required steps carry checks; optional ones show no mark until they have
// something in them. The order follows what a couple fills first: the theme,
// date and gaya teks were already chosen in the start wizard.

export const SECTIONS = [
  { id: 'mempelai', label: 'Mempelai' },
  { id: 'acara', label: 'Acara' },
  { id: 'tema', label: 'Tampilan', long: 'Tema & tampilan' },
  { id: 'galeri', label: 'Galeri' },
  { id: 'amplop', label: 'Amplop & kado' },
  { id: 'teks', label: 'Teks & ayat' },
  { id: 'kisah', label: 'Kisah', optional: true },
  { id: 'publikasi', label: 'Publikasikan' },
]

// The six things an invitation needs before it's worth sharing. `target` is
// the element a "missing" link scrolls to and focuses. `figures`: the theme's
// painted couple shows in place of the photos (_system/figures.js), so the
// couple's portraits are covered without uploading any.
export function checksFor(inv, { figures = false } = {}) {
  const c = inv.couple || {}
  const events = inv.events || []
  return [
    { key: 'names', section: 'mempelai', target: 'cpl-bride-name', ok: Boolean(c.bride_name && c.groom_name), label: 'Nama kedua mempelai' },
    { key: 'primary', section: 'acara', target: 'sec-acara', ok: events.some(e => e.is_primary && e.start), label: 'Acara utama & tanggalnya' },
    { key: 'venues', section: 'acara', target: 'sec-acara', ok: events.length > 0 && events.every(e => e.venue_name), label: 'Tempat setiap acara' },
    { key: 'photo', section: 'mempelai', target: 'cpl-bride-photo', ok: Boolean(c.bride_photo || c.groom_photo) || figures, label: 'Foto mempelai' },
    { key: 'gallery', section: 'galeri', target: 'sec-galeri', ok: (inv.photos || []).length > 0, label: 'Foto galeri' },
    { key: 'gifts', section: 'amplop', target: 'sec-amplop', ok: (inv.bank_accounts || []).length > 0 || Boolean(inv.wishlist_url), label: 'Amplop digital atau wishlist' },
  ]
}

// 'done' | 'todo' | null (optional and empty: no mark) per section.
export function sectionState(id, inv, checks) {
  const mine = checks.filter(c => c.section === id)
  if (mine.length) return mine.every(c => c.ok) ? 'done' : 'todo'
  if (id === 'tema') return 'done'
  if (id === 'kisah') return (inv.stories || []).length ? 'done' : null
  if (id === 'publikasi') return inv.is_active ? 'done' : null
  return null
}

export const GOTO_EVENT = 'ed:goto'

// Open the step that holds a field (or the step itself), then bring it into
// view and focus it, under the sticky header. Hidden steps stay mounted, so
// their fields can be found before they show.
export function goTo(target) {
  const el = document.getElementById(target)
  if (!el) return
  const section = el.closest('[id^="sec-"]')
  if (section) window.dispatchEvent(new CustomEvent(GOTO_EVENT, { detail: section.id.slice(4) }))
  setTimeout(() => {
    if (el.tagName === 'SECTION') window.scrollTo({ top: 0, behavior: 'smooth' })
    else el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (el.matches('input, textarea, select')) setTimeout(() => el.focus({ preventScroll: true }), 300)
  }, 40)
}

// The step a couple should land on: the first one with a missing check.
export function firstOpenStep(inv, checks) {
  const open = SECTIONS.find(s => sectionState(s.id, inv, checks) === 'todo')
  return open ? open.id : SECTIONS[0].id
}
