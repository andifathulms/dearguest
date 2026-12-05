// One sound at a time (utils/mediaFocus.js, MusicPlayer): the music pauses while the
// tab is hidden and while a gallery video plays, and picks up after. The couple can
// put the videos after the photos (gallery_videos_place). Assertions only.
import { test, expect } from '@playwright/test'
import { NOW, SLUG, stubInvitation } from './stub.js'

test.skip(({ viewport, browserName }) => viewport.width !== 390 || browserName !== 'chromium', 'behaviour, one browser')

// one second of silence, as a WAV
function silence() {
  const rate = 8000, n = rate
  const b = Buffer.alloc(44 + n)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34)
  b.write('data', 36); b.writeUInt32LE(n, 40); b.fill(128, 44)
  return b
}

// A stand-in YouTube player: it reports "playing" when it loads, and "paused" when
// the test posts it a 'pause'.
const PLAYER = `<body style="margin:0;background:#111"><script>
  const say = s => parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { playerState: s } }), '*')
  addEventListener('message', e => { if (e.data === 'pause') say(2); else if (String(e.data).includes('listening')) say(1) })
</script></body>`

async function open(page) {
  await page.clock.setFixedTime(NOW)
  await page.route('**/test-music.wav', r => r.fulfill({ body: silence(), contentType: 'audio/wav' }))
  await page.route(/^https:\/\/i\.ytimg\.com\//, r => r.fulfill({ status: 404 }))
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\/embed\//, r => r.fulfill({ contentType: 'text/html', body: PLAYER }))
  await stubInvitation(page, {
    theme: 'sage', music_file: '/test-music.wav',
    gallery_videos: ['https://youtu.be/abcDEF12345'], gallery_videos_place: 'after',
  })
  await page.goto(`/${SLUG}`)
  await expect(page.locator('.pk-root')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.pk-opening')).toHaveAttribute('data-state', 'done', { timeout: 20_000 })
  await page.locator('.pk-open-btn').click()   // opening the invitation starts the music
  await expect(page.locator('.pk-opening')).toHaveCount(0, { timeout: 10_000 })
}

const audio = page => page.locator('audio')
const playing = page => audio(page).evaluate(el => !el.paused && !el.muted)

test('the music pauses for a hidden tab and a playing video, and comes back', async ({ page }) => {
  await open(page)
  await expect.poll(() => playing(page)).toBe(true)

  const setHidden = hidden => page.evaluate(h => {
    Object.defineProperty(document, 'hidden', { value: h, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await setHidden(true)
  await expect.poll(() => audio(page).evaluate(el => el.paused)).toBe(true)
  await setHidden(false)
  await expect.poll(() => playing(page)).toBe(true)

  const tile = page.locator('.gallery-video')
  await tile.scrollIntoViewIfNeeded()
  await tile.locator('button.live-play').click()
  await expect(tile.locator('iframe')).toBeVisible()
  await expect.poll(() => audio(page).evaluate(el => el.paused)).toBe(true)
  // the guest pauses the video: the music comes back
  await page.frameLocator('.gallery-video iframe').locator('body').evaluate(() => window.postMessage('pause', '*'))
  await expect.poll(() => playing(page)).toBe(true)
})

test('the videos can sit after the photos', async ({ page }) => {
  await open(page)
  const order = await page.locator('.gallery-section').evaluate(s =>
    [...s.children].map(c => c.className).filter(c => /gallery-(grid|videos)/.test(c)))
  expect(order[0]).toMatch(/gallery-grid/)
  expect(order[1]).toMatch(/gallery-videos/)
})
