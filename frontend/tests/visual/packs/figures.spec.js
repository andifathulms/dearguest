// The painted bride and groom (prompts/figures, _system/figures.js): a couple who
// shows no photo at all gets the theme's figures, in its default set; "Foto kami"
// keeps the attire objects; once there are photos, the photos show. Assertions
// only: the art itself is checked when a pack's figures are built.
import fs from 'fs'
import { test, expect } from '@playwright/test'
import { NOW, SLUG, stubInvitation, waitRevealed } from './stub.js'

test.skip(({ viewport }) => viewport.width !== 390, 'one size is enough for which art shows')

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/invitation.json', import.meta.url), 'utf8'))
const NO_PHOTOS = {
  hero_photo: null, hero_photo_meta: null,
  couple: { ...fixture.couple, bride_photo: null, groom_photo: null, bride_photo_meta: null, groom_photo_meta: null },
}

async function open(page, overrides) {
  await page.clock.setFixedTime(NOW)
  await stubInvitation(page, overrides)
  await page.goto(`/${SLUG}?preview=1`)
  await expect(page.locator('.pk-root')).toBeVisible({ timeout: 30_000 })
}

const profiles = page => page.locator('.pk-section-wrap', { has: page.locator('.profile-section') })

// Lamming Zamrud defaults to the berhijab set (theme.json figureDefault); Gebyok Sogan has one set.
for (const [theme, set] of [['bugis', '-hijab'], ['javanese', '']]) {
  test(`${theme}: no photos -> the painted couple in the hero and the profiles`, async ({ page }) => {
    await open(page, { theme, ...NO_PHOTOS })
    await expect(page.locator(`.pk-hero-figure .pk-slot-figure-couple${set} img`)).toBeVisible()
    const wrap = profiles(page)
    await waitRevealed(page, wrap)
    await expect(wrap.locator(`.pk-slot-figure-bride${set} img`)).toBeVisible()
    await expect(wrap.locator(`.pk-slot-figure-groom${set} img`)).toBeVisible()
    await expect(wrap.locator('[class*="pk-slot-attire"]')).toHaveCount(0)
  })
}

test('bugis: "Foto kami" without photos keeps the attire objects', async ({ page }) => {
  await open(page, { theme: 'bugis', ...NO_PHOTOS, portrait_style: 'photo' })
  await expect(page.locator('.pk-hero-figure')).toHaveCount(0)
  const wrap = profiles(page)
  await waitRevealed(page, wrap)
  await expect(wrap.locator('.pk-slot-attire-bride img')).toBeVisible()
  await expect(wrap.locator('[class*="pk-slot-figure"]')).toHaveCount(0)
})

test('bugis: a chosen set shows even with photos; automatic shows the photos', async ({ page }) => {
  await open(page, { theme: 'bugis', portrait_style: 'figure' })
  await expect(page.locator('.pk-hero-figure .pk-slot-figure-couple img')).toBeVisible()
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await open(page, { theme: 'bugis' })   // the fixture has photos; portrait_style unset = automatic
  await expect(page.locator('.pk-hero-figure')).toHaveCount(0)
  await expect(page.locator('.pk-hero .pk-photo').first()).toBeVisible()
})
