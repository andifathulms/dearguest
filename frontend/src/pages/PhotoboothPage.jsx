import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client.js'
import { useCopy } from '../copy/CopyContext.jsx'
import {
  canShare, capture, compose, fileImage, layoutById, loadImage, save, share, windowAspect,
} from '../components/photobooth/compose.js'
import KameraTamu from '../components/photobooth/KameraTamu.jsx'
import { kameraStatus } from '../components/photobooth/kamera.js'
import { buzz, cameraErrorKey, inAppBrowser, useCameraStream, useNoScroll, useWakeLock } from '../components/photobooth/camera.js'
import { CloseIcon, FlipIcon } from '../components/photobooth/icons.jsx'
import './PhotoboothPage.css'

// /<slug>/photobooth: guests at the event pick a frame (one photo, a strip of
// three, a grid of four), take the shots with a countdown or pick them from the
// gallery, then save or share the framed picture. Reached from the invitation's
// Photobooth section and from the QR card on the tables. Everything happens on
// the phone: the photos are never uploaded.
//
// With Kamera Tamu (the couple's add-on, components/photobooth/KameraTamu.jsx)
// the same page opens on that disposable camera first, Photobooth beside it.

const COUNTDOWN = 3
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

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
  const thumb = useBlobUrl(`/invitations/${slug}/photobooth.png?layout=${layout.id}&thumb=1`)
  return (
    <button type="button" className={`pb-layout${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={onSelect}>
      <span className="pb-layout-thumb">
        {layout.windows.map((w, i) => (
          <span key={i} className="pb-layout-window" style={{
            left: `${(w[0] / 1080) * 100}%`, top: `${(w[1] / 1920) * 100}%`,
            width: `${((w[2] - w[0]) / 1080) * 100}%`, height: `${((w[3] - w[1]) / 1920) * 100}%`,
          }} />
        ))}
        {thumb && <img src={thumb} alt="" width="360" height="640" />}
      </span>
      <span className="pb-layout-label">{layout.label}</span>
    </button>
  )
}

function Camera({ layout, names, onDone, onCancel, onError }) {
  const { t } = useCopy()
  const cancelled = useRef(false)
  const [facing, setFacing] = useState('user')
  const [count, setCount] = useState(0)
  const [flash, setFlash] = useState(false)
  const [shots, setShots] = useState([])
  const [running, setRunning] = useState(false)
  const total = layout.windows.length
  const video = useCameraStream(facing, [1920, 1080], onError)
  useWakeLock(true)
  useNoScroll(true)

  useEffect(() => {
    cancelled.current = false   // StrictMode mounts twice: reset what the first unmount set
    return () => { cancelled.current = true }
  }, [])

  async function run() {
    setRunning(true)
    const taken = []
    for (let i = 0; i < total; i += 1) {
      for (let c = COUNTDOWN; c > 0; c -= 1) {
        setCount(c)
        await wait(1000)
        if (cancelled.current) return
      }
      setCount(0)
      taken.push(capture(video.current, layout, facing === 'user'))
      setShots([...taken])
      buzz()
      setFlash(true)
      await wait(180)
      setFlash(false)
      await wait(i < total - 1 ? 700 : 300)
      if (cancelled.current) return
    }
    onDone(taken)
  }

  function cancel() {
    cancelled.current = true
    onCancel()
  }

  return (
    <div className="cam pb-cam" role="dialog" aria-modal="true" aria-label={t('photobooth.title')}>
      <div className="cam-top">
        <button type="button" className="cam-icon" aria-label={t('photobooth.cancel')} onClick={cancel}><CloseIcon /></button>
        <span className="cam-title">{names}</span>
        {total > 1 ? <span className="cam-pill">{t('photobooth.shot', { n: Math.min(shots.length + 1, total), total })}</span> : <span className="cam-spacer" />}
      </div>
      <div className="cam-stage">
        <div className="cam-frame" style={{ '--ar': windowAspect(layout) }}>
          <video ref={video} autoPlay playsInline muted className={facing === 'user' ? 'is-mirrored' : ''} />
          {count > 0 && <span className="pb-count" key={`${shots.length}-${count}`} aria-live="assertive">{count}</span>}
          {flash && <span className="pb-flash" />}
        </div>
      </div>
      <div className="cam-dock">
        {total > 1 && (
          <div className="pb-shots" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`pb-shot${shots[i] ? ' is-taken' : ''}`} />
            ))}
          </div>
        )}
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
  const [missing, setMissing] = useState(false)
  const [layoutId, setLayoutId] = useState('strip')
  const [step, setStep] = useState('choose')    // choose | camera | working | result
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState(null)    // { file, url } of the framed picture
  const [kamera, setKamera] = useState(undefined)   // Kamera Tamu status for this phone (kamera.py); false when off
  const [tab, setTab] = useState('kamera')      // kamera | photobooth, when Kamera Tamu is on
  const layout = layoutById(layoutId)
  const [inApp] = useState(inAppBrowser)
  const frameUrl = useBlobUrl(info?.photobooth ? `/invitations/${slug}/photobooth.png?layout=${layout.id}` : '')

  useEffect(() => {
    api.get(`/invitations/${slug}/photobooth/`)
      .then(({ data }) => setInfo(data))
      .catch(() => setMissing(true))
    kameraStatus(slug).then(data => setKamera(data.enabled ? data : false)).catch(() => setKamera(false))
  }, [slug])

  useEffect(() => {
    if (info?.names) document.title = `Photobooth · ${info.names}`
  }, [info])

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  async function finish(photos, frameSrc = frameUrl, using = layout) {
    setStep('working')
    try {
      const frame = await loadImage(frameSrc)
      const blob = await compose(frame, photos, using)
      const file = new File([blob], `photobooth-${slug}-${using.id}.jpg`, { type: 'image/jpeg' })
      setResult({ file, url: URL.createObjectURL(file) })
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

  function openCamera() {
    setNotice('')
    if (!navigator.mediaDevices?.getUserMedia) { setNotice(t('photobooth.noCamera')); return }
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

  const style = { '--pb-paper': info.paper, '--pb-ink': info.ink, '--pb-accent': info.accent }
  const many = layout.windows.length > 1
  return (
    <main className="pb-page" style={style}>
      <header className="pb-head">
        <p className="pb-eyebrow">{t(kamera && (tab === 'kamera' || !frames) ? 'kamera.tab' : 'photobooth.title')}</p>
        <h1 className="pb-names">{info.names}</h1>
        {info.date && <p className="pb-date">{info.date}</p>}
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

      {kamera && (tab === 'kamera' || !frames) && <KameraTamu slug={slug} status={kamera} names={info.names} onStory={frames ? storyFrom : null} />}

      {frames && (!kamera || tab === 'photobooth') && step === 'choose' && (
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
            <button type="button" className="pb-btn" disabled={!frameUrl} onClick={openCamera}>{t('photobooth.camera')}</button>
            <button type="button" className="pb-btn pb-btn-ghost" disabled={!frameUrl} onClick={() => gallery.current?.click()}>
              {t('photobooth.gallery')}
            </button>
          </div>
          {many && <p className="pb-hint">{t('photobooth.galleryHint', { n: layout.windows.length })}</p>}
          <input ref={gallery} type="file" accept="image/*" multiple={many} hidden onChange={onPick} />
        </section>
      )}

      {frames && (!kamera || tab === 'photobooth') && step === 'camera' && (
        <Camera layout={layout} names={info.names} onDone={finish} onCancel={() => setStep('choose')}
          onError={err => {
            // NotAllowedError: the guest (or an earlier visit) said no; the browser won't ask again by itself.
            setNotice(t(cameraErrorKey(err, 'photobooth')))
            setStep('choose')
          }} />
      )}

      {frames && (!kamera || tab === 'photobooth') && step === 'working' && <p className="pb-working" role="status">{t('photobooth.working')}</p>}

      {frames && (!kamera || tab === 'photobooth') && step === 'result' && result && (
        <section className="pb-result">
          <img className="pb-result-img" src={result.url} alt="" width="1080" height="1920" />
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
        {(!kamera || tab === 'photobooth') && <p className="pb-private">{t('photobooth.private')}</p>}
        <Link className="pb-back" to={`/${slug}`}>{t('photobooth.back')}</Link>
      </footer>
    </main>
  )
}
