import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import api from '../../api/client.js'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'

// Photobooth: a guest lays the invitation's frame (backend photobooth.py) over
// their own photo from the event. Everything happens here in the browser: the
// photo is never uploaded.
const SIZE = [1080, 1920]
// The frame's clear window: keep in step with photobooth.WINDOW.
const WINDOW = [44, 160, 1036, 1490]

// Phones that can pass files to the share sheet (Instagram, WhatsApp, Photos).
const canShare = file => typeof navigator !== 'undefined' && Boolean(navigator.canShare?.({ files: [file] }))

async function share(file) {
  try {
    await navigator.share({ files: [file] })
  } catch {
    /* closed the sheet */
  }
}

// A plain download: on Android it lands in Downloads (and the gallery), on an
// iPhone Safari offers to save it to Photos or Files, on a laptop it's a file.
function save(file, url) {
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

// The photo fills the window (cropped about its centre), the frame on top.
async function compose(frame, file) {
  const url = URL.createObjectURL(file)
  try {
    const photo = await loadImage(url)   // browsers apply the photo's EXIF rotation
    const canvas = document.createElement('canvas')
    ;[canvas.width, canvas.height] = SIZE
    const ctx = canvas.getContext('2d')
    const [x0, y0, x1, y1] = WINDOW
    const w = x1 - x0
    const h = y1 - y0
    const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight)
    const sw = w / scale
    const sh = h / scale
    ctx.fillStyle = '#000'
    ctx.fillRect(x0, y0, w, h)
    ctx.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, x0, y0, w, h)
    ctx.drawImage(frame, 0, 0, SIZE[0], SIZE[1])
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function PhotoboothSection({ slug }) {
  const { t } = useCopy()
  const input = useRef(null)
  const [frame, setFrame] = useState(null)      // the frame as an <img>, ready to draw
  const [frameUrl, setFrameUrl] = useState('')
  const [result, setResult] = useState(null)    // { file, url } of the framed photo
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    let url = ''
    api.get(`/invitations/${slug}/photobooth.png`, { responseType: 'blob' })
      .then(async ({ data }) => {
        url = URL.createObjectURL(data)
        const img = await loadImage(url)
        if (live) { setFrame(img); setFrameUrl(url) }
      })
      .catch(() => {})
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [slug])

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  async function onPick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !frame) return
    setBusy(true)
    try {
      const blob = await compose(frame, file)
      const out = new File([blob], `vowvella-${slug}-photobooth.jpg`, { type: 'image/jpeg' })
      setResult({ file: out, url: URL.createObjectURL(out) })
    } finally {
      setBusy(false)
    }
  }

  if (!frame) return null
  return (
    <motion.section
      className="photobooth-section"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
    >
      <SectionTitle>{t('photobooth.title')}</SectionTitle>
      <p className="photobooth-text">{t('photobooth.text')}</p>
      <div className="photobooth-preview">
        <img src={result ? result.url : frameUrl} alt="" width="1080" height="1920" />
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={onPick} />
      <div className="photobooth-actions">
        {result ? (
          <>
            {canShare(result.file) && (
              <button type="button" className="photobooth-btn" onClick={() => share(result.file)}>
                {t('photobooth.share')}
              </button>
            )}
            <button type="button" className="photobooth-btn" onClick={() => save(result.file, result.url)}>
              {t('photobooth.save')}
            </button>
            <button type="button" className="photobooth-btn photobooth-btn-ghost" onClick={() => input.current?.click()}>
              {t('photobooth.again')}
            </button>
          </>
        ) : (
          <button type="button" className="photobooth-btn" disabled={busy} onClick={() => input.current?.click()}>
            {t('photobooth.take')}
          </button>
        )}
      </div>
      <p className="photobooth-private">{t('photobooth.private')}</p>
    </motion.section>
  )
}
