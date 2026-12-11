import { useCallback, useEffect, useRef, useState } from 'react'
import { useCopy } from '../../copy/CopyContext.jsx'
import { formatEventDate } from '../../utils/dates.js'
import { develop, saveGuest, send } from './kamera.js'
import { buzz, cameraErrorKey, click, useCameraStream, useNoScroll, useSound, useWakeLock } from './camera.js'
import { CloseIcon, FlipIcon, SoundIcon, StoryIcon } from './icons.jsx'

// Kamera Tamu on the photobooth page (backend kamera.py): a disposable camera.
// The guest shoots their roll; each photo gets the film look on the phone and
// goes straight to the couple's album, at once or "developed" overnight (the
// couple's choice: status.instant). No preview, no retake. Before the camera
// opens the guest gives a name and a message for the couple, kept with the
// photos. A shot can also become a framed copy for the guest's story (onStory).

const AUTO_TRIES = 5          // automatic resends of a failed photo; the guest can always tap
const AUTO_EVERY = 15000      // ms between automatic resends while one is waiting

// The roll on this phone: frames left, and every shot of this visit with how its
// upload went. Lives above the viewfinder, so closing the camera doesn't drop a
// photo still on its way.
function useRoll(slug, status) {
  const { t } = useCopy()
  const demo = status.mode === 'demo'
  const [left, setLeft] = useState(status.left)
  const [queue, setQueue] = useState([])   // [{ key, shot, state: sending | sent | failed | refused | demo, message, tries }]
  const items = useRef(queue)
  items.current = queue

  // A frame is taken off the counter while its photo is on the way. If the
  // upload fails the server frees it, and so does the counter; a retry takes it
  // again. A photo that did upload but wasn't confirmed keeps its frame
  // (shot.claim): the retry only confirms it.
  const upload = useCallback((key, shot, retry = false) => {
    setQueue(q => q.map(item => (item.key === key ? { ...item, state: 'sending', tries: item.tries + (retry ? 1 : 0) } : item)))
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
  }, [slug])

  const add = useCallback(shot => {
    setLeft(l => l - 1)
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setQueue(q => [...q, { key, shot, state: demo ? 'demo' : 'sending', tries: 0 }])
    if (!demo) upload(key, shot)
  }, [demo, upload])

  const retryAll = useCallback((auto = false) => {
    for (const item of items.current) {
      if (item.state === 'failed' && (!auto || item.tries < AUTO_TRIES)) upload(item.key, item.shot, true)
    }
  }, [upload])

  const failed = queue.filter(item => item.state === 'failed').length
  const sending = queue.some(item => item.state === 'sending') || failed > 0

  // Venues lose signal: resend when it comes back, and every so often meanwhile.
  useEffect(() => {
    if (!failed) return undefined
    const again = () => retryAll(true)
    window.addEventListener('online', again)
    const timer = setInterval(() => { if (navigator.onLine !== false) again() }, AUTO_EVERY)
    return () => { window.removeEventListener('online', again); clearInterval(timer) }
  }, [failed, retryAll])

  // Leaving with photos still on their way loses them: ask first.
  useEffect(() => {
    if (!sending) return undefined
    const warn = e => { e.preventDefault(); e.returnValue = t('kamera.leave') }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [sending, t])

  return { demo, left: Math.max(left, 0), queue, failed, add, retryAll }
}

// One cell per frame of the roll: used before this visit, sent, on its way,
// failed. Never the photo itself: a disposable camera shows nothing until it's developed.
function Tray({ roll, earlier, queue }) {
  const cells = Math.max(roll, earlier + queue.length)
  return (
    <ol className="kt-tray" aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => {
        const item = i >= earlier ? queue[i - earlier] : null
        const state = i < earlier ? 'earlier' : item ? item.state : 'empty'
        return <li key={item?.key || i} className={`kt-cell is-${state}`} />
      })}
    </ol>
  )
}

