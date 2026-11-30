// The editor's live preview follows theme and photo-filter changes: the
// preview re-renders from the draft at once, and the change autosaves.
// Uses a stateful stub backend (stub.js): PATCH updates what the next GET returns.
import { test, expect } from '@playwright/test'
import { SLUG, stubEditor } from './stub.js'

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

  await show()
  // The pack renders in the preview, without the opening gate. (On phones the
  // preview first loads here, a whole invitation from cold: allow it longer.)
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-photo-filter', 'none', { timeout: 15_000 })
  await expect(preview.locator('.pk-opening')).toHaveCount(0)

  // Photo filter: offered for this pack; the preview follows, and it saves.
  await edit(() => page.selectOption('#set-filter', 'bw'))
  await expect(preview.locator('.pk-root')).toHaveAttribute('data-photo-filter', 'bw')
  await expect(preview.locator('.pk-hero-portrait .profile-photo')).toHaveCSS('filter', /grayscale\(1\)/)
  await expect.poll(() => state.photo_filter).toBe('bw')
  await expect(page.locator('.ed-save.ok')).toBeVisible()

  // Theme: picked from the preview grid (floral sits past the folded first rows).
  const pickTheme = async name => {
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
