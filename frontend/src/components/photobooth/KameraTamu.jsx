import { useEffect, useRef, useState } from 'react'
import { useCopy } from '../../copy/CopyContext.jsx'
import { formatEventDate } from '../../utils/dates.js'
import { develop, saveGuest, send } from './kamera.js'

// Kamera Tamu on the photobooth page (backend kamera.py): a disposable camera.
// The guest shoots their roll; each photo gets the film look on the phone and
// goes straight to the couple's album, at once or "developed" overnight (the
// couple's choice: status.instant). No preview, no retake. Before the camera
// opens the guest gives a name and a message for the couple, kept with the
// photos. A shot can also become a framed copy for the guest's story (onStory).

function Viewfinder({ slug, demo, left, setLeft, onClose, onStory }) {
  const { t } = useCopy()
  const video = useRef(null)
  const [facing, setFacing] = useState('environment')   // guests mostly photograph others
  const [flash, setFlash] = useState(false)
  const [busy, setBusy] = useState(false)
  const [queue, setQueue] = useState([])   // [{ key, shot, state: sending | sent | failed | refused, message }]
  const [last, setLast] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    let stream = null
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then(s => {
        if (!live) { s.getTracks().forEach(track => track.stop()); return }
        stream = s
        if (video.current) video.current.srcObject = s
      })
      .catch(err => setError(t(err?.name === 'NotAllowedError' ? 'photobooth.cameraDenied' : 'photobooth.noCamera')))
    return () => { live = false; stream?.getTracks().forEach(track => track.stop()) }
  }, [facing, t])

  // Leaving with photos still on their way loses them: ask first.
  const sending = queue.some(item => item.state === 'sending' || item.state === 'failed')
  useEffect(() => {
    if (!sending) return undefined
    const warn = e => { e.preventDefault(); e.returnValue = t('kamera.leave') }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [sending, t])

  // A frame is taken off the counter while its photo is on the way. If the
  // upload fails the server frees it, and so does the counter; a retry takes it
  // again. A photo that did upload but wasn't confirmed keeps its frame
  // (shot.claim): the retry only confirms it.
  function upload(key, shot, retry = false) {
    setQueue(q => q.map(item => (item.key === key ? { ...item, state: 'sending' } : item)))
    if (retry && !shot.claim) setLeft(l => l - 1)
    send(slug, shot)
      .then(serverLeft => {
        setQueue(q => q.map(item => (item.key === key ? { ...item, state: 'sent' } : item)))
        setLeft(l => Math.min(l, serverLeft))
      })
      .catch(err => {
        const code = err?.response?.data?.code
        const message = err?.response?.data?.detail
        setQueue(q => q.map(item => (item.key === key ? { ...item, state: code ? 'refused' : 'failed', message } : item)))
        if (code === 'roll' || code === 'full') setLeft(0)
        else if (!shot.claim) setLeft(l => l + 1)
      })
  }

  async function shoot() {
    if (busy || left <= 0 || !video.current?.videoWidth) return
    setBusy(true)
    setFlash(true)
    try {
      const shot = await develop(video.current, facing === 'user')
      setLast(shot)
      setLeft(l => l - 1)
      if (!demo) {
        const key = `${Date.now()}`
        setQueue(q => [...q, { key, shot, state: 'sending' }])
        upload(key, shot)
      }
    } finally {
      setTimeout(() => setFlash(false), 160)
      setBusy(false)
    }
  }

  const latest = queue[queue.length - 1]
  return (
    <div className="kt-camera">
      <div className="kt-viewfinder">
        <video ref={video} autoPlay playsInline muted className={facing === 'user' ? 'is-mirrored' : ''} />
        {flash && <span className="pb-flash" />}
        <span className="kt-counter" aria-live="polite">{left}</span>
        {error && <p className="kt-error" role="alert">{error}</p>}
      </div>
      <p className="kt-status" aria-live="polite">
        {demo && last ? t('kamera.demo')
          : latest?.state === 'failed' ? (
            <button type="button" className="kt-retry" onClick={() => upload(latest.key, latest.shot, true)}>{t('kamera.failed')}</button>
          ) : latest?.state === 'refused' ? latest.message
            : latest ? t(latest.state === 'sent' ? 'kamera.sent' : 'kamera.sending') : ' '}
      </p>
      {left <= 0 && <p className="kt-empty">{t('kamera.empty')}</p>}
      <div className="kt-controls">
        <button type="button" className="kt-side" onClick={() => setFacing(f => (f === 'user' ? 'environment' : 'user'))}>
          {t('photobooth.flip')}
        </button>
        <button type="button" className="kt-shutter" aria-label={t('kamera.shutter')} disabled={busy || left <= 0 || Boolean(error)} onClick={shoot} />
        <button type="button" className="kt-side" onClick={onClose}>{t('kamera.close')}</button>
      </div>
      {last && onStory && (
        <button type="button" className="pb-btn pb-btn-ghost kt-story" onClick={() => onStory(last.photo)}>{t('kamera.story')}</button>
      )}
    </div>
  )
}

