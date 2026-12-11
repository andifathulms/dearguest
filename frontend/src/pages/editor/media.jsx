import { useEffect, useMemo, useState } from 'react'
import { EdIcon } from './Header.jsx'
import ImageCropper from '../../components/ui/ImageCropper.jsx'

// File pickers in the editor's own language and look, instead of the
// browser's "Choose File / no file selected". Each shows what is there now
// (or what was just picked), and takes a click, a tap or a dropped file.

function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return url
}

function useDrop(onFiles) {
  const [over, setOver] = useState(false)
  return {
    over,
    handlers: {
      onDragOver: e => { e.preventDefault(); setOver(true) },
      onDragLeave: () => setOver(false),
      onDrop: e => {
        e.preventDefault(); setOver(false)
        const files = [...(e.dataTransfer?.files || [])].filter(f => f.type.startsWith('image/'))
        if (files.length) onFiles(files)
      },
    },
  }
}

// One photo: a tile with the current picture, "Pilih foto" / "Ganti foto".
// `shape` sets the thumbnail: 'wide' (hero), 'round' (portraits), 'square'.
// With `crop` (a shape: 'portrait', 'square', 'wide'), a picked photo opens the
// crop dialog first; QRIS images and the like pass straight through.
export function PhotoDrop({ id, label, hint, current, pending, onFile: give, shape = 'square', crop, pendingNote = 'Belum disimpan' }) {
  const pendingUrl = useObjectUrl(pending)
  const img = pendingUrl || current
  const [picked, setPicked] = useState(null)
  const onFile = f => (crop ? setPicked(f) : give(f))
  const { over, handlers } = useDrop(files => onFile(files[0]))
  return (
    <div className="ed-field">
      {label && <label htmlFor={id}>{label}</label>}
      <label className={`ed-drop ${over ? 'over' : ''}`} {...handlers}>
        <span className={`ed-drop-thumb ${shape} ${img ? '' : 'empty'}`}>
          {img ? <img src={img} alt="" /> : EdIcon.upload}
        </span>
        <span className="ed-drop-text">
          <b>{img ? 'Ganti foto' : 'Pilih foto'}</b>
          <small>{pending ? pendingNote : 'Ketuk untuk memilih, atau seret foto ke sini'}</small>
        </span>
        <input id={id} className="ed-sr" type="file" accept="image/*"
          onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f) }} />
      </label>
      {hint && <p className="ed-hint">{hint}</p>}
      {picked && <ImageCropper file={picked} shape={crop} onCancel={() => setPicked(null)} onDone={f => { setPicked(null); give(f) }} />}
    </div>
  )
}

// Many photos at once (the gallery): a wide drop area.
export function PhotosDrop({ id, busy, progress, onFiles }) {
  const { over, handlers } = useDrop(onFiles)
  return (
    <label className={`ed-drop ed-drop-many ${over ? 'over' : ''} ${busy ? 'busy' : ''}`} {...handlers} aria-busy={busy || undefined}>
      <span className="ed-drop-thumb empty square">{EdIcon.upload}</span>
      <span className="ed-drop-text">
        <b>{busy ? progress : 'Tambah foto'}</b>
        <small>{busy ? 'Jangan tutup halaman ini dulu.' : 'Pilih beberapa sekaligus, atau seret ke sini. Foto dikecilkan otomatis.'}</small>
      </span>
      <input id={id} className="ed-sr" type="file" accept="image/*" multiple disabled={busy}
        onChange={e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) onFiles(files) }} />
    </label>
  )
}

const fileName = url => {
  try { return decodeURIComponent(new URL(url, window.location.href).pathname.split('/').pop()) } catch { return 'musik' }
}

// The couple's own music file: its name, a play control, "Ganti file".
export function AudioPick({ id, label, current, pending, onFile, pendingNote = 'Belum disimpan' }) {
  const pendingUrl = useObjectUrl(pending)
  const src = pendingUrl || current
  return (
    <div className="ed-field">
      <label htmlFor={id}>{label}</label>
      <div className="ed-audio">
        <span className="ed-audio-icon">{EdIcon.music}</span>
        <span className="ed-audio-name">
          {pending ? <><b>{pending.name}</b><small>{pendingNote}</small></>
            : current ? <><b>{fileName(current)}</b><small>File saat ini</small></>
              : <><b>Belum ada file</b><small>MP3 atau M4A</small></>}
        </span>
        <label className="ed-link" htmlFor={id}>{src ? 'Ganti file' : 'Pilih file'}</label>
        <input id={id} className="ed-sr" type="file" accept="audio/*"
          onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f) }} />
      </div>
      {src && <audio className="ed-audio-player" controls preload="none" src={src} />}
    </div>
  )
}
