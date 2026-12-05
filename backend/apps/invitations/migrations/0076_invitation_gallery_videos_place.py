from django.db import migrations, models


class Migration(migrations.Migration):
    """Additive: the gallery's videos before or after the photos."""

    dependencies = [
        ('invitations', '0075_invitation_gallery_videos'),
    ]

    operations = [
        migrations.AddField(
            model_name='invitation',
            name='gallery_videos_place',
            field=models.CharField(choices=[('before', 'Di atas foto'), ('after', 'Di bawah foto')], default='before', max_length=6),
        ),
    ]
