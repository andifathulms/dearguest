import './status.css'

// One status vocabulary everywhere (/my, Tamu & RSVP, the editor): where an
// invitation stands. Each pill has an icon, so colour is never the only cue.
// "Draf" is retired: an unpaid invitation is "Coba gratis".
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }
const day = iso => { if (!iso) return null; const [y, m, dd] = iso.split('-').map(Number); return Date.UTC(y, m - 1, dd) }

export function stageOf(inv) {
  if (!inv) return null
  const now = today()
  if (inv.expires_at && day(inv.expires_at) < now) return 'berakhir'
  if (inv.is_active) {
    const w = day(inv.wedding_date)
    if (w === now) return 'harih'
    if (w !== null && w < now) return 'selesai'
    return 'aktif'
  }
  if (inv.has_activation_code) return 'kode'
  if (inv.activation_requested) return 'menunggu'
  return 'coba'
}

export const STAGE_LABEL = {
  coba: 'Coba gratis', menunggu: 'Menunggu konfirmasi', kode: 'Lunas · masukkan kode',
  aktif: 'Aktif', harih: 'Hari-H', selesai: 'Selesai', berakhir: 'Berakhir',
}

const I = {
  coba: <path d="M5 12h14M12 5v14" />,
  menunggu: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
  kode: <><rect x="4" y="9" width="16" height="10" rx="2" /><path d="M8 9V7a4 4 0 0 1 8 0" /></>,
  aktif: <path d="m5 12 4.5 4.5L19 7" />,
  harih: <path d="M12 4.5 14.2 9l5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.7l5-.7z" />,
  selesai: <><path d="m5 12 4.5 4.5L19 7" /><path d="m10 12 4.5 4.5" opacity=".5" /></>,
  berakhir: <><circle cx="12" cy="12" r="8" /><path d="m8.5 15.5 7-7" /></>,
}

export function StatusPill({ stage, className = '' }) {
  if (!stage) return null
  return (
    <span className={`st-pill st-pill-${stage} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{I[stage]}</svg>
      {STAGE_LABEL[stage]}
    </span>
  )
}
