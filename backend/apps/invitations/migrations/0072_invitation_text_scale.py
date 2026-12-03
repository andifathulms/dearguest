from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('invitations', '0071_story_photo'),
    ]

    operations = [
        migrations.AddField(
            model_name='invitation',
            name='text_scale',
            field=models.PositiveSmallIntegerField(default=100),
        ),
    ]
