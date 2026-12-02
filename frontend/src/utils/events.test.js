// Same cases as backend tests/test_audience.py: who sees which event.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eventsFor, primaryEvent, seesEvent } from './events.js'

const events = [
  { id: 1, is_primary: true, groups: ['Keluarga'] },
  { id: 2, groups: ['keluarga', 'Kantor'] },
  { id: 3, groups: ['Teman'] },
  { id: 4, groups: [] },
]

test('a guest sees their groups and the events for everyone', () => {
  assert.deepEqual(eventsFor(events, ' KELUARGA ').map(e => e.id), [1, 2, 4])
  assert.deepEqual(eventsFor(events, 'kantor').map(e => e.id), [2, 4])
  assert.deepEqual(eventsFor(events, '').map(e => e.id), [4])
})

test('a general link sees only the events for everyone', () => {
  assert.deepEqual(eventsFor(events, null).map(e => e.id), [4])
  assert.equal(seesEvent({ id: 5 }, null), true)   // older data without groups
})

test('the countdown falls back to the first visible event', () => {
  assert.equal(primaryEvent(eventsFor(events, 'Kantor')).id, 2)
})

test('an invited-only event without groups is only for guests picked for it', () => {
  const list = [{ id: 1, invited_only: true, groups: [] }, { id: 2, groups: [] }]
  assert.deepEqual(eventsFor(list, null).map(e => e.id), [2])
  assert.deepEqual(eventsFor(list, { group: 'Keluarga' }).map(e => e.id), [2])
  assert.deepEqual(eventsFor(list, { group: '', event_ids: [1] }).map(e => e.id), [1])
})

test("a guest's picked events win over their group", () => {
  assert.deepEqual(eventsFor(events, { group: 'Keluarga', event_ids: [3] }).map(e => e.id), [3])
  assert.deepEqual(eventsFor(events, { group: 'Teman', event_ids: null }).map(e => e.id), [3, 4])
})
