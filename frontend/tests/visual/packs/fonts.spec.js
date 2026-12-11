// The couple's font pairing (editor → Tema & tampilan → Font nama & judul;
// src/fonts/pairings.js): it replaces the pack's name and title faces, an unknown
// id keeps the theme's, and picking one in the editor switches the live preview.
import { test, expect } from '@playwright/test'
import { NOW, SLUG, stubEditor, stubInvitation } from './stub.js'

async function open(page, overrides) {
  await page.clock.setFixedTime(NOW)
  await stubInvitation(page, overrides)
  await page.goto(`/${SLUG}?to=Budi`)
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 20_000 })
  await page.locator('.pk-open-btn').click()
  await expect(page.locator('.pk-opening')).toHaveCount(0, { timeout: 10_000 })
}

const family = (page, sel) => page.locator(sel).first().evaluate(el => getComputedStyle(el).fontFamily)

test('a pairing sets the names and titles; the face actually loads', async ({ page }) => {
  await open(page, { theme: 'floral', font_choice: 'romantis' })
  await expect(page.locator('.pk-root')).toHaveAttribute('data-font', 'romantis')
  expect(await family(page, '.hero-bride')).toContain('VV Great Vibes')
  expect(await family(page, '.section-title')).toMatch(/VV (Great Vibes|Cormorant)/)   // the pack decides which voice titles use
  await expect.poll(() => page.evaluate(() => document.fonts.check("40px 'VV Great Vibes'"))).toBe(true)
})

test('an unknown pairing keeps the theme fonts', async ({ page }) => {
  await open(page, { theme: 'floral', font_choice: 'tidak-ada' })
  await expect(page.locator('.pk-root')).not.toHaveAttribute('data-font')
  expect(await family(page, '.hero-bride')).not.toContain('VV ')
})

test('picking a pairing in the editor switches the preview and saves', async ({ page }) => {
  const state = await stubEditor(page)
  await page.goto(`/dashboard/${SLUG}/edit`)
  await expect(page.locator('.ed-bar')).toBeVisible()
  test.skip(await page.locator('.ed-bottom').isVisible(), 'desktop: the preview sits beside the form')
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]')
  await expect(preview.locator('.pk-root')).toBeVisible({ timeout: 15_000 })
  // The editor shows one step at a time; the pairings live in Tampilan.
  await page.locator('.ed-rail-steps a:visible, .ed-nav a:visible').filter({ hasText: /ampilan/ }).first().click()
  await page.getByRole('radio', { name: /Prasasti/ }).click()
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-font', 'prasasti')
  await expect.poll(() => state.font_choice).toBe('prasasti')
  await page.getByRole('radio', { name: /Sesuai tema/ }).click()
  await expect(preview.locator('.pk-root')).not.toHaveAttribute('data-font')
})
