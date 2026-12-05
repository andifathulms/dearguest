import { test } from 'node:test'
import assert from 'node:assert/strict'
import { youtubeState } from './mediaFocus.js'

test('youtubeState reads the embed player\'s state messages', () => {
  assert.equal(youtubeState('{"event":"infoDelivery","info":{"playerState":1}}'), true)
  assert.equal(youtubeState({ event: 'infoDelivery', info: { playerState: 3 } }), true)
  assert.equal(youtubeState('{"event":"infoDelivery","info":{"playerState":2}}'), false)
  assert.equal(youtubeState('{"event":"onStateChange","info":0}'), false)
  // not a state: ready, unstarted, cued, other fields, junk
  assert.equal(youtubeState('{"event":"onReady"}'), null)
  assert.equal(youtubeState('{"event":"infoDelivery","info":{"playerState":-1}}'), null)
  assert.equal(youtubeState('{"event":"infoDelivery","info":{"currentTime":3}}'), null)
  assert.equal(youtubeState('not json'), null)
  assert.equal(youtubeState(null), null)
})
