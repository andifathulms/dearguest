import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api from '../api/client.js'
import { useCopy } from '../copy/CopyContext.jsx'
import {
  SIZE, canShare, capture, compose, fileImage, layoutById, loadImage, save, share,
} from '../components/photobooth/compose.js'
import KameraTamu from '../components/photobooth/KameraTamu.jsx'
import { kameraStatus } from '../components/photobooth/kamera.js'
import {
  buzz, cameraErrorKey, click, inAppBrowser, useCameraStream, useNoScroll, useSound, useWakeLock,
} from '../components/photobooth/camera.js'
import { CloseIcon, FlipIcon, SoundIcon } from '../components/photobooth/icons.jsx'
import { loadPack } from '../themes/loadPack.js'
import { pairingVars } from '../fonts/pairings.js'
import './PhotoboothPage.css'

// /<slug>/photobooth: guests at the event pick a frame (one photo, a strip of
// three, a grid of four), take the shots with a countdown or pick them from the
// gallery, then save or share the framed picture. Reached from the invitation's
// Photobooth section and from the QR card on the tables. Everything happens on
// the phone: the photos are never uploaded.
//
// With Kamera Tamu (the couple's add-on, components/photobooth/KameraTamu.jsx)
// the same page opens on that disposable camera first, Photobooth beside it.
//
// The page wears the invitation's theme: the pack's fonts, texture and the
// frame's own painted corner and garland (themes/loadPack.js).

const TIMERS = [3, 5, 10]   // seconds before each shot; 10 lets a group prop the phone up
const BETWEEN = 1600        // ms of "pose berikutnya" between shots
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

// A window's box as CSS percentages of the 1080 × 1920 frame.
const box = ([x0, y0, x1, y1]) => ({
  left: `${(x0 / SIZE[0]) * 100}%`, top: `${(y0 / SIZE[1]) * 100}%`,
  width: `${((x1 - x0) / SIZE[0]) * 100}%`, height: `${((y1 - y0) / SIZE[1]) * 100}%`,
})

