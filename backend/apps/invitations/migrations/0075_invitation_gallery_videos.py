import apps.invitations.models
from django.db import migrations, models


class Migration(migrations.Migration):
    """Additive: video links in the gallery."""

    dependencies = [
        ('invitations', '0074_invitation_portrait_style'),
    ]

    operations = [
        migrations.AddField(
            model_name='invitation',
            name='gallery_videos',
            field=models.JSONField(blank=True, default=list, validators=[apps.invitations.models.validate_gallery_videos]),
        ),
    ]
