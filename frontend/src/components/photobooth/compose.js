// Photobooth in the browser: the guest's photos go into a frame's windows
// (backend photobooth.py draws the frames; shared/photobooth.json holds the
// windows). Nothing here touches the network: the photos stay on the phone.
import LAYOUTS from './layouts.json'

export const SIZE = LAYOUTS.size
export const layouts = LAYOUTS.layouts
export const layoutById = id => layouts.find(l => l.id === id) || layouts[0]

// Width / height of a layout's windows (all windows of a layout share a shape).
export function windowAspect(layout) {
  const [x0, y0, x1, y1] = layout.windows[0]
  return (x1 - x0) / (y1 - y0)
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

// A picked file as an <img> (browsers apply the photo's EXIF rotation).
export async function fileImage(file) {
  const url = URL.createObjectURL(file)
  try {
    return await loadImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

const dims = src => [src.naturalWidth || src.videoWidth || src.width, src.naturalHeight || src.videoHeight || src.height]

// Draw `src` to fill the box (cropped about its centre), optionally mirrored.
export function drawCover(ctx, src, [x, y, w, h], mirror = false) {
  const [iw, ih] = dims(src)
  const scale = Math.max(w / iw, h / ih)
  const sw = w / scale
  const sh = h / scale
  ctx.save()
  if (mirror) {
    ctx.translate(x + w, y)
    ctx.scale(-1, 1)
    ctx.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h)
  } else {
    ctx.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h)
  }
  ctx.restore()
}

// One camera shot, at the size of the layout's window, as seen in the
// viewfinder (selfies mirrored, like a mirror and like the phone's own camera).
export function capture(video, layout, mirror) {
  const [x0, y0, x1, y1] = layout.windows[0]
  const canvas = document.createElement('canvas')
  canvas.width = x1 - x0
  canvas.height = y1 - y0
  drawCover(canvas.getContext('2d'), video, [0, 0, canvas.width, canvas.height], mirror)
  return canvas
}

// The framed picture as a JPEG blob: each photo fills its window (fewer photos
// than windows repeat), the frame on top.
export async function compose(frame, photos, layout) {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = SIZE
  const ctx = canvas.getContext('2d')
  layout.windows.forEach(([x0, y0, x1, y1], i) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
    drawCover(ctx, photos[i % photos.length], [x0, y0, x1 - x0, y1 - y0])
  })
  ctx.drawImage(frame, 0, 0, SIZE[0], SIZE[1])
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
}

// Phones that can pass files to the share sheet (Instagram, WhatsApp, Photos).
export const canShare = file => typeof navigator !== 'undefined' && Boolean(navigator.canShare?.({ files: [file] }))

export async function share(file) {
  try {
    await navigator.share({ files: [file] })
  } catch {
    /* closed the sheet */
  }
}

// A plain download: on Android it lands in Downloads (and the gallery), on an
// iPhone Safari offers to save it to Photos or Files, on a laptop it's a file.
export function save(file, url) {
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
}
