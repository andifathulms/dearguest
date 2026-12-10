import { useCallback, useEffect, useRef, useState } from 'react'

// The couple's full-screen look at their Kamera Tamu photos (KameraAlbum): one
// photo at a time with who took it and their message, arrows, swipe and keys,
// and a slideshow for the morning the film "comes back". Near the end of what's
// loaded it asks for more (onNeedMore), so a long slideshow keeps going.

const EVERY = 4000   // ms per photo in the slideshow
const SWIPE = 50     // px of horizontal travel that turns the page

export default function KameraViewer({ photos, start = 0, play = false, onClose, onDelete, onNeedMore }) {
  const [index, setIndex] = useState(start)
  const [playing, setPlaying] = useState(play)
  const touch = useRef(null)
  const closeBtn = useRef(null)
  const count = photos.length
  const photo = photos[Math.min(index, count - 1)]

  const go = useCallback(step => setIndex(i => (count ? (i + step + count) % count : 0)), [count])

  useEffect(() => { if (!count) onClose() }, [count, onClose])

  // Ask for the next page a few photos before the end.
  useEffect(() => { if (index >= count - 3) onNeedMore?.() }, [index, count, onNeedMore])

  useEffect(() => {
    if (!playing) return undefined
    const timer = setTimeout(() => go(1), EVERY)
    return () => clearTimeout(timer)
  }, [playing, index, go])

  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') { setPlaying(false); go(1) }
      else if (e.key === 'ArrowLeft') { setPlaying(false); go(-1) }
      else if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [go, onClose])

  // Opened: the page behind stops scrolling and focus moves in; closed: both come back.
  useEffect(() => {
    const before = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => { document.body.style.overflow = overflow; before?.focus?.() }
  }, [])

  // The next photo starts loading while this one shows.
  const next = photos[(index + 1) % Math.max(count, 1)]
  useEffect(() => { if (next) new Image().src = next.photo }, [next])

  if (!photo) return null
  const step = n => () => { setPlaying(false); go(n) }
  return (
    <div className="kv" role="dialog" aria-modal="true" aria-label="Foto Kamera Tamu"
      onTouchStart={e => { touch.current = e.touches[0].clientX }}
      onTouchEnd={e => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? e.changedTouches[0].clientX)
        if (Math.abs(dx) > SWIPE) step(dx < 0 ? 1 : -1)()
      }}>
      <div className="kv-top">
        <span className="kv-count dg-num">{index + 1} / {count}</span>
        <div className="kv-tools">
          <button type="button" className="kv-btn" onClick={() => setPlaying(p => !p)}>{playing ? 'Jeda' : 'Putar'}</button>
          <a className="kv-btn" href={photo.photo} target="_blank" rel="noopener noreferrer">Buka asli</a>
          {onDelete && (
            <button type="button" className="kv-btn kv-danger"
              onClick={() => { if (window.confirm('Hapus foto ini? Tidak bisa dikembalikan.')) onDelete(photo.id) }}>Hapus</button>
          )}
          <button type="button" ref={closeBtn} className="kv-btn kv-close" aria-label="Tutup" onClick={onClose}>✕</button>
        </div>
      </div>
      <div className="kv-stage">
        <button type="button" className="kv-nav kv-prev" aria-label="Foto sebelumnya" onClick={step(-1)}>‹</button>
        <img key={photo.id} className={`kv-img${playing ? ' is-playing' : ''}`} src={photo.photo} alt={photo.by ? `Foto dari ${photo.by}` : ''} />
        <button type="button" className="kv-nav kv-next" aria-label="Foto berikutnya" onClick={step(1)}>›</button>
      </div>
      {(photo.by || photo.message) && (
        <div className="kv-caption">
          {photo.by && <p className="kv-by">{photo.by}</p>}
          {photo.message && <p className="kv-message">“{photo.message}”</p>}
        </div>
      )}
      {playing && <span className="kv-progress" key={`p-${index}`} style={{ animationDuration: `${EVERY}ms` }} aria-hidden="true" />}
    </div>
  )
}
