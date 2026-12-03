// Real screenshots of the editor for the landing page's "Kenapa Vowvella" section.
// The landing page shows the product as it is, so these are captured, never drawn:
// rerun after the editor changes, then `python3 scripts/build_landing_shots.py`.
//
// Uses the visual suite's stubbed API (tests/visual/packs/stub.js: the Taman Sage
// demo couple, no database). Needs a dev server:
//   PREVIEW_URL=http://localhost:5173 node scripts/capture-landing.mjs
// Writes PNGs to design/brand/shots/ (git-ignored masters).
import { mkdirSync } from 'fs'
import { chromium } from '@playwright/test'
import { SLUG, stubEditor } from '../tests/visual/packs/stub.js'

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

await browser.close()
console.log(`shots in ${OUT}`)
