import { useEffect, useId, useRef } from 'react'
import { mediaPlaying, youtubeState } from '../../utils/mediaFocus.js'

const ORIGIN = 'https://www.youtube-nocookie.com'

// The YouTube player, loaded only after the guest taps play (the gallery's videos, the
// live stream). While it plays, the invitation's music waits (utils/mediaFocus.js); when
// it's paused or ends, the music comes back. If the player never reports its state, the
// music stays paused until the guest turns it back on.
export default function YouTubeEmbed({ id, title }) {
  const ref = useRef(null)
  const key = useId()

  useEffect(() => {
    const frame = ref.current
    mediaPlaying(key, true)   // it was just tapped and autoplays
    let heard = false
    let tries = 0
    const hello = () => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: key, channel: 'widget' }), ORIGIN)
    // the player only answers once it's ready: ask until it does (at most ~10 s)
    const timer = setInterval(() => { if (heard || ++tries > 20) clearInterval(timer); else hello() }, 500)
    function onMessage(e) {
      if (e.source !== frame?.contentWindow) return
      heard = true
      const playing = youtubeState(e.data)
      if (playing !== null) mediaPlaying(key, playing)
    }
    window.addEventListener('message', onMessage)
    frame?.addEventListener('load', hello)
    return () => {
      clearInterval(timer)
      window.removeEventListener('message', onMessage)
      frame?.removeEventListener('load', hello)
      mediaPlaying(key, false)
    }
  }, [key])

  return (
    <iframe
      ref={ref}
      src={`${ORIGIN}/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      title={title}
    />
  )
}
