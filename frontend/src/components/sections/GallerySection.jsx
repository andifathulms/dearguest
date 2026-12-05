import { useState, useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'
import ResponsiveImg, { preloadImage } from '../ui/ResponsiveImg.jsx'
import { photoReveal } from '../../themes/packs/_system/motion.js'
import { parseStream } from '../../utils/livestream.js'
import YouTubeThumb from '../ui/YouTubeThumb.jsx'
import YouTubeEmbed from '../ui/YouTubeEmbed.jsx'

const container = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
    },
  },
}

const SWIPE_PX = 50

// Rendered widths in the editorial layout (variants.css): the first of every five
// is full width, the rest half. Other layouts show two across, so the wide guess
// only makes that photo sharper.
const SIZES = ['(min-width: 900px) 720px, 100vw', '(min-width: 900px) 33vw, 50vw', '(min-width: 900px) 33vw, 50vw',
  '(min-width: 900px) 33vw, 50vw', '(min-width: 900px) 33vw, 50vw']

// A photo taller than it is wide: a layout's wide frames keep it upright instead
// of cutting the couple off at the chest (variants.css, editorial).
const shape = photo => {
  const m = photo.image_meta
  return m && m.height > m.width * 1.1 ? 'portrait' : undefined
}

// Full-screen viewer: swipe, arrow keys, Escape, and the phone's back button
// (opening pushes a history entry) all work. Neighbours are preloaded.
function Lightbox({ photos, index, setIndex, returnFocus }) {
  const { t } = useCopy()
  const open = index !== null
  const closeRef = useRef(null)
  const swipe = useRef(null)
  const swiped = useRef(false)
  const go = step => setIndex(i => (i + step + photos.length) % photos.length)

  // Back button closes: one history entry per opening, popped on close.
  useEffect(() => {
    if (!open) return
    window.history.pushState({ dgLightbox: true }, '')
    const onPop = () => setIndex(null)
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (window.history.state?.dgLightbox) window.history.back()
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') setIndex(null)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    const opener = returnFocus.current
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      opener?.focus()
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || photos.length < 2) return
    preloadImage(photos[(index + 1) % photos.length])
    preloadImage(photos[(index - 1 + photos.length) % photos.length])
  }, [open, index, photos])

  if (!open) return null
  const photo = photos[index]

  const onPointerDown = e => { swipe.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = e => {
    const start = swipe.current
    swipe.current = null
    if (!start || photos.length < 2) return
    const dx = e.clientX - start.x
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - start.y)) {
      swiped.current = true   // the click that follows a swipe must not close the viewer
      go(dx < 0 ? 1 : -1)
    }
  }
  const onBackdropClick = () => {
    if (swiped.current) swiped.current = false
    else setIndex(null)
  }

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t('gallery.title')}
      onClick={onBackdropClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { swipe.current = null }}
    >
      <button ref={closeRef} className="lightbox-close" onClick={() => setIndex(null)} aria-label={t('gallery.close')}>×</button>
      {photos.length > 1 && (
        <p className="lightbox-counter" aria-live="polite">{t('gallery.counter', { n: index + 1, total: photos.length })}</p>
      )}
      {photos.length > 1 && (
        <button className="lightbox-nav prev" onClick={e => { e.stopPropagation(); go(-1) }} aria-label={t('gallery.prev')}>‹</button>
      )}
      <figure className="lightbox-fig" onClick={e => { e.stopPropagation(); swiped.current = false }}>
        <ResponsiveImg key={photo.id} src={photo.image} meta={photo.image_meta} sizes="100vw" alt={photo.caption || t('gallery.photo')} draggable="false" />
        {photo.caption && <figcaption>{photo.caption}</figcaption>}
      </figure>
      {photos.length > 1 && (
        <button className="lightbox-nav next" onClick={e => { e.stopPropagation(); go(1) }} aria-label={t('gallery.next')}>›</button>
      )}
    </div>
  )
}

