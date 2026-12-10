"""Which paid features an invitation may use.

Every feature is included in the one paid plan except the ones sold as add-ons
(AddOn). Gated code calls has_feature(), so a new add-on only touches this
file and the view that enforces it."""

FEATURES = (
    'personalised_preview',  # guest name in the link preview (/<slug>/<code>)
    'wa_blast',              # WhatsApp send queue and templates
    'guest_import',          # paste / CSV guest import
    'open_tracking',         # "opened" state per guest
    'guest_book',            # the usher link for the ushers (add-on "buku-tamu")
    'photobooth',            # the guests' photo frames on /<slug>/photobooth (add-on "photobooth")
)

# Feature -> the add-on that unlocks it. Invitations on the retired Bisnis plan
# and the demos keep everything.
ADDON_FEATURES = {'guest_book': 'buku-tamu', 'photobooth': 'photobooth'}


def has_feature(invitation, key):
    if key not in FEATURES:
        raise KeyError(f'unknown feature {key!r}')
    addon = ADDON_FEATURES.get(key)
    if not addon or addon in (invitation.addons or []) or invitation.tier == 'bisnis':
        return True
    from . import themes
    return any(t.get('demoSlug') == invitation.slug for t in themes.entries().values())


def features(invitation):
    """For the dashboard API: {key: bool}."""
    return {key: has_feature(invitation, key) for key in FEATURES}
