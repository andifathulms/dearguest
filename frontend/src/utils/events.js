// The event the countdown targets: the one the couple marked primary (the
// server keeps exactly one), falling back to the first for older data.
export const primaryEvent = events => (events || []).find(e => e.is_primary) || (events || [])[0] || null

// Who sees an event; the same rule as the backend's audience.py:
// 1. a guest the couple invited to chosen events (`event_ids`) sees exactly those;
// 2. otherwise an event for everyone is on every link, and an "invited only"
//    event (`invited_only`, or any `groups`) only for guests in its groups;
// 3. a general link (guest null) sees only the events for everyone.
// `guest` is { group, event_ids } or null. A plain string is read as a group,
// for older callers. Group names ignore case and extra spaces.
export const normGroup = name => String(name || '').split(/\s+/).filter(Boolean).join(' ').toLowerCase()
export const isRestricted = event => !!event.invited_only || !!event.groups?.length
const asGuest = guest => (typeof guest === 'string' ? { group: guest } : guest)
export function seesEvent(event, guest) {
  const g = asGuest(guest)
  if (g && Array.isArray(g.event_ids)) return g.event_ids.includes(event.id)
  if (!isRestricted(event)) return true
  return g != null && (event.groups || []).some(name => normGroup(name) === normGroup(g.group))
}
export const eventsFor = (events, guest) => (events || []).filter(e => seesEvent(e, guest))
