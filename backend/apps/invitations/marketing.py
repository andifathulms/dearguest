"""Landing-page content the admin edits: pricing cards, couples' quotes and
where to pay (shown on the editor's publish card).

GET /api/site/marketing/ is public and read-only. The landing page falls back
to its built-in copy of the plans if this call fails, so the page never shows
an empty pricing section."""
from types import SimpleNamespace

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from . import themes
from .models import AddOn, PaymentMethod, Plan, Testimonial


def plan_data(plan):
    return {
        'slug': plan.slug,
        'name': plan.name,
        'price': plan.price,
        # A "was" price only when it is really higher than today's price.
        'compare_at_price': plan.compare_at_price if (plan.compare_at_price or 0) > plan.price else None,
        'badge': plan.badge,
        'audience': plan.audience,
        'features': plan.feature_list(),
        'cta_label': plan.cta_label,
        'is_featured': plan.is_featured,
    }


def testimonial_data(t, request=None):
    """A published quote. With its invitation: the wedding month, the invitation's
    theme when the row names none, and the link when the couple allowed it and
    guests can still open it (an expired or deactivated one drops the link)."""
    from .serializers import image_meta
    from .views import is_public
    inv = t.invitation
    theme_id = t.theme or (inv.theme if inv else '')
    entry = themes.get(theme_id) if theme_id else None
    photo = image_meta(SimpleNamespace(context={'request': request}), t.photo) if t.photo else None
    if t.photo and not photo:
        url = t.photo.url
        photo = {'fallback': request.build_absolute_uri(url) if request else url, 'srcset': '', 'width': None, 'height': None}
    return {
        'id': t.pk,
        'names': t.names,
        'city': t.city,
        'quote': t.quote,
        'theme': theme_id if entry else '',
        'theme_name': entry['name'] if entry else '',
        'photo': photo,
        'wedding_month': inv.wedding_date.strftime('%Y-%m') if inv and inv.wedding_date else None,
        'invitation_url': f'/{inv.slug}' if inv and t.show_invitation and is_public(inv) else None,
    }


def payment_data(method, request):
    return {
        'kind': method.kind,
        'label': method.label,
        'account_number': method.account_number,
        'account_name': method.account_name,
        'qris_image': request.build_absolute_uri(method.qris_image.url) if method.qris_image else None,
    }


class MarketingView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({
            'plans': [plan_data(p) for p in Plan.objects.filter(is_active=True)],
            'testimonials': [testimonial_data(t, request)
                             for t in Testimonial.objects.filter(is_published=True).select_related('invitation')],
            'addons': [{'slug': a.slug, 'name': a.name, 'description': a.description, 'price': a.price}
                       for a in AddOn.objects.filter(is_active=True)],
            'payment_methods': [payment_data(m, request) for m in PaymentMethod.objects.filter(is_active=True)],
        })
