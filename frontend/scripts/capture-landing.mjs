// Real screenshots of the editor for the landing page's "Kenapa Vowvella" section.
// The landing page shows the product as it is, so these are captured, never drawn:
// rerun after the editor or dashboard changes, then `python3 scripts/build_brand_art.py`.
// ONLY=product retakes just the feature and step vignettes (4-8).
//
// Uses the visual suite's stubbed API (tests/visual/packs/stub.js: the Taman Sage
// demo couple, no database). Needs a dev server:
//   PREVIEW_URL=http://localhost:5173 node scripts/capture-landing.mjs
// Writes PNGs to design/brand/shots/ (git-ignored masters).
import fs, { mkdirSync } from 'fs'
import { chromium } from '@playwright/test'
import { NOW, SLUG, stubEditor, stubInvitation } from '../tests/visual/packs/stub.js'

const BASE = process.env.PREVIEW_URL || 'http://localhost:5173'
const OUT = new URL('../../design/brand/shots/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})

async function editor(viewport) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 2, locale: 'id-ID', timezoneId: 'Asia/Jakarta',
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await stubEditor(page)
  await page.goto(`${BASE}/dashboard/${SLUG}/edit`)
  await page.locator('.ed-bar').waitFor()
  return page
}

async function previewReady(page) {
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]')
  await preview.locator('.pk-root').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(1500)   // the preview's images and the scroll to the section
  return preview
}

const ONLY = process.env.ONLY   // 'product': only the feature and step vignettes (4-8)
if (ONLY !== 'product') {
// 1. The editor on a laptop: the form beside its live preview.
{
  const page = await editor({ width: 1440, height: 900 })
  await previewReady(page)
  await page.locator('.ed-rail-steps a', { hasText: 'Mempelai' }).click()
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}editor-desktop.png` })
  await page.close()
}

// 2. Changing the theme: the picker beside the preview.
{
  const page = await editor({ width: 1440, height: 900 })
  await previewReady(page)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}editor-themes.png` })
  await page.close()
}

// 3. The editor on a phone: the form, then the full-screen preview.
{
  const page = await editor({ width: 390, height: 844 })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}editor-phone.png` })
  await page.getByRole('button', { name: 'Pratinjau', exact: true }).click()
  await previewReady(page)
  // past the floating RSVP button, so the names read whole
  await page.frames().find(f => f !== page.mainFrame()).evaluate(() => window.scrollBy(0, 320))
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}editor-phone-preview.png` })
  await page.close()
}

}

// 4-8. The product behind "Semua dalam satu tautan" and the three steps, on a phone:
// the cover with a guest's name, the gift card, the couple's guest list, the
// ushers' door list and the WhatsApp send queue. Demo data only (the visual
// suite's fixtures and the made-up guests below).
const invitation = JSON.parse(fs.readFileSync(new URL('../tests/visual/packs/fixtures/invitation.json', import.meta.url), 'utf8'))
const GUESTS = [
  { id: 1, name: 'Bapak Ahmad Fauzi', whatsapp: '6281234567890', group: 'Keluarga', code: 'K7MPQ2', sent_at: '2026-12-01T09:00:00Z', open_count: 2, first_opened_at: '2026-12-01T10:00:00Z', last_opened_at: '2026-12-02T10:00:00Z', responded: true, attending: true },
  { id: 2, name: 'Siti Aminah', whatsapp: '6281234567891', group: 'Kantor', code: 'P4WX9R', sent_at: '2026-12-01T09:05:00Z', open_count: 1, first_opened_at: '2026-12-01T11:00:00Z', last_opened_at: '2026-12-01T11:00:00Z', responded: true, attending: true },
  { id: 3, name: 'Budi Santoso', whatsapp: '6281234567892', group: 'Kantor', code: 'H3NT7E', sent_at: null, open_count: 0, responded: false },
  { id: 4, name: 'Rina Wati', whatsapp: '6281299990001', group: 'Alumni', code: 'Q8ZL4M', sent_at: '2026-12-02T08:00:00Z', open_count: 0, responded: false },
]

async function phone(height = 844) {
  const context = await browser.newContext({
    viewport: { width: 390, height }, deviceScaleFactor: 2, locale: 'id-ID', timezoneId: 'Asia/Jakarta',
    reducedMotion: 'reduce', isMobile: true, hasTouch: true,
  })
  const page = await context.newPage()
  await page.clock.setFixedTime(NOW)
  return page
}

