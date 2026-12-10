import { useEffect, useState } from 'react'
import api from '../api/client.js'
import { photoboothUrl } from '../utils/publicUrl.js'

// The printable A6 card for the tables (backend photobooth.render_card): one QR
// that opens /<slug>/photobooth: Photobooth and Kamera Tamu, each an add-on.
// Shown in the dashboard's Hari-H and Kamera Tamu tabs, with the card itself as
// the preview, so the couple sees exactly what they print.

async function download(slug) {
  const res = await api.get(`/invitations/${slug}/photobooth-card.png`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  Object.assign(document.createElement('a'), { href: url, download: `kartu-qr-${slug}.png` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

// `owned`: { kamera, photobooth }, the add-ons the couple has; left out, it is asked of the API.
export default function PhotoboothQrCard({ slug, owned: known }) {
  const link = photoboothUrl(slug)
  const [preview, setPreview] = useState('')
  const [message, setMessage] = useState('')
  const [asked, setAsked] = useState(null)
  const owned = known ?? asked
  const kamera = Boolean(owned?.kamera)
  const frames = Boolean(owned?.photobooth)

  useEffect(() => {
    if (known !== undefined) return
    api.get(`/my/invitations/${slug}/kamera/`)
      .then(({ data }) => setAsked({ kamera: Boolean(data.tier), photobooth: Boolean(data.photobooth) }))
      .catch(() => setAsked({ kamera: false, photobooth: false }))
  }, [slug, known])

  useEffect(() => {
    let live = true
    let made = ''
    api.get(`/invitations/${slug}/photobooth-card.png`, { responseType: 'blob' })
      .then(({ data }) => { made = URL.createObjectURL(data); if (live) setPreview(made) })
      .catch(() => {})
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [slug, kamera])   // the card's wording follows the add-on

  function flash(text) {
    setMessage(text)
    setTimeout(() => setMessage(''), 2500)
  }

  return (
    <section className="vs-card pq" aria-labelledby={`pq-title-${kamera ? 'k' : 'p'}`}>
      <div className="pq-body">
        <div>
          <h3 id={`pq-title-${kamera ? 'k' : 'p'}`}>Kartu QR untuk meja tamu</h3>
          <p className="vs-hint">
            {kamera && frames ? 'Tamu memindai QR ini di acara: Kamera Tamu terbuka lebih dulu, dan Photobooth ada di sebelahnya. '
              : kamera ? 'Tamu memindai QR ini di acara untuk membuka Kamera Tamu. '
                : 'Tamu memindai QR ini di acara, memilih bingkai (1 foto, strip 3 foto atau grid 4 foto), berfoto, lalu menyimpan atau membagikannya ke story. '}
            Cetak kartunya (A6, 10,5 × 14,8 cm) dan letakkan di meja tamu atau dekat pelaminan.
            {owned && !kamera && frames ? ' Dengan tambahan Kamera Tamu, kartunya berubah menjadi kartu Kamera Tamu; unduh ulang setelah membelinya.' : ''}
          </p>
          {owned && !kamera && !frames && (
            <p className="vs-addon">
              <strong>Photobooth dan Kamera Tamu adalah tambahan.</strong> Kalian bisa mencobanya sekarang; tamu baru bisa
              memakainya setelah salah satunya aktif. Pilih di editor, kartu <em>Publikasikan</em> atau <em>Tambahan</em>.
            </p>
          )}
          <code className="vs-url">{link}</code>
          <div className="vs-actions">
            <button type="button" className="dg-btn dg-btn-ink dg-btn-sm"
              onClick={() => download(slug).catch(() => flash('Gagal mengunduh'))}>Unduh kartu QR (cetak)</button>
            <button type="button" className="dg-btn dg-btn-line dg-btn-sm"
              onClick={() => navigator.clipboard.writeText(link).then(() => flash('Link disalin')).catch(() => {})}>Salin link</button>
            <a className="dg-btn dg-btn-line dg-btn-sm" href={link} target="_blank" rel="noopener noreferrer">
              {kamera ? 'Coba kamera' : 'Coba photobooth'}
            </a>
          </div>
          {message && <p className="wm-message" role="status">{message}</p>}
        </div>
        <figure className="pq-preview">
          {preview
            ? <img src={preview} alt="Pratinjau kartu QR yang akan dicetak" width="310" height="437" />
            : <span className="pq-placeholder" aria-hidden="true" />}
        </figure>
      </div>
    </section>
  )
}
