// A theme's pack (tokens, fonts, art) outside the invitation page: the
// photobooth page dresses itself in it. Same chunks ThemeRenderer loads, so a
// guest coming from the invitation already has it.
import { getTheme } from './registry.js'

const packModules = import.meta.glob('./packs/*/index.js')

// { id, pack } for a theme id, or null when it has no pack folder.
export async function loadPack(themeId) {
  const entry = getTheme(themeId)
  const load = entry && packModules[`./packs/${entry.pack.dir}/index.js`]
  if (!load) return null
  const { default: pack } = await load()
  return { id: entry.id, pack }
}