async function stubDashboard(page) {
  await page.route(url => url.pathname.startsWith('/api/'), route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith(`/my/invitations/${SLUG}/`)) {
      return route.fulfill({ json: { ...invitation, wa_templates: {}, features: { wa_blast: true, guest_import: true, open_tracking: true, personalised_preview: true } } })
    }
    if (path.endsWith(`/invitations/${SLUG}/guests/`)) {
      const g = GUESTS.map(x => ({ max_pax: 2, checked_in: false, ...x }))
      return route.fulfill({ json: { guests: g, stats: {
        total: g.length, checked_in: 0, sent: g.filter(x => x.sent_at).length,
        opened: g.filter(x => x.open_count).length, responded: g.filter(x => x.responded).length,
      } } })
    }
    if (path.endsWith(`/invitations/${SLUG}/rsvps/`)) return route.fulfill({ json: { rsvps: [], stats: {} } })
    return route.fulfill({ status: 404, json: { detail: 'not stubbed' } })
  })
}

// 4. A guest's own link: their name on the cover.
{
  const page = await phone()
  await stubInvitation(page, {}, { guests: { K7MPQ2: { code: 'K7MPQ2', name: 'Bapak Ahmad Fauzi', max_pax: 2 } } })
  await page.goto(`${BASE}/${SLUG}/K7MPQ2`)
  await page.locator('body').getByText('Bapak Ahmad Fauzi').first().waitFor({ timeout: 30_000 })
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `${OUT}product-cover.png` })
  await page.close()
}

// 5. The gift: one bank card, its number one tap from the clipboard.
{
  const page = await phone()
  await stubInvitation(page)
  await page.goto(`${BASE}/${SLUG}?to=Tamu`)
  await page.locator('.bank-card').first().waitFor({ state: 'attached', timeout: 30_000 })
  await page.evaluate(() => { document.querySelectorAll('button').forEach(b => { if (/buka/i.test(b.textContent)) b.click() }) })
  await page.waitForTimeout(1200)
  const card = page.locator('.bank-card').first()
  await card.scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -140))
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `${OUT}product-gift.png` })
  await page.close()
}

// 6. The couple's guest list: sent, opened, RSVP.
{
  const page = await phone()
  await stubDashboard(page)
  await page.goto(`${BASE}/dashboard/${SLUG}`)
  await page.locator('.tr-funnel').waitFor({ timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.tr-funnel').scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -24))
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}product-guests.png` })
  await page.close()
}

// 7. The ushers' list at the door.
{
  const page = await phone()
  const at = (h, m) => `2026-12-12T${String(h - 7).padStart(2, '0')}:${m}:00Z`
  const guests = [
    { id: 1, name: 'Bapak Ahmad Fauzi', group: 'Keluarga', table: '3', sessions: [], rsvp: { attending: true, pax: 2 }, checked_in: true, checked_in_at: at(11, '04'), arrived_pax: 2, envelope_no: '17' },
    { id: 2, name: 'Siti Aminah', group: 'Kantor', table: '', sessions: [], rsvp: { attending: true, pax: 1 }, checked_in: false },
    { id: 3, name: 'Budi Santoso', group: 'Kantor', table: '5', sessions: [], rsvp: null, checked_in: false },
    { id: 4, name: 'Rina Wati', group: 'Alumni', table: '', sessions: [], rsvp: { attending: true, pax: 2 }, checked_in: false },
    { id: 5, name: 'Keluarga Hendra', group: 'Keluarga', table: '2', sessions: [], rsvp: { attending: true, pax: 4 }, checked_in: false },
  ]
  await page.route(url => url.pathname.startsWith('/api/'), route => route.fulfill({ json: {
    couple: { bride: 'Andini', groom: 'Bagus' }, events: [{ timezone: 'Asia/Jakarta' }], guests,
    stats: { arrived_pax: 86, arrived: 41, invited: 120, souvenir_stock: 150, souvenirs_left: 109 },
  } }))
  await page.goto(`${BASE}/penerima/demo`)
  await page.locator('.us-list').waitFor({ timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}product-usher.png` })
  await page.close()
}

// 8. The send queue: the next guest's message, one tap to WhatsApp.
{
  const page = await phone()
  await stubDashboard(page)
  await page.goto(`${BASE}/dashboard/${SLUG}/kirim`)
  await page.getByTestId('sq-card').waitFor({ timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.getByTestId('sq-card').scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -24))
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}product-send.png` })
  await page.close()
}

await browser.close()
console.log(`shots in ${OUT}`)
