// Kamera Tamu on the guest's phone (backend kamera.py): the film look, and the
// upload straight to storage through the signed links the server hands out.
import api from '../../api/client.js'
import { drawCover } from './compose.js'
import { film } from './film.js'

export const PHOTO_SIZE = [1200, 1600]   // 3:4 portrait, like a print
const THUMB_SIZE = [300, 400]

// A random id this phone keeps for this site: the server counts the roll by it.
export function deviceId() {
  const KEY = 'vv-kamera-device'
  let id = ''
  try { id = localStorage.getItem(KEY) || '' } catch { /* private mode */ }
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
    try { localStorage.setItem(KEY, id) } catch { /* private mode: a fresh roll per visit */ }
  }
  return id
}

const toBlob = (canvas, quality) => new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))

// The film look runs in a worker where the browser can (OffscreenCanvas): it
// walks every pixel, and on a budget phone that would stall the shutter.
// Anywhere it can't, or if the worker fails, the same code runs here.
let worker = null
let workerBroken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined'
let jobs = 0
function filmWorker() {
  if (workerBroken) return null
  try {
    worker = worker || new Worker(new URL('./film.worker.js', import.meta.url), { type: 'module' })
  } catch {
    workerBroken = true
  }
  return worker
}

function inWorker(canvas, when) {
  const w = filmWorker()
  if (!w) return Promise.reject(new Error('no worker'))
  return createImageBitmap(canvas).then(bitmap => new Promise((resolve, reject) => {
    const id = (jobs += 1)
    const timer = setTimeout(() => { done(); reject(new Error('worker timeout')) }, 10000)
    const onMessage = ({ data }) => {
      if (data?.id !== id) return
      done()
      if (data.error) reject(new Error(data.error))
      else resolve({ photo: data.photo, thumb: data.thumb })
    }
    const onError = () => { done(); workerBroken = true; reject(new Error('worker error')) }
    function done() { clearTimeout(timer); w.removeEventListener('message', onMessage); w.removeEventListener('error', onError) }
    w.addEventListener('message', onMessage)
    w.addEventListener('error', onError)
    w.postMessage({ id, bitmap, when: when.getTime(), size: PHOTO_SIZE, thumb: THUMB_SIZE }, [bitmap])
  }))
}

async function onMainThread(canvas, when) {
  const [w, h] = PHOTO_SIZE
  film(canvas.getContext('2d', { willReadFrequently: true }), w, h, when)
  const thumb = document.createElement('canvas')
  ;[thumb.width, thumb.height] = THUMB_SIZE
  thumb.getContext('2d').drawImage(canvas, 0, 0, THUMB_SIZE[0], THUMB_SIZE[1])
  return { photo: await toBlob(canvas, 0.85), thumb: await toBlob(thumb, 0.8) }
}

// One shot from the live camera: { photo, thumb } JPEG blobs with the film look.
export async function develop(video, mirror) {
  const [w, h] = PHOTO_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  drawCover(canvas.getContext('2d', { willReadFrequently: true }), video, [0, 0, w, h], mirror)
  const when = new Date()
  try {
    return await inWorker(canvas, when)
  } catch {
    return onMainThread(canvas, when)
  }
}

async function put(link, blob) {
  const res = await fetch(link.url, { method: 'PUT', headers: link.headers, body: blob })
  if (!res.ok) throw new Error(`upload ${res.status}`)
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
// The server's answer is final (the files aren't there): no point retrying.
const final = err => [400, 403, 404].includes(err?.response?.status)

// Confirm an uploaded shot, retrying through a weak signal or a busy moment.
async function confirm(slug, id, device) {
  for (const delay of [0, 1000, 3000, 7000]) {
    if (delay) await wait(delay)
    try {
      return await api.post(`/invitations/${slug}/kamera/shots/${id}/done/`, { device })
    } catch (err) {
      if (final(err) || delay === 7000) throw err
    }
  }
  return null
}

// Claim a frame of the roll, upload both files, confirm. Returns the frames left.
// The shot remembers how far it got (shot.claim, shot.uploaded), so a retry
// picks up there: an uploaded photo is only confirmed again, never re-sent or
// counted twice. A failed upload frees its frame (the confirmation tells the
// server the files never came), so the retry starts afresh.
export async function send(slug, shot) {
  const device = deviceId()
  if (!shot.claim) {
    const { data } = await api.post(`/invitations/${slug}/kamera/shots/`,
      { device, size: shot.photo.size, thumb_size: shot.thumb.size })
    shot.claim = data
    shot.uploaded = false
  }
  const { claim } = shot
  if (!shot.uploaded) {
    try {
      await put(claim.photo, shot.photo)
      await put(claim.thumb, shot.thumb)
    } catch (err) {
      shot.claim = null
      await confirm(slug, claim.id, device).catch(() => {})
      throw err
    }
    shot.uploaded = true
  }
  try {
    await confirm(slug, claim.id, device)
  } catch (err) {
    if (final(err)) shot.claim = null   // refused: the files didn't arrive whole; start again
    throw err
  }
  return claim.left
}

// The photographer behind this phone: name and message for the couple.
export async function saveGuest(slug, name, message) {
  const { data } = await api.post(`/invitations/${slug}/kamera/guest/`, { device: deviceId(), name, message })
  return data
}

export const kameraStatus = slug => api.get(`/invitations/${slug}/kamera/`, { params: { device: deviceId() } }).then(r => r.data)
