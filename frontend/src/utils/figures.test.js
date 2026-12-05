import test from 'node:test'
import assert from 'node:assert/strict'
import { figureSet, figureSets, figureSlot, hasCouplePhotos } from '../themes/packs/_system/figures.js'

const slots = suffixes => Object.fromEntries(suffixes.flatMap(s =>
  ['couple', 'bride', 'groom'].map(p => [`figure-${p}${s}`, { src: `${p}${s}.webp` }])))
const both = { slots: slots(['', '-hijab']), figureDefault: 'figure_hijab' }
const plainOnly = { slots: slots(['']) }
const none = { slots: {} }

test('lists the sets, the theme default first', () => {
  assert.deepEqual(figureSets(both), ['figure_hijab', 'figure'])
  assert.deepEqual(figureSets(plainOnly), ['figure'])
  assert.deepEqual(figureSets(none), [])
})
test('auto: figures until there are photos, the default set', () => {
  assert.equal(figureSet(both, 'auto', false), 'figure_hijab')
  assert.equal(figureSet(both, undefined, false), 'figure_hijab')
  assert.equal(figureSet(both, 'auto', true), null)
  assert.equal(figureSet(none, 'auto', false), null)
})
test('a chosen set shows even with photos, and falls back when missing', () => {
  assert.equal(figureSet(both, 'figure', true), 'figure')
  assert.equal(figureSet(plainOnly, 'figure_hijab', false), null)
  assert.equal(figureSet(both, 'photo', false), null)
})
test('names the slot of each part', () => {
  assert.equal(figureSlot(both, 'figure_hijab', 'bride'), 'figure-bride-hijab')
  assert.equal(figureSlot(both, null, 'bride'), null)
})
test('knows when the couple has photos', () => {
  assert.equal(hasCouplePhotos({ couple: {} }), false)
  assert.equal(hasCouplePhotos({ couple: { groom_photo: 'g.jpg' } }), true)
  assert.equal(hasCouplePhotos({ hero_photo: 'h.jpg', couple: {} }), true)
})
