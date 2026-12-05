// What search engines read about the themes: page titles, descriptions and the
// adat pages' wording. Used by the SPA (the tab title) and by the build plugin
// (scripts/marketing-pages.js, the HTML crawlers get), so the two never differ.
// No imports: the plugin runs in Node before the app is bundled.
//
// The wording here only combines each theme's reviewed description with plain
// facts about the product. Anything about the culture itself (ceremonies,
// meanings) belongs in a sourced blog article, never in these templates.

export const SITE = 'Vowvella'

export const adatPath = id => `/tema/adat/${id}`

// "Lamming Zamrud: Undangan Pernikahan Adat Bugis | Vowvella"
export function themeMeta({ name, desc, category }, adat) {
  const kind = adat ? `Undangan Pernikahan Adat ${adat.label}` : `Tema Undangan Pernikahan ${category}`
  return {
    title: `${name}: ${kind} | ${SITE}`,
    desc: adat
      ? `Tema undangan pernikahan digital adat ${adat.label}. ${desc} Nama tamu tampil di sampul; RSVP, peta, dan amplop digital sudah termasuk.`
      : `${desc} Nama tamu tampil di sampul; RSVP, peta, dan amplop digital sudah termasuk.`,
  }
}

// /tema/adat/<id>: the page for "undangan nikah adat Bugis" and the like.
export function adatMeta(adat, themes) {
  const names = themes.map(t => t.name)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}` : names[0]
  const count = themes.length > 1 ? `${themes.length} tema` : 'Tema'
  return {
    title: `Undangan Pernikahan Digital Adat ${adat.label} | ${SITE}`,
    h1: `Undangan pernikahan adat ${adat.label}`,
    desc: `${count} undangan pernikahan digital bernuansa adat ${adat.label}: ${list}. Dilukis khusus, nama setiap tamu di sampul, RSVP, peta, dan amplop digital. Coba gratis.`,
    intro: `${count} undangan digital bernuansa adat ${adat.label}, dilukis khusus untuk ${SITE}. ` +
      'Buka demonya, lihat nama kalian di sampul, lalu kirim satu tautan pribadi untuk setiap tamu lewat WhatsApp.',
  }
}
