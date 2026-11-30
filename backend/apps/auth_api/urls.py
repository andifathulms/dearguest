from django.urls import path
from .views import (
    CookieRefreshView, DeleteAccountView, LogoutView, ReauthView, RegisterView, MeView, ThrottledLoginView,
    PasswordResetView, PasswordResetConfirmView, GoogleLoginView,
)

urlpatterns = [
    path('login/', ThrottledLoginView.as_view()),
    path('refresh/', CookieRefreshView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('reauth/', ReauthView.as_view()),
    path('delete-account/', DeleteAccountView.as_view()),
    path('register/', RegisterView.as_view()),
    path('google/', GoogleLoginView.as_view()),
    path('me/', MeView.as_view()),
    path('password-reset/', PasswordResetView.as_view()),
    path('password-reset-confirm/', PasswordResetConfirmView.as_view()),
]
