from django.db import migrations, models


def mark_group_events(apps, schema_editor):
    # Events limited to groups were already "invited only": keep them so.
    Event = apps.get_model('invitations', 'Event')
    for event in Event.objects.exclude(groups=[]):
        if event.groups:
            event.invited_only = True
            event.save(update_fields=['invited_only'])


class Migration(migrations.Migration):

    dependencies = [
        ('invitations', '0069_invitation_font_choice'),
    ]

    operations = [
        migrations.AddField(
            model_name='event',
            name='invited_only',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='guest',
            name='event_ids',
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='rsvp',
            name='event_ids',
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.RunPython(mark_group_events, migrations.RunPython.noop),
    ]
