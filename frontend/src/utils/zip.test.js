import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crc32, zip } from './zip.js'

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926)
})

test('a zip holds every file, stored, with its name', async () => {
  const files = [{ name: 'a.jpg', data: new Uint8Array([1, 2, 3]) }, { name: 'foto/b.jpg', data: new Uint8Array(1000).fill(7) }]
  const bytes = new Uint8Array(await zip(files).arrayBuffer())
  const view = new DataView(bytes.buffer)
  assert.equal(view.getUint32(0, true), 0x04034b50)
  const end = bytes.length - 22
  assert.equal(view.getUint32(end, true), 0x06054b50)
  assert.equal(view.getUint16(end + 10, true), 2)
  assert.equal(bytes.length, (30 + 5 + 3) + (30 + 10 + 1000) + (46 + 5) + (46 + 10) + 22)
})