// A video in the gallery (Invitation.gallery_videos): YouTube shows its own thumbnail
// and plays in place after a tap, so no player loads with the page; any other link
// (Instagram, TikTok, ...) is a tile that opens it in a new tab.
function VideoTile({ url, n }) {
  const { t } = useCopy()
  const [playing, setPlaying] = useState(false)
  const video = parseStream(url)
  if (!video) return null
  const { youtubeId, platform } = video
  if (!youtubeId) {
    return (
      <a className="live-player gallery-video gallery-video-link" href={video.url} target="_blank" rel="noopener noreferrer">
        <span className="live-play">
          <span className="live-play-icon" aria-hidden="true" />
          <span>{platform ? t('gallery.watchOn', { platform }) : t('gallery.watch')}</span>
        </span>
      </a>
    )
  }
  return (
    <div className="live-player gallery-video">
      {playing ? (
        <YouTubeEmbed id={youtubeId} title={`${t('gallery.video')} ${n}`} />
      ) : (
        <button type="button" className="live-play" onClick={() => setPlaying(true)} aria-label={`${t('gallery.play')} ${n}`}>
          <YouTubeThumb id={youtubeId} />
          <span className="live-play-icon" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

// `place`: the videos before the photos (default) or after them (Invitation.gallery_videos_place).
export default function GallerySection({ photos = [], videos = [], place = 'before' }) {
  const { t } = useCopy()
  // Each photo unveils from its centre while settling from a slight zoom.
  const item = photoReveal(useReducedMotion())
  const [index, setIndex] = useState(null)
  const opener = useRef(null)
  // Revealed once, then held: a photo added later (the editor's live preview)
  // mounts straight into the shown state instead of waiting for an in-view
  // check that has already fired.
  const [seen, setSeen] = useState(false)

  const links = (videos || []).filter(v => parseStream(v))
  if (!photos?.length && !links.length) return null
  const videoList = links.length > 0 && (
    <div className="gallery-videos" data-count={links.length} data-place={place === 'after' ? 'after' : 'before'}>
      {links.map((url, i) => <VideoTile key={url + i} url={url} n={i + 1} />)}
    </div>
  )
  return (
    <section className="gallery-section">
      <SectionTitle>{t('gallery.title')}</SectionTitle>
      {place !== 'after' && videoList}
      {photos?.length > 0 && <motion.div
        className="gallery-grid"
        variants={container}
        initial="hidden"
        animate={seen ? 'show' : 'hidden'}
        onViewportEnter={() => setSeen(true)}
        viewport={{ once: true }}
      >
        {photos.map((photo, i) => (
          <motion.div key={photo.id} className="gallery-item" variants={item} data-shape={shape(photo)}>
            <ResponsiveImg
              src={photo.image}
              meta={photo.image_meta}
              // a photo alone at the end of a pair spans the row (variants.css)
              sizes={i === photos.length - 1 && i % 5 % 2 === 1 ? SIZES[0] : SIZES[i % 5]}
              alt={photo.caption || t('gallery.photo')}
              loading="lazy"
              decoding="async"
              tabIndex={0}
              role="button"
              style={{ cursor: 'zoom-in' }}
              onLoad={e => {   // an unprocessed upload has no size in the API: read it off the image
                const img = e.currentTarget
                if (!photo.image_meta && img.naturalHeight > img.naturalWidth * 1.1) img.parentElement.dataset.shape = 'portrait'
              }}
              onClick={e => { opener.current = e.currentTarget; setIndex(i) }}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opener.current = e.currentTarget; setIndex(i) } }}
            />
            {photo.caption && <p className="gallery-caption">{photo.caption}</p>}
          </motion.div>
        ))}
      </motion.div>}
      {place === 'after' && videoList}
      {photos?.length > 0 && <Lightbox photos={photos} index={index} setIndex={setIndex} returnFocus={opener} />}
    </section>
  )
}
