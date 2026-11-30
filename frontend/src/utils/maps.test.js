import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readMapsInput, previewMapUrls } from './maps.js'

test('accepts what the server accepts', () => {
  assert.deepEqual(readMapsInput(''), { link: '', coords: null })
  assert.deepEqual(readMapsInput('-7.8038, 110.3624'), { link: '', coords: ['-7.803800', '110.362400'] })
  assert.deepEqual(readMapsInput('maps.app.goo.gl/AbCdEf123'), { link: 'https://maps.app.goo.gl/AbCdEf123', coords: null })
  assert.deepEqual(readMapsInput('https://www.google.com/maps/place/X/@-7.79,110.35,17z/data=!3d-7.8038203!4d110.3623919').coords,
    ['-7.803820', '110.362392'])
  assert.deepEqual(readMapsInput('https://www.google.com/maps/search/-5.1477,+119.4327').coords, ['-5.147700', '119.432700'])
})

test('finds the link in shared text', () => {
  assert.equal(readMapsInput('Baruga\nJl. Sultan Alauddin\nhttps://maps.app.goo.gl/AbCdEf123').link, 'https://maps.app.goo.gl/AbCdEf123')
  assert.equal(readMapsInput('Baruga https://maps.app.goo.gl/AbCdEf123.').link, 'https://maps.app.goo.gl/AbCdEf123')
})

test('refuses embed code and other sites', () => {
  assert.match(readMapsInput('<iframe src="https://www.google.com/maps/embed"></iframe>').error, /embed/)
  for (const raw of ['https://evil.example/maps', 'https://www.google.com/search?q=x', 'Masjid Gedhe', '95, 110']) {
    assert.ok(readMapsInput(raw).error, raw)
  }
})

test('preview urls match the server', () => {
  assert.deepEqual(previewMapUrls({ maps_link: '-7.782146, 110.402654', venue_name: 'G', address: 'A' }), {
    maps_url: 'https://www.google.com/maps/search/?api=1&query=-7.782146,110.402654',
    embed_url: 'https://www.google.com/maps?q=-7.782146%2C110.402654&z=16&output=embed',
  })
  const short = previewMapUrls({ maps_link: 'https://maps.app.goo.gl/AbCdEf123', venue_name: 'Gedung Graha', address: 'Jl. Sudirman 45' })
  assert.equal(short.maps_url, 'https://maps.app.goo.gl/AbCdEf123')
  assert.ok(short.embed_url.startsWith('https://www.google.com/maps?q=Gedung+Graha'))
  assert.deepEqual(previewMapUrls({ maps_link: '', venue_name: '', address: '' }), { maps_url: '', embed_url: '' })
})
