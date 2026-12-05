import { useRef, useState, useEffect } from 'react'
import { useCopy } from '../../copy/CopyContext.jsx'
import { MEDIA_EVENT } from '../../utils/mediaFocus.js'

function MusicNoteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="17.5" cy="15.5" r="2.5" />
      <path d="M9 17.5V6l11-2v9.5" />
    </svg>
  )
}

function MutedIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4z" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  )
}

// The music starts muted (autoplay rules) and is heard once the guest opens the
// invitation; the button mutes and unmutes it. It also stops for other sound: it pauses
// while the tab is hidden (the phone locked, another app or tab in front) and while a
// video on the page plays (utils/mediaFocus.js), and picks up where it was after.
export default function MusicPlayer({ musicUrl }) {
  const { t } = useCopy()
  const audioRef = useRef(null)
  const [unmuted, setUnmuted] = useState(false)
  const on = useRef(false)              // the guest wants to hear it (mirrors `unmuted`)
  const videos = useRef(new Set())      // players that are playing right now

  // Pause for a hidden tab or a playing video; otherwise play, muted or not as chosen.
  function sync() {
    const el = audioRef.current
    if (!el) return
    if (document.hidden || videos.current.size > 0) {
      el.pause()
      return
    }
    el.muted = !on.current
    el.play().catch(() => {
      // a browser that won't resume sound without a tap: show the music as off
      if (!on.current) return
      on.current = false
      setUnmuted(false)
      el.muted = true
      el.play().catch(() => {})
    })
  }

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = true
      if (!document.hidden) audioRef.current.play().catch(() => {})
    }
  }, [musicUrl])

  useEffect(() => {
    // Start playing (unmuted) when the guest opens the invitation via the cover gate.
    function handleOpen() {
      if (!audioRef.current) return
      on.current = true
      setUnmuted(true)
      sync()
    }
    function handleMedia(e) {
      const { id, playing } = e.detail || {}
      if (playing) videos.current.add(id)
      else videos.current.delete(id)
      sync()
    }
    window.addEventListener('invitation:open', handleOpen)
    window.addEventListener(MEDIA_EVENT, handleMedia)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.removeEventListener('invitation:open', handleOpen)
      window.removeEventListener(MEDIA_EVENT, handleMedia)
      document.removeEventListener('visibilitychange', sync)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function toggle() {
    if (!audioRef.current) return
    on.current = !unmuted
    // turning it on is a clear wish to hear it, even with a video still open
    if (on.current) videos.current.clear()
    setUnmuted(on.current)
    sync()
  }

  if (!musicUrl) return null

  return (
    <>
      <audio ref={audioRef} src={musicUrl} autoPlay loop />
      <button
        className={`music-btn ${unmuted ? 'music-playing' : ''}`}
        onClick={toggle}
        aria-label={unmuted ? t('music.off') : t('music.on')}
      >
        {unmuted ? <MusicNoteIcon /> : <MutedIcon />}
      </button>
    </>
  )
}
