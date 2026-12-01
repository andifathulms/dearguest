// The couple in the order the invitation prints them: the bride first, unless
// the couple chose the groom first (Couple.groom_first). Cover, hero, monogram,
// profiles and the WhatsApp text all follow it.
export function people(couple) {
  return couple?.groom_first ? ['groom', 'bride'] : ['bride', 'groom']
}

export function orderedNames(couple) {
  return people(couple).map(person => couple?.[`${person}_name`] || '')
}
