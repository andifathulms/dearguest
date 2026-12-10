import { useCallback, useEffect, useState } from 'react'
import api from '../api/client.js'
import { photoboothUrl } from '../utils/publicUrl.js'
import { zip } from '../utils/zip.js'

// The couple's "Kamera Tamu" tab (backend kamera.py): their guests' disposable-
// camera photos. Hidden until they "develop" (07:00 the morning after the
// last event), then a grid to view, delete and download; deleted for good
// 60 days later. Their own try-outs show at once.

const when = iso => new Date(iso).toLocaleString('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
})
const ZIP_BATCH = 300   // photos per zip file: keeps each download a sane size

function Grid({ photos, onDelete, label }) {
  return (
    <ul className="ka-grid" aria-label={label}>
      {photos.map(p => (
        <li key={p.id} className="ka-item">
          <a href={p.photo} target="_blank" rel="noopener noreferrer" className="ka-thumb">
            <img src={p.thumb} alt="" loading="lazy" width="300" height="400" />
          </a>
          <button type="button" className="ka-delete" aria-label="Hapus foto"
            onClick={() => { if (window.confirm('Hapus foto ini? Tidak bisa dikembalikan.')) onDelete(p.id) }}>×</button>
        </li>
      ))}
    </ul>
  )
}

export default function KameraAlbum({ slug }) {
  const [album, setAlbum] = useState(null)
  const [photos, setPhotos] = useState([])
  const [progress, setProgress] = useState('')

  const load = useCallback(() => api.get(`/my/invitations/${slug}/kamera/`).then(({ data }) => {
    setAlbum(data)
    setPhotos(data.photos)
  }).catch(() => {}), [slug])

  useEffect(() => { load() }, [load])

  async function more() {
    const { data } = await api.get(`/my/invitations/${slug}/kamera/`, { params: { offset: album.next_offset } })
    setPhotos(list => [...list, ...data.photos])
    setAlbum(a => ({ ...a, next_offset: data.next_offset }))
  }

  async function remove(id) {
    await api.delete(`/my/invitations/${slug}/kamera/${id}/`)
    setPhotos(list => list.filter(p => p.id !== id))
    setAlbum(a => ({ ...a, count: Math.max(a.count - (a.tests.some(t => t.id === id) ? 0 : 1), 0), tests: a.tests.filter(t => t.id !== id) }))
  }

  // Every photo, fetched straight from storage, zipped in the browser.
  async function downloadAll() {
    try {
      let all = [...photos]
      let next = album.next_offset
      while (next != null) {
        const { data } = await api.get(`/my/invitations/${slug}/kamera/`, { params: { offset: next } })
        all = all.concat(data.photos)
        next = data.next_offset
      }
      for (let start = 0; start < all.length; start += ZIP_BATCH) {
        const batch = all.slice(start, start + ZIP_BATCH)
        const files = []
        for (const [i, p] of batch.entries()) {
          setProgress(`Mengunduh ${start + i + 1} dari ${all.length}…`)
          const res = await fetch(p.photo)
          if (!res.ok) throw new Error(`photo ${res.status}`)
          files.push({ name: `kamera-tamu-${String(start + i + 1).padStart(4, '0')}.jpg`, data: new Uint8Array(await res.arrayBuffer()) })
        }
        const part = all.length > ZIP_BATCH ? `-${start / ZIP_BATCH + 1}` : ''
        const url = URL.createObjectURL(zip(files))
        Object.assign(document.createElement('a'), { href: url, download: `kamera-tamu-${slug}${part}.zip` }).click()
        setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
      setProgress('Selesai. Simpan file ZIP-nya di tempat aman.')
    } catch {
      setProgress('Gagal mengunduh. Coba lagi; tautan foto berlaku 1 jam, muat ulang halaman bila perlu.')
    }
  }

  if (!album) return <div className="dr-empty">Memuat…</div>
  if (!album.available) {
    return <div className="dg dg-inline ka"><section className="vs-card"><h3>Kamera Tamu</h3><p className="vs-hint">Segera hadir.</p></section></div>
  }

  const tryLink = photoboothUrl(slug)
  return (
    <div className="dg dg-inline ka">
      <section className="vs-card" aria-labelledby="ka-title">
        <h3 id="ka-title">Kamera Tamu</h3>
        <p className="vs-hint">
          Seperti kamera sekali pakai: tamu memindai QR di meja, lalu memotret dengan HP mereka sendiri
          {album.tier ? `, ${album.tier.roll} foto per HP` : ''}. Fotonya &ldquo;dicuci&rdquo; semalam dan hanya kalian yang bisa melihatnya.
          QR-nya sama dengan kartu Photobooth di tab Hari-H.
        </p>
        {album.tier ? (
          <p className="vs-hint ka-schedule">
            Kamera dibuka <strong>{when(album.opens_at)}</strong> sampai <strong>{when(album.closes_at)}</strong>.
            Foto jadi <strong>{when(album.reveal_at)}</strong>, dan dihapus otomatis <strong>{when(album.delete_at)}</strong>, jadi unduh sebelum itu.
          </p>
        ) : (
          <p className="vs-addon">
            <strong>Kamera Tamu belum dibeli.</strong> Kalian bisa mencobanya sekarang (foto uji coba langsung muncul di bawah).
            Untuk tamu, pilih <em>Kamera Tamu</em> di editor, kartu <em>Publikasikan</em> atau <em>Tambahan</em>.
            {album.requested ? ' Permintaan kalian sudah kami terima.' : ''}
          </p>
        )}
        <div className="vs-actions">
          <a className="dg-btn dg-btn-line dg-btn-sm" href={tryLink} target="_blank" rel="noopener noreferrer">Coba kamera</a>
        </div>
      </section>

      {album.tier && (
        <section className="vs-card" aria-labelledby="ka-album-title">
          <h3 id="ka-album-title">Album tamu</h3>
          {!album.revealed ? (
            <p className="ka-developing">
              {album.count > 0
                ? <><strong className="dg-num">{album.count}</strong> foto dari <strong className="dg-num">{album.phones}</strong> HP sedang dicuci. Jadi {when(album.reveal_at)}.</>
                : 'Belum ada foto. Foto tamu muncul di sini setelah dicuci.'}
            </p>
          ) : album.count === 0 ? (
            <p className="vs-hint">Tidak ada foto dari tamu.</p>
          ) : (
            <>
              <div className="vs-actions">
                <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={downloadAll}>Unduh semua ({album.count} foto, ZIP)</button>
                {progress && <span className="vs-hint" role="status">{progress}</span>}
              </div>
              <Grid photos={photos} onDelete={remove} label="Foto dari tamu" />
              {album.next_offset != null && (
                <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={more}>Tampilkan lebih banyak</button>
              )}
            </>
          )}
        </section>
      )}

      {album.tests.length > 0 && (
        <section className="vs-card" aria-labelledby="ka-tests-title">
          <h3 id="ka-tests-title">Foto uji coba kalian</h3>
          <p className="vs-hint">Hanya terlihat oleh kalian dan tidak dihitung sebagai foto tamu.</p>
          <Grid photos={album.tests} onDelete={remove} label="Foto uji coba" />
        </section>
      )}
    </div>
  )
}
