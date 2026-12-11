// The editor's live preview follows theme and photo-filter changes: the
// preview re-renders from the draft at once, and the change autosaves.
// Uses a stateful stub backend (stub.js): PATCH updates what the next GET returns.
import fs from 'fs'
import { test, expect } from '@playwright/test'
import { SLUG, stubEditor } from './stub.js'

const FIXTURE = JSON.parse(fs.readFileSync(new URL('./fixtures/invitation.json', import.meta.url), 'utf8'))

test('live preview follows theme and photo-filter changes', async ({ page }) => {
  const state = await stubEditor(page)
  await page.goto(`/dashboard/${SLUG}/edit`)
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]')
  await expect(page.locator('.ed-bar')).toBeVisible()

  // Desktop shows the preview beside the form. Phones switch between the form
  // and a full-screen preview with the bottom bar's Edit / Pratinjau.
  const phone = await page.locator('.ed-bottom').isVisible()
  const show = async () => { if (phone) await page.getByRole('button', { name: 'Pratinjau', exact: true }).click() }
  const edit = async change => {
    if (phone) await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await change()
    await show()
  }

  // One step on screen at a time: open "Tema & tampilan" (rail) or "Tampilan" (tabs).
  // Wide screens have the rail; below 1200px the step bar opens a sheet of steps.
  const openStep = async re => {
    if (!(await page.locator('.ed-rail-steps a:visible').count())) await page.locator('.ed-stepbar').click()
    await page.locator('.ed-rail-steps a:visible, .ed-nav a:visible').filter({ hasText: re }).first().click()
  }

  await show()
  // The pack renders in the preview, without the opening gate. (On phones the
  // preview first loads here, a whole invitation from cold: allow it longer.)
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-photo-filter', 'none', { timeout: 15_000 })
  await expect(preview.locator('.pk-opening')).toHaveCount(0)

  // Photo filter: offered for this pack; the preview follows, and it saves.
  await edit(async () => { await openStep(/ampilan/); await page.selectOption('#set-filter', 'bw') })
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-photo-filter', 'bw')
  await expect(preview.locator('.pk-hero-portrait .profile-photo')).toHaveCSS('filter', /grayscale\(1\)/)
  await expect.poll(() => state.photo_filter).toBe('bw')
  await expect(page.locator('.ed-save.ok')).toBeVisible()

  // Theme: picked from the preview grid (floral sits past the folded first rows).
  const pickTheme = async name => {
    await openStep(/ampilan/)
    await page.getByRole('group', { name: 'Kategori tema' }).getByRole('button', { name: 'Taman & Bunga' }).click()
    await page.getByRole('radio', { name, exact: true }).click()
  }
  await edit(() => pickTheme('Merah Anggur'))
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-pack', 'floral')
  await expect.poll(() => state.theme).toBe('floral')

  await edit(() => pickTheme('Taman Sage'))
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-pack', 'sage')
  await expect.poll(() => state.theme).toBe('sage')
})