// A small picture of a taken (or picked) photo, to show in its window.
function thumb(photo) {
  const w = photo.naturalWidth || photo.width
  const h = photo.naturalHeight || photo.height
  const scale = Math.min(1, 640 / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

// A frame (or its thumbnail) as an object URL, through the API client so the
// couple can try a draft.
function useBlobUrl(path) {
  const [loaded, setLoaded] = useState({ path: '', url: '' })
  useEffect(() => {
    if (!path) return undefined
    let live = true
    let made = ''
    api.get(path, { responseType: 'blob' })
      .then(({ data }) => { made = URL.createObjectURL(data); if (live) setLoaded({ path, url: made }) })
      .catch(() => {})
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [path])
  // Only the current path's answer: never a previous layout's (already revoked) frame.
  return loaded.path === path ? loaded.url : ''
}

function LayoutOption({ slug, layout, selected, onSelect }) {
  const src = useBlobUrl(`/invitations/${slug}/photobooth.png?layout=${layout.id}&thumb=1`)
  return (
    <button type="button" className={`pb-layout${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={onSelect}>
      <span className="pb-layout-thumb">
        {layout.windows.map((w, i) => <span key={i} className="pb-layout-window" style={box(w)} />)}
        {src && <img src={src} alt="" width="360" height="640" />}
      </span>
      <span className="pb-layout-label">{layout.label}</span>
    </button>
  )
}

// The photobooth camera: the guest poses inside the real frame. Taken photos
// fill their windows as they go; `only` retakes one window of `initial`.
function Camera({ layout, frameUrl, names, initial, only, onDone, onCancel, onError }) {
  const { t } = useCopy()
  const cancelled = useRef(false)
  const total = layout.windows.length
  const order = only == null ? Array.from({ length: total }, (_, i) => i) : [only]
  const [facing, setFacing] = useState('user')
  const [delay, setDelay] = useState(TIMERS[0])
  const [count, setCount] = useState(0)
  const [between, setBetween] = useState(false)
  const [flash, setFlash] = useState(false)
  const [cur, setCur] = useState(order[0])
  const [previews, setPreviews] = useState(() => (initial || []).map(thumb))
  const [running, setRunning] = useState(false)
  const [sound, toggleSound] = useSound()
  const video = useCameraStream(facing, [1920, 1080], onError)
  useWakeLock(true)
  useNoScroll(true)

  useEffect(() => {
    cancelled.current = false   // StrictMode mounts twice: reset what the first unmount set
    return () => { cancelled.current = true }
  }, [])

  async function run() {
    setRunning(true)
    const photos = [...(initial || [])]
    for (const [n, i] of order.entries()) {
      setCur(i)
      if (n > 0) {
        setBetween(true)
        await wait(BETWEEN)
        setBetween(false)
      }
      for (let c = delay; c > 0; c -= 1) {
        setCount(c)
        await wait(1000)
        if (cancelled.current) return
      }
      setCount(0)
      const shot = capture(video.current, layout, facing === 'user')
      photos[i] = shot
      setPreviews(p => { const next = [...p]; next[i] = thumb(shot); return next })
      buzz()
      if (sound) click()
      setFlash(true)
      await wait(180)
      setFlash(false)
      await wait(300)
      if (cancelled.current) return
    }
    onDone(photos)
  }

  function cancel() {
    cancelled.current = true
    onCancel()
  }

  const progress = only == null && total > 1 ? t('photobooth.shot', { n: order.indexOf(cur) + 1, total }) : ''
  return (
    <div className="cam pb-cam" role="dialog" aria-modal="true" aria-label={t('photobooth.title')}>
      <div className="cam-top">
        <button type="button" className="cam-icon" aria-label={t('photobooth.cancel')} onClick={cancel}><CloseIcon /></button>
        <span className="cam-title">{progress || names}</span>
        <span className="cam-right">
          <button type="button" className="cam-icon" aria-pressed={sound} aria-label={t('kamera.sound')} onClick={toggleSound}>
            <SoundIcon on={sound} />
          </button>
        </span>
      </div>
      <div className="cam-stage">
        <div className="cam-frame pb-live" style={{ '--ar': SIZE[0] / SIZE[1] }}>
          {layout.windows.map((w, i) => (
            <span key={i} className={`pb-live-window${i === cur ? ' is-current' : ''}`} style={box(w)}>
              {i === cur ? null : previews[i] ? <img src={previews[i]} alt="" /> : null}
            </span>
          ))}
          <video ref={video} autoPlay playsInline muted className={facing === 'user' ? 'is-mirrored' : ''} style={box(layout.windows[cur])} />
          {frameUrl && <img className="pb-live-frame" src={frameUrl} alt="" />}
          <span className="pb-live-over" style={box(layout.windows[cur])}>
            {count > 0 && <span className="pb-count" key={`${cur}-${count}`} aria-live="assertive">{count}</span>}
            {between && <span className="pb-next" aria-live="polite">{t('photobooth.next')}</span>}
            {flash && <span className="pb-flash" />}
          </span>
        </div>
      </div>
      <div className="cam-dock">
        <div className="pb-timers" role="radiogroup" aria-label={t('photobooth.timer')}>
          {TIMERS.map(s => (
            <button key={s} type="button" role="radio" aria-checked={delay === s} disabled={running}
              className={`pb-timer${delay === s ? ' is-on' : ''}`} onClick={() => setDelay(s)}>{t('photobooth.seconds', { n: s })}</button>
          ))}
        </div>
        <div className="cam-controls">
          <button type="button" className="cam-icon cam-icon-lg" aria-label={t('photobooth.flip')} disabled={running}
            onClick={() => setFacing(f => (f === 'user' ? 'environment' : 'user'))}><FlipIcon /></button>
          <button type="button" className="cam-shutter" aria-label={t('photobooth.start')} disabled={running} onClick={run} />
          <span className="cam-spacer" />
        </div>
      </div>
    </div>
  )
}

// The framed picture: tap a window to retake that one photo.
function Result({ result, onRetake }) {
  const { t } = useCopy()
  const { layout, photos } = result
  return (
    <div className="pb-result-pic">
      <img className="pb-result-img" src={result.url} alt="" width="1080" height="1920" />
      {photos && layout.windows.map((w, i) => (
        <button key={i} type="button" className="pb-retake" style={box(w)} onClick={() => onRetake(i)}
          aria-label={t('photobooth.retakeOne', { n: i + 1 })}>
          <span aria-hidden="true">↺</span>
        </button>
      ))}
    </div>
  )
}

// Instagram's, Facebook's and TikTok's own browsers often won't open the camera.
function InAppNotice() {
  const { t } = useCopy()
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true)).catch(() => {})
  }
  return (
    <div className="kt-note pb-inapp" role="note">
      <p>{t('photobooth.inApp')}</p>
      <button type="button" className="pb-btn pb-btn-ghost pb-btn-sm" onClick={copy}>{t(copied ? 'photobooth.linkCopied' : 'photobooth.copyLink')}</button>
    </div>
  )
}

export default function PhotoboothPage() {
  const { slug } = useParams()
  const { t } = useCopy()
  const gallery = useRef(null)
  const [info, setInfo] = useState(null)
  const [look, setLook] = useState(null)        // the theme's pack: fonts, texture, frame art
  const [missing, setMissing] = useState(false)
  const [layoutId, setLayoutId] = useState('strip')
  const [step, setStep] = useState('choose')    // choose | camera | working | result
  const [retake, setRetake] = useState(null)    // the window index being retaken
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState(null)    // { file, url, photos, layout } of the framed picture
  const [kamera, setKamera] = useState(undefined)   // Kamera Tamu status for this phone (kamera.py); false when off
  const [searchParams] = useSearchParams()
  // kamera | photobooth, when Kamera Tamu is on. The Photobooth card's QR opens the frames.
  const [tab, setTab] = useState(() => (searchParams.get('buka') === 'foto' ? 'photobooth' : 'kamera'))
  const [inApp] = useState(inAppBrowser)
  const layout = layoutById(layoutId)
  const frameUrl = useBlobUrl(info?.photobooth ? `/invitations/${slug}/photobooth.png?layout=${layout.id}` : '')

  const refreshKamera = () => kameraStatus(slug).then(data => setKamera(data.enabled ? data : false)).catch(() => setKamera(false))

  useEffect(() => {
    api.get(`/invitations/${slug}/photobooth/`)
      .then(({ data }) => setInfo(data))
      .catch(() => setMissing(true))
    refreshKamera()
  }, [slug])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!info?.theme) return undefined
    let live = true
    loadPack(info.theme).then(found => { if (live) setLook(found) }).catch(() => {})
    return () => { live = false }
  }, [info?.theme])

  useEffect(() => {
    if (info?.names) document.title = `Photobooth · ${info.names}`
  }, [info])

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  async function finish(picked, frameSrc = frameUrl, using = layout) {
    setStep('working')
    setRetake(null)
    // One photo per window (fewer picked from the gallery repeat), so a retake replaces just one.
    const photos = using.windows.map((_, i) => picked[i % picked.length])
    try {
      const [frame] = await Promise.all([loadImage(frameSrc), wait(900)])   // long enough to see the print develop
      const blob = await compose(frame, photos, using)
      const file = new File([blob], `photobooth-${slug}-${using.id}.jpg`, { type: 'image/jpeg' })
      setResult({ file, url: URL.createObjectURL(file), photos, layout: using })
      setStep('result')
    } catch {
      setStep('choose')
    }
  }

  async function onPick(e) {
    const files = Array.from(e.target.files || []).slice(0, layout.windows.length)
    e.target.value = ''
    if (!files.length || !frameUrl) return
    setStep('working')
    try {
      finish(await Promise.all(files.map(fileImage)))
    } catch {
      setStep('choose')
    }
  }

  // A Kamera Tamu shot, framed for the guest's own story (one-photo frame).
  async function storyFrom(blob) {
    const single = layoutById('single')
    setTab('photobooth')
    setLayoutId(single.id)
    setStep('working')
    try {
      const { data } = await api.get(`/invitations/${slug}/photobooth.png?layout=${single.id}`, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      try {
        await finish([await fileImage(blob)], url, single)
      } finally {
        URL.revokeObjectURL(url)
      }
    } catch {
      setStep('choose')
    }
  }

  function openCamera(index = null) {
    setNotice('')
    if (!navigator.mediaDevices?.getUserMedia) { setNotice(t('photobooth.noCamera')); return }
    setRetake(index)
    setStep('camera')
  }

  // Photobooth (the frames) and Kamera Tamu are add-ons: a page with neither has nothing for guests.
  if (missing || (info && !info.photobooth && kamera === false)) {
    return (
      <main className="pb-page pb-missing">
        <p>Photobooth tidak tersedia untuk undangan ini.</p>
      </main>
    )
  }
  if (!info || (!info.photobooth && kamera === undefined)) return <main className="pb-page" aria-busy="true" />
  const frames = info.photobooth
  const showKamera = kamera && (tab === 'kamera' || !frames)
  const showFrames = frames && (!kamera || tab === 'photobooth')

  const art = look?.pack.manifest.photobooth || {}
  const corner = art.corner && look.pack.urls[art.corner]
  const garland = art.garland && look.pack.urls[art.garland]
  const style = {
    '--pb-paper': info.paper, '--pb-ink': info.ink, '--pb-accent': info.accent,
    ...(look ? pairingVars(info.font_choice) : null),
  }
  const many = layout.windows.length > 1
  return (
    <main className={`pb-page${look ? ' pk-root pb-themed' : ''}`} data-pack={look?.id} style={style}>
      {corner && <img className="pb-corner pb-corner-l" src={corner} alt="" aria-hidden="true" />}
      {corner && <img className="pb-corner pb-corner-r" src={corner} alt="" aria-hidden="true" />}
      <header className="pb-head">
        <p className="pb-eyebrow">{t(showKamera ? 'kamera.tab' : 'photobooth.title')}</p>
        <h1 className="pb-names">{info.names}</h1>
        {info.date && <p className="pb-date">{info.date}</p>}
        {garland && <img className="pb-garland" src={garland} alt="" aria-hidden="true" />}
      </header>

      {info.trial && <p className="kt-note pb-trial">{t('photobooth.trial')}</p>}
      {inApp && <InAppNotice />}

      {kamera && frames && (
        <div className="pb-tabs" role="tablist" aria-label={t('photobooth.title')}>
          {[['kamera', t('kamera.tab')], ['photobooth', t('photobooth.title')]].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`pb-tab${tab === id ? ' is-on' : ''}`}
              onClick={() => { setTab(id); if (id === 'photobooth' && step === 'camera') setStep('choose') }}>
              {label}
            </button>
          ))}
        </div>
      )}

      {showKamera && (
        <KameraTamu slug={slug} status={kamera} names={info.names} onRefresh={refreshKamera}
          onStory={frames ? storyFrom : null} onPhotobooth={frames ? () => setTab('photobooth') : null} />
      )}

      {showFrames && step === 'choose' && (
        <section className="pb-choose" aria-labelledby="pb-choose-title">
          <h2 id="pb-choose-title" className="pb-step-title">{t('photobooth.choose')}</h2>
          <div className="pb-layouts">
            {info.layouts.map(l => (
              <LayoutOption key={l.id} slug={slug} layout={layoutById(l.id)} selected={l.id === layout.id}
                onSelect={() => setLayoutId(l.id)} />
            ))}
          </div>
          {notice && <p className="pb-notice" role="alert">{notice}</p>}
          <div className="pb-actions">
            <button type="button" className="pb-btn pb-btn-lg" disabled={!frameUrl} onClick={() => openCamera()}>{t('photobooth.camera')}</button>
            <button type="button" className="pb-btn pb-btn-ghost" disabled={!frameUrl} onClick={() => gallery.current?.click()}>
              {t('photobooth.gallery')}
            </button>
          </div>
          {many && <p className="pb-hint">{t('photobooth.galleryHint', { n: layout.windows.length })}</p>}
          <input ref={gallery} type="file" accept="image/*" multiple={many} hidden onChange={onPick} />
        </section>
      )}

      {showFrames && step === 'camera' && (
        <Camera layout={retake == null ? layout : result.layout} frameUrl={frameUrl} names={info.names}
          initial={retake == null ? null : result.photos} only={retake}
          onDone={photos => finish(photos, frameUrl, retake == null ? layout : result.layout)}
          onCancel={() => setStep(retake == null ? 'choose' : 'result')}
          onError={err => {
            // NotAllowedError: the guest (or an earlier visit) said no; the browser won't ask again by itself.
            setNotice(t(cameraErrorKey(err, 'photobooth')))
            setStep('choose')
          }} />
      )}

      {showFrames && step === 'working' && (
        <section className="pb-working" role="status">
          <span className="pb-print" aria-hidden="true" />
          <p>{t('photobooth.working')}</p>
        </section>
      )}

      {showFrames && step === 'result' && result && (
        <section className="pb-result">
          <Result result={result} onRetake={i => { setLayoutId(result.layout.id); openCamera(i) }} />
          {result.photos && result.layout.windows.length > 0 && <p className="pb-hint">{t('photobooth.retakeHint')}</p>}
          <div className="pb-actions">
            {canShare(result.file) && (
              <button type="button" className="pb-btn" onClick={() => share(result.file)}>{t('photobooth.share')}</button>
            )}
            <button type="button" className={canShare(result.file) ? 'pb-btn pb-btn-ghost' : 'pb-btn'}
              onClick={() => save(result.file, result.url)}>{t('photobooth.save')}</button>
            <button type="button" className="pb-btn pb-btn-ghost" onClick={() => setStep('choose')}>{t('photobooth.again')}</button>
          </div>
        </section>
      )}

      <footer className="pb-foot">
        {showFrames && <p className="pb-private">{t('photobooth.private')}</p>}
        <Link className="pb-back" to={`/${slug}`}>{t('photobooth.back')}</Link>
      </footer>
    </main>
  )
}
