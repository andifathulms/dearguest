import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseStream, streamPhase } from './livestream.js'

test('YouTube links of every shape give the video id', () => {
  for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ?si=x',
    'https://www.youtube.com/live/dQw4w9WgXcQ?feature=share', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://m.youtube.com/embed/dQw4w9WgXcQ']) {
    assert.deepEqual([parseStream(url).platform, parseStream(url).youtubeId], ['YouTube', 'dQw4w9WgXcQ'], url)
  }
  assert.equal(parseStream('https://www.youtube.com/@andinibagus/live').youtubeId, null)   // a channel's live page: link only
})

test('other platforms are named; anything else is a plain link', () => {
  assert.equal(parseStream('https://www.instagram.com/andini.bagus/live').platform, 'Instagram')
  assert.equal(parseStream('https://us02web.zoom.us/j/123').platform, 'Zoom')
  assert.equal(parseStream('https://meet.google.com/abc-defg-hij').platform, 'Google Meet')
  assert.equal(parseStream('https://fb.watch/abc/').platform, 'Facebook')
  assert.equal(parseStream('https://example.com/stream').platform, null)
  assert.equal(parseStream('javascript:alert(1)'), null)
  assert.equal(parseStream('not a url'), null)
})

test('before, live and after the event', () => {
  const event = { start: '2026-12-12T01:00:00Z', end: '2026-12-12T03:00:00Z' }
  assert.equal(streamPhase(event, Date.parse('2026-12-12T00:00:00Z')), 'before')
  assert.equal(streamPhase(event, Date.parse('2026-12-12T00:40:00Z')), 'live')   // 20 minutes early
  assert.equal(streamPhase(event, Date.parse('2026-12-12T02:59:00Z')), 'live')
  assert.equal(streamPhase(event, Date.parse('2026-12-12T03:01:00Z')), 'after')
  assert.equal(streamPhase({ start: '2026-12-12T01:00:00Z' }, Date.parse('2026-12-12T04:30:00Z')), 'live')   // no end: 4 hours
})
