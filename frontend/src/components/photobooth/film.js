// The disposable-camera look: warm tones, lifted blacks, a little grain, a soft
// vignette, a light leak, and the orange date stamp in the corner. Plain canvas
// drawing with no DOM, shared by kamera.js and film.worker.js (OffscreenCanvas).
export function film(ctx, w, h, when) {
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