// The photographer: a name and a message for the couple. Required before the
// camera opens; filled again from this phone's saved entry.
function Photographer({ slug, status, onReady }) {
  const { t } = useCopy()
  const demo = status.mode === 'demo'
  const [saved, setSaved] = useState({ name: status.name || '', message: status.message || '' })
  const [name, setName] = useState(saved.name)
  const [message, setMessage] = useState(saved.message)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = name.trim() && message.trim()

  async function submit(e) {
    e.preventDefault()
    if (!ready || busy) return
    setError('')
    if (demo || (name.trim() === saved.name && message.trim() === saved.message)) { onReady(); return }
    setBusy(true)
    try {
      const entry = await saveGuest(slug, name, message)
      setSaved(entry)
      onReady()
    } catch (err) {
      setError(err?.response?.data?.detail || t('kamera.saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="kt-form" onSubmit={submit}>
      <label className="kt-field">
        <span>{t('kamera.name')}</span>
        <input value={name} onChange={e => setName(e.target.value)} maxLength={60} autoComplete="name" required />
      </label>
      <label className="kt-field">
        <span>{t('kamera.message')}</span>
        <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={300} rows={3} required
          aria-describedby="kt-message-hint" />
        <small id="kt-message-hint">{t('kamera.messageHint')}</small>
      </label>
      {error && <p className="kt-form-error" role="alert">{error}</p>}
      <div className="pb-actions">
        <button type="submit" className="pb-btn" disabled={!ready || busy}>{t('kamera.open')}</button>
      </div>
      {!ready && <p className="pb-hint">{t('kamera.needs')}</p>}
    </form>
  )
}

export default function KameraTamu({ slug, status, onStory }) {
  const { t } = useCopy()
  const [open, setOpen] = useState(false)
  const [left, setLeft] = useState(status.left)
  const now = Date.now()
  const before = status.mode === 'live' && now < new Date(status.opens_at).getTime()
  const closed = !status.open

  if (open) {
    return <Viewfinder slug={slug} demo={status.mode === 'demo'} left={left} setLeft={setLeft} onClose={() => setOpen(false)} onStory={onStory} />
  }
  return (
    <section className="kt-intro" aria-labelledby="kt-title">
      <h2 id="kt-title" className="pb-step-title">{t('kamera.tab')}</h2>
      {status.mode === 'test' && <p className="kt-note">{t('kamera.test')}</p>}
      {status.mode === 'demo' && <p className="kt-note">{t('kamera.demo')}</p>}
      <p className="kt-text">{t(status.instant ? 'kamera.introNow' : 'kamera.intro')}</p>
      {closed ? (
        <p className="kt-closed">
          {before ? t('kamera.before', { date: formatEventDate(status.opens_at, status.timezone) }) : t(status.instant ? 'kamera.afterNow' : 'kamera.after')}
        </p>
      ) : left > 0 ? (
        <>
          <p className="kt-left">{t('kamera.left', { n: left, roll: status.roll })}</p>
          <Photographer slug={slug} status={status} onReady={() => setOpen(true)} />
        </>
      ) : (
        <p className="kt-closed">{t('kamera.empty')}</p>
      )}
      <p className="pb-hint">{t('kamera.private')}</p>
    </section>
  )
}