function Viewfinder({ status, names, roll, onClose, onStory }) {
  const { t } = useCopy()
  const { demo, left, queue, failed, add, retryAll } = roll
  const [facing, setFacing] = useState('environment')   // guests mostly photograph others
  const [flash, setFlash] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [last, setLast] = useState(null)
  const [sound, toggleSound] = useSound()
  const video = useCameraStream(facing, [1920, 1440], err => setError(t(cameraErrorKey(err, 'kamera'))))
  useWakeLock(true)
  useNoScroll(true)

  async function shoot() {
    if (busy || left <= 0 || !video.current?.videoWidth) return
    setBusy(true)
    setFlash(true)
    buzz()
    if (sound) click()
    try {
      const shot = await develop(video.current, facing === 'user')
      setLast(shot)
      add(shot)
    } finally {
      setTimeout(() => setFlash(false), 160)
      setBusy(false)
    }
  }

  const latest = queue[queue.length - 1]
  const refused = [...queue].reverse().find(item => item.state === 'refused')
  const sending = queue.filter(item => item.state === 'sending').length
  return (
    <div className="cam kt-cam" role="dialog" aria-modal="true" aria-label={t('kamera.tab')}>
      <div className="cam-top">
        <button type="button" className="cam-icon" aria-label={t('kamera.close')} onClick={onClose}><CloseIcon /></button>
        <span className="cam-title">{names}</span>
        <span className="cam-right">
          <button type="button" className="cam-icon" aria-pressed={sound} aria-label={t('kamera.sound')} onClick={toggleSound}>
            <SoundIcon on={sound} />
          </button>
          <span className="kt-dial" role="status" aria-label={t('kamera.left', { n: left, roll: status.roll })}>
            <span key={left} className="kt-dial-num">{String(left).padStart(2, '0')}</span>
          </span>
        </span>
      </div>

      <div className="cam-stage">
        <div className="cam-frame" style={{ '--ar': 3 / 4 }}>
          <video ref={video} autoPlay playsInline muted className={facing === 'user' ? 'is-mirrored' : ''} />
          {flash && <span className="pb-flash" />}
          {error && <p className="cam-error" role="alert">{error}</p>}
          {left <= 0 && !error && (
            <div className="kt-done">
              <p className="kt-done-title">{t('kamera.doneTitle')}</p>
              <p>{t('kamera.doneText')}</p>
              <button type="button" className="pb-btn kt-done-btn" onClick={onClose}>{t('kamera.done')}</button>
            </div>
          )}
        </div>
      </div>

      <div className="cam-dock">
        {failed > 0 ? (
          <button type="button" className="kt-retry" onClick={() => retryAll()}>{t('kamera.retryAll', { n: failed })}</button>
        ) : (
          <p className="kt-status" aria-live="polite">
            {demo && latest ? t('kamera.demo')
              : refused && refused === latest ? refused.message
                : sending ? t('kamera.sending')
                  : latest ? t(status.rehearsal ? 'kamera.sentRehearsal' : 'kamera.sent') : t('kamera.hint')}
          </p>
        )}
        <Tray roll={status.roll} earlier={status.used} queue={queue} />
        <div className="cam-controls">
          <button type="button" className="cam-icon cam-icon-lg" aria-label={t('photobooth.flip')}
            onClick={() => setFacing(f => (f === 'user' ? 'environment' : 'user'))}><FlipIcon /></button>
          <button type="button" className="cam-shutter" aria-label={t('kamera.shutter')}
            disabled={busy || left <= 0 || Boolean(error)} onClick={shoot} />
          {last && onStory ? (
            <button type="button" className="cam-icon cam-icon-lg cam-labelled" onClick={() => onStory(last.photo)}>
              <StoryIcon /><span>{t('kamera.storyShort')}</span>
            </button>
          ) : <span className="cam-spacer" />}
        </div>
      </div>
    </div>
  )
}

// The disposable camera, drawn in the theme's colours, its frame counter showing
// what's left on this phone's roll.
function DisposableCamera({ left }) {
  return (
    <svg className="kt-art" viewBox="0 0 200 124" role="img" aria-hidden="true">
      <rect x="6" y="20" width="188" height="100" rx="14" className="kt-art-body" />
      <path d="M6 48V34a14 14 0 0 1 14-14h160a14 14 0 0 1 14 14v14z" className="kt-art-band" />
      <rect x="150" y="8" width="30" height="16" rx="4" className="kt-art-band" />
      <rect x="22" y="58" width="40" height="26" rx="5" className="kt-art-dark" />
      <circle cx="118" cy="76" r="31" className="kt-art-dark" />
      <circle cx="118" cy="76" r="21" className="kt-art-lens" />
      <circle cx="110" cy="68" r="6" className="kt-art-glint" />
      <rect x="24" y="94" width="34" height="18" rx="4" className="kt-art-counter" />
      <text x="41" y="107.5" textAnchor="middle" className="kt-art-num">{String(left).padStart(2, '0')}</text>
      <rect x="168" y="58" width="14" height="14" rx="3" className="kt-art-flash" />
    </svg>
  )
}

