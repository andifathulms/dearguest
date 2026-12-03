// Floral pack (Merah Anggur) — Linux baselines (run in Docker: `make visual`).
// Projects: Chromium + WebKit at 360×800, 390×844 and 1440×900
// (playwright.packs.config.js). The API is stubbed (stub.js); the fixture's
// theme is switched to `floral`.
import { test, expect } from '@playwright/test'
import { NOW, SLUG, settle, stubInvitation, waitRevealed } from './stub.js'

const PAGE = `/${SLUG}?to=Budi+Santoso`
const SECTION_CSS = new URL('./sections.css', import.meta.url).pathname

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await stubInvitation(page, { theme: 'floral' })
})

async function openInvitation(page) {
  await page.goto(PAGE)
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 10_000 })
  await settle(page)
  return page
}

test('painted cover, then the framed hero', async ({ page }) => {
  await openInvitation(page)
  await expect(page.locator('.pk-cover--painted')).toBeVisible()
  await expect(page.locator('.cover-guest-name')).toHaveText('Budi Santoso')
  await expect(page).toHaveScreenshot('cover.png')

  await page.locator('.pk-open-btn').click()
  await expect(page.locator('.pk-opening')).toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await settle(page, '.pk-hero')
  // The couple's photo sits in the wreath; the names stay clear of the flowers.
  await expect(page.locator('.pk-hero--framed .pk-hero-portrait img.profile-photo')).toBeVisible()
  await expect(page).toHaveScreenshot('hero.png')
})

test('every section', async ({ page }) => {
  await openInvitation(page)
  await page.locator('.pk-open-btn').click()
  await expect(page.locator('.pk-opening')).toHaveCount(0, { timeout: 10_000 })

  const wraps = page.locator('.pk-section-wrap')
  const count = await wraps.count()
  expect(count).toBeGreaterThanOrEqual(10)
  for (let i = 0; i < count; i++) {
    const wrap = wraps.nth(i)
    await waitRevealed(page, wrap)
    const name = await wrap.evaluate(el => el.firstElementChild?.className.split(' ')[0] || 'section')
    await settle(page, '.pk-root')
    await expect(wrap).toHaveScreenshot(`section-${String(i).padStart(2, '0')}-${name}.png`, { stylePath: SECTION_CSS })
  }
})

test('petals fall but never block a tap; none under reduced motion', async ({ page }) => {
  await openInvitation(page)
  const petals = page.locator('.pk-particle')
  await expect(petals).toHaveCount(7)
  expect(await page.locator('.pk-particles').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.pk-particles')).toBeHidden()
})

test('no horizontal scroll, no emoji', async ({ page }) => {
  await openInvitation(page)
  await page.locator('.pk-open-btn').click()
  const text = await page.locator('.pk-root').innerText()
  expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
})

test('first visit: the curtain of flowers parts before the cover settles; then never again', async ({ page }) => {
  await page.goto(PAGE)
  const veil = page.locator('.pk-veil')
  await expect(veil).toHaveAttribute('data-veil', 'play', { timeout: 10_000 })
  // the couple's initials sit on the seal; the cover waits behind the closed curtain
  await expect(page.locator('.pk-veil-initials')).toHaveText(/^\S&\S$/)
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-held', '')
  await expect(page.locator('.pk-veil-piece')).toHaveCount(24)
  expect(await veil.evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none')
  // gone before the cover is ready, so the cover's own end state (and its baseline) is unchanged
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 10_000 })
  await expect(veil).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 10_000 })
  await expect(page.locator('.pk-veil')).toHaveCount(0)
  expect(await page.locator('.pk-opening').getAttribute('data-held')).toBeNull()
})

test('a tap skips the curtain; reduced motion leaves it out', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.locator('.pk-veil')).toHaveAttribute('data-veil', 'play', { timeout: 10_000 })
  await page.locator('.pk-opening').dispatchEvent('pointerdown')
  await expect(page.locator('.pk-veil')).toHaveCount(0)
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done')

  await page.evaluate(() => localStorage.clear())
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 10_000 })
  await expect(page.locator('.pk-veil')).toHaveCount(0)
})