// A step in the rail lands the form and the preview on that section with one
// click (the preview used to scroll the editor page too, cutting its scroll
// short), and an event's map link reaches the preview before it's saved.
test('a step click lands both sides; an unsaved map link shows in the preview', async ({ page }) => {
  test.skip(!(page.viewportSize().width >= 1200), 'the step rail is for wide screens')
  await stubEditor(page)
  await page.goto(`/dashboard/${SLUG}/edit`)
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]')
  await expect(preview.locator('.pk-root')).toBeVisible({ timeout: 15_000 })

  await page.locator('.ed-rail-steps').getByRole('link', { name: 'Galeri' }).click()
  const topH = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ed')).getPropertyValue('--ed-top-h')))
  await expect.poll(() => page.locator('#sec-galeri').evaluate(el => Math.round(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThanOrEqual(topH + 96)   // one step on screen: under the header and the "Langkah n dari 8" line
  await expect.poll(() => page.locator('#sec-galeri').evaluate(el => Math.round(el.getBoundingClientRect().top)))
    .toBeGreaterThanOrEqual(topH - 40)
  await expect(page.locator('.ed-rail-steps [aria-current="true"]')).toHaveText('Galeri')
  await expect.poll(() => preview.locator('.gallery-section').evaluate(el => Math.round(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(80)

  await page.locator('.ed-rail-steps').getByRole('link', { name: 'Acara' }).click()
  await page.locator('#sec-acara .ed-item-toggle').first().click()
  await page.fill('#evt-0-maps', 'Gedung Graha https://maps.app.goo.gl/AbCdEf123')
  await expect(page.locator('#sec-acara')).toContainText('Link Google Maps terbaca')
  await expect(preview.locator('a.event-maps-link[href="https://maps.app.goo.gl/AbCdEf123"]').first()).toBeAttached()
})

test('photos added while the preview shows the gallery appear at once', async ({ page }) => {
  await stubEditor(page)
  await page.goto(`/dashboard/${SLUG}/edit`)
  const preview = page.frameLocator('iframe[title="Pratinjau undangan"]')
  await expect(page.locator('.ed-bar')).toBeVisible()
  test.skip(await page.locator('.ed-bottom').isVisible(), 'desktop: the preview sits beside the form')
  // The reveal state is framer-motion logic, the same in every engine; headless WebKit's
  // in-view check inside an iframe is unreliable here (it fires in some runs, not others).
  test.skip(test.info().project.name.startsWith('webkit'), 'Chromium covers the logic')
  await expect(preview.locator('.pk-root')).toBeVisible({ timeout: 15_000 })
  const post = msg => page.evaluate(m => document.querySelector('iframe[title="Pratinjau undangan"]')
    .contentWindow.postMessage(m, location.origin), msg)
  // One photo, revealed in view; then the couple adds four more.
  await post({ type: 'vv:draft', invitation: { ...FIXTURE, theme: 'floral', photos: FIXTURE.photos.slice(0, 1) } })
  await post({ type: 'vv:focus', section: 'galeri' })
  // the section fades in first, then its photos (WebKit takes ~3 s here)
  await expect(preview.locator('.gallery-item').first()).toHaveCSS('opacity', '1', { timeout: 15_000 })
  await post({ type: 'vv:draft', invitation: { ...FIXTURE, theme: 'floral', photos: FIXTURE.photos } })
  await expect(preview.locator('.gallery-item')).toHaveCount(FIXTURE.photos.length)
  for (const item of await preview.locator('.gallery-item').all()) await expect(item).toHaveCSS('opacity', '1')
})

test('lists save themselves; a delete can be undone, then goes', async ({ page }) => {
  test.skip(test.info().project.name !== 'chromium-1440', 'behaviour, not layout: one project is enough')
  await stubEditor(page)
  const calls = []
  let nextId = 900
  await page.route(url => /\/stories\//.test(url.pathname), route => {
    const req = route.request()
    calls.push(`${req.method()} ${new URL(req.url()).pathname.replace(/.*stories\//, 'stories/')}`)
    if (req.method() === 'DELETE') return route.fulfill({ status: 204, body: '' })
    const body = JSON.parse(req.postData() || '{}')
    return route.fulfill({ status: req.method() === 'POST' ? 201 : 200, json: { id: body.id || nextId++, photo: null, photo_meta: null, ...body } })
  })
  await page.goto(`/dashboard/${SLUG}/edit#sec-kisah`)
  const card = page.locator('#sec-kisah')
  await card.getByRole('button', { name: /Tambah kisah|Pertama bertemu/ }).first().click()
  const row = card.locator('.ed-item').last()
  await row.getByLabel('Judul').fill('Pertama bertemu')
  await expect(row.locator('.ed-row-state')).toContainText('Cerita')            // not yet complete: says what it needs
  await row.getByLabel('Cerita').fill('Di perpustakaan kampus.')
  await expect.poll(() => calls.filter(c => c.startsWith('POST')).length).toBe(1)  // saved on its own, once
  await expect(row.locator('.ed-row-state')).toHaveCount(0)
  await expect(page.locator('.ed-save')).toContainText('Tersimpan')

  const count = await card.locator('.ed-item').count()
  await row.getByRole('button', { name: 'Hapus' }).click()
  await expect(card.locator('.ed-item')).toHaveCount(count - 1)
  await page.locator('.ed-toast').getByRole('button', { name: 'Urungkan' }).click()
  await expect(card.locator('.ed-item')).toHaveCount(count)                     // back, and nothing was deleted
  expect(calls.some(c => c.startsWith('DELETE'))).toBe(false)

  await card.locator('.ed-item').last().getByRole('button', { name: 'Hapus' }).click()
  await expect.poll(() => calls.some(c => c.startsWith('DELETE')), { timeout: 9_000 }).toBe(true)
})
