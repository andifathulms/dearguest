import { describe, expect, it } from 'vitest'
import { figureSet, figureSets, figureSlot, hasCouplePhotos } from '../themes/packs/_system/figures.js'

const slots = suffixes => Object.fromEntries(suffixes.flatMap(s =>
  ['couple', 'bride', 'groom'].map(p => [`figure-${p}${s}`, { src: `${p}${s}.webp` }])))
const both = { slots: slots(['', '-hijab']), figureDefault: 'figure_hijab' }
const plainOnly = { slots: slots(['']) }
const none = { slots: {} }

describe('figures', () => {
  it('lists the sets, the theme default first', () => {
    expect(figureSets(both)).toEqual(['figure_hijab', 'figure'])
    expect(figureSets(plainOnly)).toEqual(['figure'])
    expect(figureSets(none)).toEqual([])
  })
  it('auto: figures until there are photos, the default set', () => {
    expect(figureSet(both, 'auto', false)).toBe('figure_hijab')
    expect(figureSet(both, undefined, false)).toBe('figure_hijab')
    expect(figureSet(both, 'auto', true)).toBe(null)
    expect(figureSet(none, 'auto', false)).toBe(null)
  })
  it('a chosen set shows even with photos, and falls back when missing', () => {
    expect(figureSet(both, 'figure', true)).toBe('figure')
    expect(figureSet(plainOnly, 'figure_hijab', false)).toBe(null)
    expect(figureSet(both, 'photo', false)).toBe(null)
  })
  it('names the slot of each part', () => {
    expect(figureSlot(both, 'figure_hijab', 'bride')).toBe('figure-bride-hijab')
    expect(figureSlot(both, null, 'bride')).toBe(null)
  })
  it('knows when the couple has photos', () => {
    expect(hasCouplePhotos({ couple: {} })).toBe(false)
    expect(hasCouplePhotos({ couple: { groom_photo: 'g.jpg' } })).toBe(true)
    expect(hasCouplePhotos({ hero_photo: 'h.jpg', couple: {} })).toBe(true)
  })
})