// The photographer: a name and a message for the couple. Required before the
// camera opens; the saved entry goes back up (onReady), so this visit asks once.
function Photographer({ slug, demo, onReady }) {
  const { t } = useCopy()
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = name.trim() && message.trim()
  const ideas = t('kamera.ideas').split('|').map(x => x.trim()).filter(Boolean)

  async function submit(e) {
    e.preventDefault()
    if (!ready || busy) return
    setError('')
    if (demo) { onReady({ name: name.trim(), message: message.trim() }); return }
    setBusy(true)
    try {
      onReady(await saveGuest(slug, name, message))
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
      {ideas.length > 0 && (
        <div className="kt-ideas" role="group" aria-label={t('kamera.ideasLabel')}>
          {ideas.map(idea => (
            <button key={idea} type="button" className={`kt-idea${message === idea ? ' is-on' : ''}`} onClick={() => setMessage(idea)}>{idea}</button>
          ))}
        </div>
      )}
      {error && <p className="kt-form-error" role="alert">{error}</p>}
      <div className="pb-actions">
        <button type="submit" className="pb-btn" disabled={!ready || busy}>{t('kamera.open')}</button>
      </div>
      {!ready && <p className="pb-hint">{t('kamera.needs')}</p>}
    </form>
  )
}

// Until the camera opens on the wedding day: a countdown, then a fresh status.
function Countdown({ at, onOpen }) {
  const { t } = useCopy()
  const [now, setNow] = useState(Date.now)
  const target = new Date(at).getTime()
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const ms = target - now
  useEffect(() => { if (ms <= 0) onOpen?.() }, [ms <= 0])   // eslint-disable-line react-hooks/exhaustive-deps
  if (ms <= 0) return null
  const mins = Math.ceil(ms / 60000)
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return <p className="kt-countdown">{d > 0 ? t('kamera.opensInDays', { d, h }) : t('kamera.opensIn', { h, m })}</p>
}

export default function KameraTamu({ slug, status, names, onStory, onPhotobooth, onRefresh }) {
  const { t } = useCopy()
  const [stage, setStage] = useState('hello')   // hello | photographer | camera
  const [who, setWho] = useState({ name: status.name || '', message: status.message || '' })   // this phone's photographer
  const known = Boolean(who.name && who.message)
  const roll = useRoll(slug, status)
  const now = Date.now()
  const before = status.mode === 'live' && now < new Date(status.opens_at).getTime()
  const closed = !status.open
  const { left, queue } = roll
  const sent = queue.filter(item => item.state === 'sent' || item.state === 'demo').length
  const last = [...queue].reverse().find(item => item.state === 'sent' || item.state === 'demo')

  return (
    <section className="kt-intro" aria-label={t('kamera.tab')}>
      {stage === 'camera' && (
        <Viewfinder status={status} names={names} roll={roll} onClose={() => setStage('hello')} onStory={onStory} />
      )}
      {status.mode === 'test' && <p className="kt-note">{t('kamera.test')}</p>}
      {status.rehearsal && <p className="kt-note">{t('kamera.rehearsal')}</p>}
      {status.mode === 'demo' && <p className="kt-note">{t('kamera.demo')}</p>}

      {closed ? (
        <div className="kt-card">
          <DisposableCamera left={before ? status.roll : 0} />
          <p className="kt-closed">
            {before ? t('kamera.before', { date: formatEventDate(status.opens_at, status.timezone) }) : t(status.instant ? 'kamera.afterNow' : 'kamera.after')}
          </p>
          {before && <Countdown at={status.opens_at} onOpen={onRefresh} />}
        </div>
      ) : left <= 0 ? (
        <div className="kt-card kt-end">
          <DisposableCamera left={0} />
          <h2 className="kt-title">{t('kamera.doneTitle')}</h2>
          <p className="kt-text">{sent > 0 ? t('kamera.doneSent', { n: sent }) : t('kamera.empty')}</p>
          <div className="pb-actions">
            {last && onStory && <button type="button" className="pb-btn" onClick={() => onStory(last.shot.photo)}>{t('kamera.story')}</button>}
            {onPhotobooth && <button type="button" className={last && onStory ? 'pb-btn pb-btn-ghost' : 'pb-btn'} onClick={onPhotobooth}>{t('kamera.tryPhotobooth')}</button>}
          </div>
        </div>
      ) : stage === 'hello' ? (
        <div className="kt-card">
          <DisposableCamera left={left} />
          <p className="kt-text">{t(status.instant ? 'kamera.introNow' : 'kamera.intro')}</p>
          <p className="kt-left">{t('kamera.left', { n: left, roll: status.roll })}</p>
          <div className="pb-actions">
            <button type="button" className="pb-btn pb-btn-lg" onClick={() => setStage(known ? 'camera' : 'photographer')}>
              {t(sent > 0 || status.used > 0 ? 'kamera.resume' : 'kamera.begin')}
            </button>
          </div>
          {known && (
            <button type="button" className="kt-link" onClick={() => setStage('photographer')}>{t('kamera.notMe', { name: who.name })}</button>
          )}
        </div>
      ) : (
        <div className="kt-card">
          <h2 className="kt-title">{t('kamera.whoTitle')}</h2>
          <p className="kt-text kt-text-sm">{t('kamera.whoText')}</p>
          <Photographer slug={slug} demo={status.mode === 'demo'} onReady={entry => { setWho(entry); setStage('camera') }} />
          <button type="button" className="kt-link" onClick={() => setStage('hello')}>{t('kamera.backStep')}</button>
        </div>
      )}
      {roll.failed > 0 && stage !== 'camera' && (
        <button type="button" className="kt-retry kt-retry-page" onClick={() => roll.retryAll()}>{t('kamera.retryAll', { n: roll.failed })}</button>
      )}
      <p className="pb-hint">{t('kamera.private')}</p>
    </section>
  )
}
