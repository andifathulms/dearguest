// The theme's painted bride and groom (prompts/figures), shown in place of the
// couple's photos. Each set is one painting of the two, cut into three slots:
//   figure-couple, figure-bride, figure-groom                      the 'figure' set
//   figure-couple-hijab, figure-bride-hijab, figure-groom-hijab    the 'figure_hijab' set
// Invitation.portrait_style picks what shows:
//   'auto'          photos once the couple has uploaded any; until then the
//                   theme's figures (its theme.json "figureDefault" set first)
//   'photo'         always the photos (or the attire objects, without photos)
//   'figure', 'figure_hijab'   that set
// A theme without the set asked for shows the photos, or its attire, as before.
const SUFFIX = { figure: '', figure_hijab: '-hijab' }

const hasSet = (manifest, style) => SUFFIX[style] !== undefined && Boolean(manifest?.slots?.[`figure-couple${SUFFIX[style]}`])

// The figure sets this theme has, its default first.
export function figureSets(manifest) {
  const sets = Object.keys(SUFFIX).filter(style => hasSet(manifest, style))
  const first = manifest?.figureDefault
  return sets.includes(first) ? [first, ...sets.filter(s => s !== first)] : sets
}

// The set to show for this invitation, or null for the photos.
export function figureSet(manifest, style, hasPhotos) {
  if (style === 'figure' || style === 'figure_hijab') return hasSet(manifest, style) ? style : null
  if (style === 'photo' || hasPhotos) return null
  return figureSets(manifest)[0] || null   // 'auto' (or unset) without photos
}

// The slot for one part ('couple', 'bride' or 'groom') of a set, or null.
export const figureSlot = (manifest, set, part) =>
  set && manifest?.slots?.[`figure-${part}${SUFFIX[set]}`] ? `figure-${part}${SUFFIX[set]}` : null

// Has the couple uploaded any portrait? ('auto' switches to photos then.)
export const hasCouplePhotos = invitation =>
  Boolean(invitation?.hero_photo || invitation?.couple?.bride_photo || invitation?.couple?.groom_photo)
