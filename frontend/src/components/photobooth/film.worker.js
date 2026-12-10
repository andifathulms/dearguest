// Kamera Tamu's film look off the main thread (kamera.js → develop): the shot
// arrives as an ImageBitmap, leaves as the photo and thumbnail JPEGs.
import { film } from './film.js'

self.onmessage = async ({ data }) => {
  const { id, bitmap, when, size: [w, h], thumb: [tw, th] } = data
  try {
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    film(ctx, w, h, new Date(when))
    const small = new OffscreenCanvas(tw, th)
    small.getContext('2d').drawImage(canvas, 0, 0, tw, th)
    const [photo, thumb] = await Promise.all([
      canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 }),
      small.convertToBlob({ type: 'image/jpeg', quality: 0.8 }),
    ])
    self.postMessage({ id, photo, thumb })
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) })
  }
}
