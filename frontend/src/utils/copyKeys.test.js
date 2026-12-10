// Every copy key the code asks for with t('…') must exist in the copy, or the page shows the bare key
// (December 2026: removing the Instagram-story copy also removed story.title, the "Kisah Kami" heading).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..')

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(js|jsx)$/.test(name) && !name.endsWith('.test.js') ? [path] : []
  })
}

test('every t() key used in the code exists in the copy', () => {
  const copy = JSON.parse(readFileSync(join(SRC, 'copy', 'copy.json'), 'utf8'))
  const keys = new Set()
  for (const locale of Object.values(copy.locales)) {
    Object.keys(locale.base).forEach((k) => keys.add(k))
    for (const variant of Object.values(locale.variants || {})) Object.keys(variant).forEach((k) => keys.add(k))
  }
  const missing = []
  for (const file of files(SRC)) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bt\(\s*['"]([A-Za-z0-9_.]+)['"]/g)) {
      if (!keys.has(m[1])) missing.push(`${m[1]} (${file.slice(SRC.length + 1)})`)
    }
  }
  assert.deepEqual(missing, [])
})
