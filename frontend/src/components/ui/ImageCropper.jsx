import { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { createPortal } from 'react-dom'

// Crop the selected area to a square JPEG File.
async function getCroppedFile(src, area, name) {
  const image = await new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
  const canvas = document.createElement('canvas')
  canvas.width = area.width
  canvas.height = area.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height)
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9))
  return new File([blob], (name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

// Shapes offered when a picker allows a choice (the hero, a story photo).
const SHAPES = [
  { id: 'portrait', label: '4:5', aspect: 4 / 5 },
  { id: 'square', label: '1:1', aspect: 1 },
  { id: 'wide', label: '16:9', aspect: 16 / 9 },
]

// `shape`: a fixed round crop for the couple's portraits (the default), or a
// starting shape ('portrait', 'square', 'wide') with the choice of the others and
// "Pakai asli" to keep the photo as it is.
export default function ImageCropper({ file, onCancel, onDone, shape = 'round' }) {
  const [src] = useState(() => URL.createObjectURL(file))
  const round = shape === 'round'
  const [aspect, setAspect] = useState(() => (round ? 1 : (SHAPES.find(s => s.id === shape) || SHAPES[0]).aspect))
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState(null)
  const [busy, setBusy] = useState(false)

  const onComplete = useCallback((_, areaPixels) => setArea(areaPixels), [])

  async function done() {
    if (!area) return
    setBusy(true)
    const cropped = await getCroppedFile(src, area, file.name)
    onDone(cropped)
  }

  // At the page root, so no stacking context (the editor's bars) can cover it.
  return createPortal(
    <div className="dg crop-overlay" onClick={onCancel}>
      <div className="crop-modal" onClick={e => e.stopPropagation()}>
        <p className="crop-title">Atur posisi & zoom foto</p>
        {!round && (
          <div className="crop-shapes" role="radiogroup" aria-label="Bentuk foto">
            {SHAPES.map(s => (
              <button key={s.id} type="button" role="radio" aria-checked={aspect === s.aspect} onClick={() => setAspect(s.aspect)}>{s.label}</button>
            ))}
          </div>
        )}
        <div className="crop-area">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            cropShape={round ? 'round' : 'rect'}
            showGrid={!round}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onComplete}
          />
        </div>
        <input className="crop-zoom" type="range" min={1} max={3} step={0.05} value={zoom} onChange={e => setZoom(Number(e.target.value))} aria-label="Zoom" />
        <div className="crop-actions">
          {!round && <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => onDone(file)} disabled={busy}>Pakai asli</button>}
          <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={onCancel} disabled={busy}>Batal</button>
          <button className="ed-btn ed-btn-sm" onClick={done} disabled={busy}>{busy ? 'Memproses…' : 'Gunakan Foto'}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
