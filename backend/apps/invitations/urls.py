from django.urls import path

from . import blog, blog_views
from .csp import CSPReportView
from .funnel import FunnelVisitView
from .gifts import GiftConfirmCreateView, MyGiftDetail, MyGiftList
from .headcount import HeadcountView
from .usher import (
    GuestbookCsvView, MyUsherView, UsherArrivalsView, UsherCheckInView, UsherGuestView, UsherHomeView,
    UsherUndoView, UsherWalkInView,
)
from .marketing import MarketingView
from .views import (
    InvitationDetailView,
    RSVPCreateView,
    RSVPListView,
    RSVPCsvView,
    PublicGuestView,
    WishesListView,
    GuestListCreateView,
    GuestDetailView,
    GuestImportView,
    GuestOpenView,
    CouponValidateView,
    EventCalendarView,
    MusicPresetListView,
)
from .editor_views import (
    ExportView,
    MyInvitationsView,
    MyInvitationDetailView,
    MusicPresetSelectView,
    RequestActivationView,
    ActivateView,
    MyVoucherView,
    SlugCheckView,
    MyCoupleView,
    EventListCreate,
    EventDetail,
    StoryListCreate,
    StoryDetail,
    PhotoListCreate,
    PhotoDetail,
    BankAccountListCreate,
    BankAccountDetail,
    MyWishList,
    MyWishDetail,
)

urlpatterns = [
    path('csp-report/', CSPReportView.as_view()),
    path('funnel/visit/', FunnelVisitView.as_view()),
    path('site/marketing/', MarketingView.as_view()),
    path('invitations/<slug:slug>/', InvitationDetailView.as_view()),
    path('invitations/<slug:slug>/rsvp/', RSVPCreateView.as_view()),
    path('invitations/<slug:slug>/rsvps/', RSVPListView.as_view()),
    path('invitations/<slug:slug>/rsvps.csv', RSVPCsvView.as_view()),
    path('invitations/<slug:slug>/headcount/', HeadcountView.as_view()),
    path('invitations/<slug:slug>/guestbook.csv', GuestbookCsvView.as_view()),
    # Mode Penerima Tamu: the ushers' token link (usher.py).
    path('usher/<str:token>/', UsherHomeView.as_view()),
    path('usher/<str:token>/checkin/', UsherCheckInView.as_view()),
    path('usher/<str:token>/walkin/', UsherWalkInView.as_view()),
    path('usher/<str:token>/guests/<int:pk>/', UsherGuestView.as_view()),
    path('usher/<str:token>/guests/<int:pk>/undo/', UsherUndoView.as_view()),
    path('usher/<str:token>/arrivals/', UsherArrivalsView.as_view()),
    path('invitations/<slug:slug>/guest/<str:code>/', PublicGuestView.as_view()),
    path('invitations/<slug:slug>/guest/<str:code>/open/', GuestOpenView.as_view()),
    path('invitations/<slug:slug>/wishes/', WishesListView.as_view()),
    path('invitations/<slug:slug>/gift/', GiftConfirmCreateView.as_view()),
    path('invitations/<slug:slug>/events/<int:pk>/calendar.ics', EventCalendarView.as_view()),
    path('coupons/validate/', CouponValidateView.as_view()),
    path('blog/', blog.ArticleListView.as_view()),
    path('blog/<slug:slug>/', blog.ArticleDetailView.as_view()),
    path('blog/<slug:slug>/view/', blog_views.ArticleViewView.as_view()),
    path('music-presets/', MusicPresetListView.as_view()),
    path('invitations/<slug:slug>/guests/', GuestListCreateView.as_view()),
    path('invitations/<slug:slug>/guests/import/', GuestImportView.as_view()),
    path('invitations/<slug:slug>/guests/<int:pk>/', GuestDetailView.as_view()),

    # ===== Editor (authenticated, owner-scoped, multi-invitation) =====
    path('my/slug-check/', SlugCheckView.as_view()),
    path('my/invitations/', MyInvitationsView.as_view()),
    path('my/invitations/<slug:slug>/', MyInvitationDetailView.as_view()),
    path('my/invitations/<slug:slug>/export.zip', ExportView.as_view()),
    path('my/invitations/<slug:slug>/request-activation/', RequestActivationView.as_view()),
    path('my/invitations/<slug:slug>/activate/', ActivateView.as_view()),
    path('my/invitations/<slug:slug>/voucher/', MyVoucherView.as_view()),
    path('my/invitations/<slug:slug>/music-preset/', MusicPresetSelectView.as_view()),
    path('my/invitations/<slug:slug>/couple/', MyCoupleView.as_view()),
    path('my/invitations/<slug:slug>/wishes/', MyWishList.as_view()),
    path('my/invitations/<slug:slug>/wishes/<int:pk>/', MyWishDetail.as_view()),
    path('my/invitations/<slug:slug>/usher/', MyUsherView.as_view()),
    path('my/invitations/<slug:slug>/gifts/', MyGiftList.as_view()),
    path('my/invitations/<slug:slug>/gifts/<int:pk>/', MyGiftDetail.as_view()),
    path('my/invitations/<slug:slug>/events/', EventListCreate.as_view()),
    path('my/invitations/<slug:slug>/events/<int:pk>/', EventDetail.as_view()),
    path('my/invitations/<slug:slug>/stories/', StoryListCreate.as_view()),
    path('my/invitations/<slug:slug>/stories/<int:pk>/', StoryDetail.as_view()),
    path('my/invitations/<slug:slug>/photos/', PhotoListCreate.as_view()),
    path('my/invitations/<slug:slug>/photos/<int:pk>/', PhotoDetail.as_view()),
    path('my/invitations/<slug:slug>/bank-accounts/', BankAccountListCreate.as_view()),
    path('my/invitations/<slug:slug>/bank-accounts/<int:pk>/', BankAccountDetail.as_view()),
]
