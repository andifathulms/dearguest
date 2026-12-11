import { useEffect, useState } from 'react'
import api from '../api/client.js'
import { photoboothUrl } from '../utils/publicUrl.js'

// The printable A6 cards for the tables (backend photobooth.render_card). Photobooth
// and Kamera Tamu each have their own card, with their own QR: the Photobooth one
// opens the frames (`?buka=foto`), the Kamera Tamu one the camera. The card itself
// is the preview, so the couple sees exactly what they print.

const COPY = {
  photobooth: {
    title: 'Kartu QR Photobooth',
    hint: 'Tamu memindai QR ini, memilih bingkai (1 foto, strip 3 foto atau grid 4 foto), berfoto, lalu menyimpan atau membagikannya ke story. Fotonya tetap di HP tamu. ',
    addon: 'Photobooth adalah tambahan.',
    other: ' QR-nya berbeda dari kartu Kamera Tamu: letakkan keduanya, misalnya Photobooth dekat pelaminan dan Kamera Tamu di meja.',
    tryIt: 'Coba photobooth',
  },
  kamera: {
    title: 'Kartu QR Kamera Tamu',
    hint: 'Tamu memindai QR ini untuk membuka Kamera Tamu: mereka memotret dari HP sendiri, dan fotonya masuk ke album kalian. ',
    addon: 'Kamera Tamu adalah tambahan.',
    other: ' QR-nya berbeda dari kartu Photobooth.',
    tryIt: 'Coba kamera',
  },
}

async function download(slug, kind) {
  const res = await api.get(`/invitations/${slug}/photobooth-card.png?kind=${kind}`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  Object.assign(document.createElement('a'), { href: url, download: `kartu-qr-${kind}-${slug}.png` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function useOwned(slug, known) {
  const [asked, setAsked] = useState(null)
  useEffect(() => {
    if (known !== undefined) return
    api.get(`/my/invitations/${slug}/kamera/`)
      .then(({ data }) => setAsked({ kamera: Boolean(data.tier), photobooth: Boolean(data.photobooth) }))
      .catch(() => setAsked({ kamera: false, photobooth: false }))
  }, [slug, known])
  return known ?? asked
}

// `kind`: 'photobooth' | 'kamera'. `owned`: { kamera, photobooth }, the add-ons the
// couple has; left out, it is asked of the API.
export default function PhotoboothQrCard({ slug, kind = 'photobooth', owned: known }) {
  const owned = useOwned(slug, known)
  const copy = COPY[kind]
  const link = photoboothUrl(slug, kind)
  const [preview, setPreview] = useState('')
  const [message, setMessage] = useState('')
  const has = Boolean(owned?.[kind])
  const both = Boolean(owned?.kamera && owned?.photobooth)

  useEffect(() => {
    let live = true
    let made = ''
    api.get(`/invitations/${slug}/photobooth-card.png?kind=${kind}`, { responseType: 'blob' })
      .then(({ data }) => { made = URL.createObjectURL(data); if (live) setPreview(made) })
      .catch(() => {})
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [slug, kind, has])   // the Kamera Tamu card names the roll once it is bought

  function flash(text) {
    setMessage(text)
    setTimeout(() => setMessage(''), 2500)
  }

  return (
    <section className="vs-card pq" aria-labelledby={`pq-title-${kind}`}>
      <div className="pq-body">
        <div>
          <h3 id={`pq-title-${kind}`}>{copy.title}</h3>
          <p className="vs-hint">
            {copy.hint}
            Cetak kartunya (A6, 10,5 × 14,8 cm) dan letakkan di meja tamu atau dekat pelaminan.
            {both ? copy.other : ''}
          </p>
          {owned && !has && (
            <p className="vs-addon">
              <strong>{copy.addon}</strong> Kalian bisa mencobanya sekarang; tamu baru bisa memakainya setelah aktif.
              Pilih di editor, kartu <em>Publikasikan</em> atau <em>Tambahan</em>.
            </p>
          )}
          <code className="vs-url">{link}</code>
          <div className="vs-actions">
            <button type="button" className="dg-btn dg-btn-ink dg-btn-sm"
              onClick={() => download(slug, kind).catch(() => flash('Gagal mengunduh'))}>Unduh kartu QR (cetak)</button>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm"
              onClick={() => navigator.clipboard.writeText(link).then(() => flash('Link disalin')).catch(() => {})}>Salin link</button>
            <a className="dg-btn dg-btn-line dg-btn-sm" href={link} target="_blank" rel="noopener noreferrer">{copy.tryIt}</a>
          </div>
          {message && <p className="wm-message" role="status">{message}</p>}
        </div>
        <figure className="pq-preview">
          {preview
            ? <img src={preview} alt={`Pratinjau ${copy.title.toLowerCase()} yang akan dicetak`} width="310" height="437" />
            : <span className="pq-placeholder" aria-hidden="true" />}
        </figure>
      </div>
    </section>
  )
}

// The Hari-H tab: the Photobooth card, and the Kamera Tamu card once it is bought.
export function TableQrCards({ slug }) {
  const owned = useOwned(slug, undefined)
  return (
    <>
      <PhotoboothQrCard slug={slug} kind="photobooth" owned={owned} />
      {owned?.kamera && <PhotoboothQrCard slug={slug} kind="kamera" owned={owned} />}
    </>
  )
}
