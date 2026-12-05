from django.db import migrations, models


class Migration(migrations.Migration):
    """Additive: how the couple appear (photos, or the theme's painted figures)."""

    dependencies = [
        ('invitations', '0073_testimonial_showcase'),
    ]

    operations = [
        migrations.AddField(
            model_name='invitation',
            name='portrait_style',
            field=models.CharField(choices=[('auto', 'Otomatis'), ('photo', 'Foto'), ('figure', 'Ilustrasi'), ('figure_hijab', 'Ilustrasi berhijab')], default='auto', max_length=12),
        ),
    ]
