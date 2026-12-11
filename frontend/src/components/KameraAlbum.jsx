import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client.js'
import { formatEventDate, formatEventTime } from '../utils/dates.js'
import PhotoboothQrCard from './PhotoboothQrCard.jsx'
import KameraViewer from './KameraViewer.jsx'
import { zip } from '../utils/zip.js'

// The couple's "Kamera Tamu" tab (backend kamera.py): their guests' disposable-
// camera photos, each with who took it, and the photographers' messages. Shown
// as they arrive, or hidden until they "develop" at 07:00 the morning after the
// last event (the couple's choice); a grid to view, delete and download;
// deleted for good 60 days after that morning. Their own try-outs show at once.

// In the wedding's own zone ("Minggu, 13 Desember 2026 pukul 07.00 WIB"), never the device's.
const at = tz => iso => `${formatEventDate(iso, tz)} pukul ${formatEventTime(iso, tz)}`
const ZIP_BATCH = 300   // photos per zip file: keeps each download a sane size
// "0007-raka-pratama.jpg": the photographer in the file name.
const fileName = (n, by) => {
  const who = (by || '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[\s_]+/g, '-').slice(0, 40)
  return `${String(n).padStart(4, '0')}${who ? `-${who}` : ''}.jpg`
}

// When the guests' photos show: as they arrive, or like film, the next morning.
function RevealChoice({ album, onChange }) {
  const [busy, setBusy] = useState(false)
  async function pick(reveal) {
    if (reveal === album.reveal || busy) return
    setBusy(true)
    try { await onChange(reveal) } finally { setBusy(false) }
  }
  const options = [
    ['now', 'Langsung', 'Setiap foto muncul di sini begitu tamu memotretnya.'],
    ['morning', 'Besok pagi', 'Seperti film: semua foto "dicuci" semalam dan muncul bersamaan pukul 07.00.'],
  ]
  return (
    <fieldset className="ka-reveal" disabled={busy}>
      <legend>Kapan foto tamu terlihat</legend>
      {options.map(([value, label, hint]) => (
        <label key={value} className={`ka-reveal-option${album.reveal === value ? ' is-on' : ''}`}>
          <input type="radio" name="ka-reveal" value={value} checked={album.reveal === value} onChange={() => pick(value)} />
          <span><strong>{label}</strong><small>{hint}</small></span>
        </label>
      ))}
    </fieldset>
  )
}

function Grid({ photos, onDelete, onOpen, label }) {
  return (
    <ul className="ka-grid" aria-label={label}>
      {photos.map((p, i) => (
        <li key={p.id} className="ka-item">
          <button type="button" className="ka-thumb" onClick={() => onOpen(i)} aria-label={p.by ? `Lihat foto dari ${p.by}` : 'Lihat foto'}>
            <img src={p.thumb} alt="" loading="lazy" width="300" height="400" />
          </button>
          {p.by && <span className="ka-by">{p.by}</span>}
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
  const [viewer, setViewer] = useState(null)   // { list: 'guests' | 'tests', start, play }
  const [who, setWho] = useState('')            // show one photographer's photos ('' = all)
  const loading = useRef(false)
  const closeViewer = useCallback(() => setViewer(null), [])

  const load = useCallback(() => api.get(`/my/invitations/${slug}/kamera/`).then(({ data }) => {
    setAlbum(data)
    setPhotos(data.photos)
  }).catch(() => {}), [slug])

  useEffect(() => { load() }, [load])

  const more = useCallback(async () => {
    if (loading.current || album?.next_offset == null) return
    loading.current = true
    try {
      const { data } = await api.get(`/my/invitations/${slug}/kamera/`, { params: { offset: album.next_offset } })
      setPhotos(list => [...list, ...data.photos])
      setAlbum(a => ({ ...a, next_offset: data.next_offset }))
    } finally {
      loading.current = false
    }
  }, [slug, album?.next_offset])

  async function setReveal(reveal) {
    const { data } = await api.patch(`/my/invitations/${slug}/kamera/`, { reveal })
    setAlbum(data)
    setPhotos(data.photos)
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
          files.push({ name: fileName(start + i + 1, p.by), data: new Uint8Array(await res.arrayBuffer()) })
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

  const when = at(album.timezone)
  const photographers = [...new Set(photos.map(p => p.by).filter(Boolean))]
  const shown = who ? photos.filter(p => p.by === who) : photos
  const viewing = viewer?.list === 'tests' ? album.tests : shown
  return (
    <div className="dg dg-inline ka">
      <section className="vs-card" aria-labelledby="ka-title">
        <h3 id="ka-title">Kamera Tamu</h3>
        <p className="vs-hint">
          Seperti kamera sekali pakai: tamu memindai QR di meja, lalu memotret dengan HP mereka sendiri
          {album.tier ? `, ${album.tier.roll} foto per HP` : ''}. Sebelum memotret, tamu menulis nama dan ucapan untuk kalian.
          Hanya kalian yang bisa melihat foto dan ucapannya. Tamu membukanya dengan memindai kartu QR di bawah.
        </p>
        {album.tier ? (
          <p className="vs-hint ka-schedule">
            Kamera dibuka <strong>{when(album.opens_at)}</strong> sampai <strong>{when(album.closes_at)}</strong>.
            {album.reveal === 'morning' && <>Foto jadi <strong>{when(album.reveal_at)}</strong>, dan </>}
            {album.reveal === 'morning' ? 'dihapus' : 'Foto dihapus'} otomatis <strong>{when(album.delete_at)}</strong>, jadi unduh sebelum itu.
          </p>
        ) : (
          <p className="vs-addon">
            <strong>Kamera Tamu belum dibeli.</strong> Kalian bisa mencobanya sekarang (foto uji coba langsung muncul di bawah).
            Untuk tamu, pilih <em>Kamera Tamu</em> di editor, kartu <em>Publikasikan</em> atau <em>Tambahan</em>.
            {album.requested ? ' Permintaan kalian sudah kami terima.' : ''}
          </p>
        )}
      </section>

      <section className="vs-card" aria-label="Pengaturan Kamera Tamu">
        <RevealChoice album={album} onChange={setReveal} />
      </section>

      <PhotoboothQrCard slug={slug} kind="kamera" owned={{ kamera: Boolean(album.tier), photobooth: album.photobooth }} />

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
                <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" onClick={() => setViewer({ list: 'guests', start: 0, play: true })}>Putar slideshow</button>
                <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={downloadAll}>Unduh semua ({album.count} foto, ZIP)</button>
                {progress && <span className="vs-hint" role="status">{progress}</span>}
              </div>
              {photographers.length > 1 && (
                <div className="ka-filter" role="group" aria-label="Fotografer">
                  {['', ...photographers].map(name => (
                    <button key={name || '*'} type="button" aria-pressed={who === name}
                      className={`ka-chip${who === name ? ' is-on' : ''}`} onClick={() => setWho(name)}>{name || 'Semua'}</button>
                  ))}
                </div>
              )}
              <Grid photos={shown} onDelete={remove} onOpen={i => setViewer({ list: 'guests', start: i, play: false })} label="Foto dari tamu" />
              {album.next_offset != null && (
                <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={more}>Tampilkan lebih banyak</button>
              )}
            </>
          )}
        </section>
      )}

      {album.guests?.length > 0 && (
        <section className="vs-card" aria-labelledby="ka-guests-title">
          <h3 id="ka-guests-title">Ucapan dari para fotografer</h3>
          <ul className="ka-guests">
            {album.guests.map((g, i) => (
              <li key={i}>
                <p className="ka-guest-name"><strong>{g.name}</strong> <span className="dg-num">· {g.photos} foto</span></p>
                <p className="ka-guest-message">{g.message}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {album.tests.length > 0 && (
        <section className="vs-card" aria-labelledby="ka-tests-title">
          <h3 id="ka-tests-title">Foto uji coba kalian</h3>
          <p className="vs-hint">Hanya terlihat oleh kalian dan tidak dihitung sebagai foto tamu.</p>
          <Grid photos={album.tests} onDelete={remove} onOpen={i => setViewer({ list: 'tests', start: i, play: false })} label="Foto uji coba" />
        </section>
      )}
      {viewer && viewing.length > 0 && (
        <KameraViewer photos={viewing} start={Math.min(viewer.start, viewing.length - 1)} play={viewer.play}
          onClose={closeViewer} onDelete={remove} onNeedMore={viewer.list === 'guests' && !who ? more : undefined} />
      )}
    </div>
  )
}
