"""Who sees which event, and who comes to which.

One rule, in this order:
1. A guest the couple invited to chosen events (`Guest.event_ids`) sees
   exactly those.
2. Otherwise the event decides: an event for everyone is on every link; an
   "invited only" event (`invited_only`, or any `groups`) is shown only on the
   personal links of guests in one of its groups.
3. A general link, the WhatsApp group message and the generic link preview
   (no guest) show only the events for everyone.

An RSVP then says which of the guest's events they come to (`RSVP.event_ids`,
null = all of them).

Group names are matched like people type them: case and repeated spaces
don't matter. The same rule is in frontend/src/utils/events.js.

Events may be model instances or serialized dicts (the cached payload)."""


def norm(name):
    return ' '.join((name or '').split()).casefold()


def _get(event, key, default=None):
    return event.get(key, default) if isinstance(event, dict) else getattr(event, key, default)


def restricted(event):
    """True for an "invited only" event: not on the general link."""
    return bool(_get(event, 'invited_only')) or bool(_get(event, 'groups'))


def sees(event, guest):
    """True if a guest (or None: a general link) may see this event."""
    chosen = getattr(guest, 'event_ids', None) if guest is not None else None
    if chosen is not None:
        return _get(event, 'id') in chosen
    if not restricted(event):
        return True
    groups = _get(event, 'groups') or []
    return guest is not None and norm(guest.group) in {norm(g) for g in groups}


def visible_events(events, guest):
    """The events (models or dicts) the guest sees, in their order."""
    return [e for e in events if sees(e, guest)]


def default_ids(events, guest):
    """The event ids the guest would see by the events' own settings alone."""
    return [_get(e, 'id') for e in events if sees(e, _Unchosen(guest))]


def normalise_choice(ids, events, guest):
    """What to store in Guest.event_ids for a chosen list: the invitation's
    events in their order, or None when the choice is what the events' own
    settings already give (so the guest keeps following their group)."""
    order = [_get(e, 'id') for e in events]
    wanted = set(ids)
    picked = [i for i in order if i in wanted]
    return None if picked == default_ids(events, guest) else picked


def attends(rsvp, event):
    """True if this answer says the guest comes to this event (one they see)."""
    if rsvp is None or not rsvp.attending:
        return False
    return rsvp.event_ids is None or _get(event, 'id') in rsvp.event_ids


def for_guest(data, guest):
    """A serialized public invitation with the events this guest doesn't see
    removed. `groups` and `invited_only` are dropped from every event: guests
    never see the couple's group names. Works on the cached payload, so it
    never changes what the serializer (or a cache of it) holds."""
    events = [
        {k: v for k, v in e.items() if k not in ('groups', 'invited_only')}
        for e in data.get('events', []) if sees(e, guest)
    ]
    return {**data, 'events': events, 'main_event': main_event(data.get('events', []))}


def main_event(events):
    """When the couple's main event starts (the one marked primary, else the first),
    taken before the guest's filter: the countdown and the live stream count to it
    on every link, even for a guest who isn't invited to it. Only its times: no
    title, venue or address, so nothing else about an event they don't see shows."""
    e = next((e for e in events if e.get('is_primary')), events[0] if events else None)
    return {k: e.get(k) for k in ('start', 'end', 'timezone')} if e else None


class _Unchosen:
    """A guest seen through their group only, as if no events were picked."""
    event_ids = None

    def __init__(self, guest):
        self.group = getattr(guest, 'group', '') if guest is not None else ''
