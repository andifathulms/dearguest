// What both cameras on the photobooth page share (Kamera Tamu and Photobooth):
// the live stream, keeping the screen awake, a tap of feedback per shot, and the
// browsers that can't open a camera.
import { useEffect, useRef, useState } from 'react'

// The phone's camera on a <video>. `size`: the ideal [width, height]. Errors go
// to the latest `onError` without restarting the stream for a new callback.
export function useCameraStream(facing, size, onError) {
  const video = useRef(null)
  const failed = useRef(onError)
  failed.current = onError
  const [w, h] = size
  useEffect(() => {
    let live = true
    let stream = null
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: w }, height: { ideal: h } }, audio: false })
      .then(s => {
        if (!live) { s.getTracks().forEach(track => track.stop()); return }
        stream = s
        if (video.current) video.current.srcObject = s
      })
      .catch(err => { if (live) failed.current?.(err) })
    return () => { live = false; stream?.getTracks().forEach(track => track.stop()) }
  }, [facing, w, h])
  return video
}

// The screen stays on while a camera is open: guests hold the phone between
// shots, and a dimmed screen mid-pose loses the moment. Taken again when the
// guest comes back to the tab (the browser drops it when the page hides).
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined
    let lock = null
    let live = true
    const take = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(l => { if (live) lock = l; else l.release() }).catch(() => {})
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', take)
      lock?.release().catch(() => {})
    }
  }, [active])
}

// The page behind a full-screen camera doesn't scroll.
export function useNoScroll(active) {
  useEffect(() => {
    if (!active) return undefined
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [active])
}

// A short buzz per shot, where the phone allows it (Android; iPhones ignore it).
export const buzz = (ms = 25) => { try { navigator.vibrate?.(ms) } catch { /* not allowed */ } }

// A shutter click drawn with Web Audio (no file to load). Off unless the guest
// turns the sound on: a click during the akad would be out of place.
let audio = null
export function click() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    const now = audio.currentTime
    const noise = audio.createBuffer(1, Math.round(audio.sampleRate * 0.05), audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
    const src = audio.createBufferSource()
    src.buffer = noise
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0.5, now)
    src.connect(gain).connect(audio.destination)
    src.start(now)
  } catch { /* no audio: silent */ }
}

// The guest's sound choice, kept on this phone. Off by default.
const SOUND_KEY = 'vv-camera-sound'
export function useSound() {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(SOUND_KEY) === '1' } catch { return false } })
  const toggle = () => setOn(v => {
    try { localStorage.setItem(SOUND_KEY, v ? '0' : '1') } catch { /* private mode */ }
    return !v
  })
  return [on, toggle]
}

const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent || '')

// In-app browsers that often refuse the camera (Instagram, Facebook, TikTok, LINE).
// WhatsApp opens links in the phone's own browser tab, which works.
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|BytedanceWebview|Line\//i.test(ua())

export const isIOS = () => /iPhone|iPad|iPod/i.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1)

// The copy key for a camera that wouldn't open. `scope`: 'photobooth' (the
// guest can still pick from the gallery) or 'kamera' (no gallery there).
export function cameraErrorKey(err, scope) {
  if (err?.name === 'NotAllowedError') return `${scope}.${isIOS() ? 'cameraDeniedIos' : 'cameraDenied'}`
  return `${scope}.noCamera`
}
