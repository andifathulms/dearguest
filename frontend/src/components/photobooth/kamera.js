// Kamera Tamu on the guest's phone (backend kamera.py): the film look, and the
// upload straight to storage through the signed links the server hands out.
import api from '../../api/client.js'
import { drawCover } from './compose.js'

export const PHOTO_SIZE = [1200, 1600]   // 3:4 portrait, like a print
const THUMB_SIZE = [300, 400]

// A random id this phone keeps for this site: the server counts the roll by it.
export function deviceId() {
  const KEY = 'vv-kamera-device'
  let id = ''
  try { id = localStorage.getItem(KEY) || '' } catch { /* private mode */ }
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
    try { localStorage.setItem(KEY, id) } catch { /* private mode: a fresh roll per visit */ }
  }
  return id
}

// The disposable-camera look: warm tones, lifted blacks, a little grain, a soft
// vignette, a light leak, and the orange date stamp in the corner.
function film(ctx, w, h, when) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 16
    d[i] = (d[i] - 128) * 1.06 + 128 + 12 + n
    d[i + 1] = (d[i + 1] - 128) * 1.04 + 128 + 5 + n
    d[i + 2] = (d[i + 2] - 128) * 0.96 + 128 - 6 + n
  }
  ctx.putImageData(img, 0, 0)

  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(20,8,0,0.42)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)

  const left = Math.random() < 0.5
  const leak = ctx.createLinearGradient(left ? 0 : w, 0, left ? w * 0.4 : w * 0.6, h * 0.3)
  leak.addColorStop(0, 'rgba(255,140,40,0.28)')
  leak.addColorStop(1, 'rgba(255,140,40,0)')
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.fillStyle = leak
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  const pad = (v) => String(v).padStart(2, '0')
  const stamp = `${pad(when.getDate())} ${pad(when.getMonth() + 1)} '${pad(when.getFullYear() % 100)}`
  ctx.save()
  ctx.font = `bold ${Math.round(w * 0.042)}px "Courier New", Courier, monospace`
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.shadowColor = 'rgba(255,110,20,0.85)'
  ctx.shadowBlur = Math.round(w * 0.008)
  ctx.fillStyle = '#ff9a3c'
  ctx.fillText(stamp, w - w * 0.06, h - h * 0.045)
  ctx.restore()
}

const toBlob = (canvas, quality) => new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))

// One shot from the live camera: { photo, thumb } JPEG blobs with the film look.
export async function develop(video, mirror) {
  const [w, h] = PHOTO_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  drawCover(ctx, video, [0, 0, w, h], mirror)
  film(ctx, w, h, new Date())
  const thumb = document.createElement('canvas')
  ;[thumb.width, thumb.height] = THUMB_SIZE
  thumb.getContext('2d').drawImage(canvas, 0, 0, THUMB_SIZE[0], THUMB_SIZE[1])
  return { photo: await toBlob(canvas, 0.85), thumb: await toBlob(thumb, 0.8) }
}

async function put(link, blob) {
  const res = await fetch(link.url, { method: 'PUT', headers: link.headers, body: blob })
  if (!res.ok) throw new Error(`upload ${res.status}`)
}

// Claim a frame of the roll, upload both files, confirm. Returns the frames left.
// After a failed upload the confirmation frees the claimed frame, so a retry
// costs the guest nothing.
export async function send(slug, shot) {
  const device = deviceId()
  const { data } = await api.post(`/invitations/${slug}/kamera/shots/`,
    { device, size: shot.photo.size, thumb_size: shot.thumb.size })
  const done = () => api.post(`/invitations/${slug}/kamera/shots/${data.id}/done/`, { device })
  try {
    await put(data.photo, shot.photo)
    await put(data.thumb, shot.thumb)
  } catch (err) {
    await done().catch(() => {})
    throw err
  }
  await done()
  return data.left
}

// The photographer behind this phone: name and message for the couple.
export async function saveGuest(slug, name, message) {
  const { data } = await api.post(`/invitations/${slug}/kamera/guest/`, { device: deviceId(), name, message })
  return data
}

export const kameraStatus = slug => api.get(`/invitations/${slug}/kamera/`, { params: { device: deviceId() } }).then(r => r.data)
