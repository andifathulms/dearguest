// One sound at a time on an invitation: while a video plays (the gallery's, the live
// stream's) the background music waits. Players announce when they start and stop;
// MusicPlayer listens and pauses while any player is playing or the tab is hidden.
export const MEDIA_EVENT = 'invitation:media'

export function mediaPlaying(id, playing) {
  window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: { id, playing } }))
}

// The YouTube embed's postMessage API (enablejsapi=1), without loading YouTube's
// script: once told we're "listening", the player reports its state in
// infoDelivery messages. 1 playing, 3 buffering; 2 paused, 0 ended.
export function youtubeState(data) {
  let msg = data
  if (typeof msg === 'string') {
    try { msg = JSON.parse(msg) } catch { return null }
  }
  if (!msg || typeof msg !== 'object') return null
  const state = msg.event === 'onStateChange' ? msg.info : msg.info?.playerState
  if (state === 1 || state === 3) return true
  if (state === 0 || state === 2) return false
  return null
}
