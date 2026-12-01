"""Who may open and edit any couple's invitation: the owner, and only from the backoffice.

The owner is a superuser; the session must come from the staff login (password and
the TOTP device), which puts the `staff_otp` claim in the session's tokens
(staff_views.StaffLoginView). The same cookie then opens the couple's editor at
/dashboard/<slug>/edit, so the owner can help a couple fill theirs in. Helpers
(the Staf group) and staff signed in through the couples' login cannot.
"""
STAFF_CLAIM = 'staff_otp'


def is_admin(request):
    user = getattr(request, 'user', None)
    if not (user and user.is_authenticated and user.is_active and user.is_superuser):
        return False
    auth = getattr(request, 'auth', None)
    return bool(auth is not None and hasattr(auth, 'get') and auth.get(STAFF_CLAIM))
