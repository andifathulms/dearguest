from django.test import TestCase


class ShortlistPreviewTests(TestCase):
    """/tema?pilihan=a,b for link-preview crawlers: tags, and an image of the covers."""

    def test_tags_name_the_chosen_themes(self):
        res = self.client.get('/tema', {'pilihan': 'sage,javanese,nope,sage'})
        self.assertEqual(res.status_code, 200)
        html = res.content.decode()
        self.assertIn('Pilihan tema undangan kita', html)
        self.assertIn('/og/pilihan/sage.javanese.jpg', html)   # unknown and repeated ids dropped
        self.assertIn('Taman Sage', html)

    def test_no_choice_is_the_plain_gallery(self):
        html = self.client.get('/tema').content.decode()
        self.assertNotIn('/og/pilihan/', html)

    def test_image_is_a_jpeg_of_at_most_three(self):
        res = self.client.get('/og/pilihan/sage.javanese.minang.floral.jpg')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res['Content-Type'], 'image/jpeg')
        self.assertTrue(res.content.startswith(b'\xff\xd8'))
        self.assertEqual(self.client.get('/og/pilihan/nope.jpg').status_code, 404)
