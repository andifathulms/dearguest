// A live-stream link as the couple pasted it: which platform it is, and for
// YouTube the video id (watch?v=, youtu.be/, /live/, /shorts/, /embed/), so the
// invitation can play it in place. Anything else opens in a new tab.
const PLATFORMS = [
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'YouTube'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)facebook\.com$|(^|\.)fb\.watch$/, 'Facebook'],
  [/(^|\.)zoom\.us$/, 'Zoom'],
  [/^meet\.google\.com$/, 'Google Meet'],
]

export function parseStream(url) {
  let u
  try { u = new URL(String(url || '').trim()) } catch { return null }
  if (!/^https?:$/.test(u.protocol)) return null
  const host = u.hostname.toLowerCase()
  const platform = (PLATFORMS.find(([re]) => re.test(host)) || [])[1] || null
  let youtubeId = null
  if (platform === 'YouTube') {
    const parts = u.pathname.split('/').filter(Boolean)
    if (host.endsWith('youtu.be')) youtubeId = parts[0] || null
    else if (u.searchParams.get('v')) youtubeId = u.searchParams.get('v')
    else if (['live', 'shorts', 'embed'].includes(parts[0])) youtubeId = parts[1] || null
    if (youtubeId && !/^[\w-]{6,20}$/.test(youtubeId)) youtubeId = null
  }
  return { url: u.href, platform, youtubeId }
}

// before / live / after, from the event's times: live from 30 minutes before the
// start until its end (or 4 hours after the start when it has no end).
export function streamPhase(event, now = Date.now()) {
  if (!event?.start) return 'before'
  const start = new Date(event.start).getTime()
  const end = event.end ? new Date(event.end).getTime() : start + 4 * 3600e3
  if (now < start - 30 * 60e3) return 'before'
  return now <= end ? 'live' : 'after'
}
