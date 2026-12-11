import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { getTheme } from '../themes/registry.js'
import LiveCover, { LIVE } from './LiveCover.jsx'
import { Icon } from './icons.jsx'
import waxSeal from './art/wax-seal.webp'
import './SealMoment.css'
import api from '../api/client.js'

// The moment an invitation goes live (activation succeeded): the couple's own
// cover on the night cloth, the wax seal stamps their initials, one gold sheen,
// a few melati petals fall, then one clear next step. Once per invitation
// (localStorage); a tap on the backdrop or Escape closes it; with reduced motion
// it opens on its end state. Rhymes with the packs' openings, whose seal
// carries the initials too.

const KEY = slug => `vv:sealed:${slug}`
// Seen once, on any device: the server's sealed_at, or this browser's note.
export const alreadySealed = (slug, sealedAt) => Boolean(sealedAt) || (() => { try { return localStorage.getItem(KEY(slug)) === '1' } catch { return false } })()
const remember = slug => {
  try { localStorage.setItem(KEY(slug), '1') } catch { /* private mode */ }
  api.post(`/my/invitations/${slug}/sealed/`).catch(() => {})
}

const PETALS = Array.from({ length: 12 }, (_, i) => ({
  left: `${6 + ((i * 37) % 88)}%`, delay: `${1.1 + (i % 6) * 0.22}s`, dur: `${3.6 + (i % 4) * 0.5}s`, size: 9 + (i % 3) * 3, drift: (i % 2 ? 1 : -1) * (18 + (i % 5) * 6),
}))

export default function SealMoment({ inv, onClose }) {
  const close = useRef(null)
  const c = inv.couple || {}
  const [first, second] = c.groom_first ? [c.groom_name, c.bride_name] : [c.bride_name, c.groom_name]
  const initials = `${(first || 'A').trim()[0] || 'A'} & ${(second || 'B').trim()[0] || 'B'}`.toUpperCase()
  const live = LIVE.findIndex(x => x.id === inv.theme)
  const theme = getTheme(inv.theme)

  useEffect(() => {
    remember(inv.slug)
    close.current?.focus()
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inv.slug, onClose])

  return createPortal(
    <div className="dg dg-dark smo" role="dialog" aria-modal="true" aria-labelledby="smo-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="smo-petals" aria-hidden="true">
        {PETALS.map((p, i) => (
          <i key={i} style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, width: p.size, height: p.size * 1.5, '--sm-drift': `${p.drift}px` }} />
        ))}
      </div>
      <div className="smo-inner">
        <div className="smo-cover dg-phone" aria-hidden="true">
          <div className="dg-phone-screen">
            {live >= 0
              ? <LiveCover index={live} bride={first} groom={second} />
              : theme?.previewImage && <img src={theme.previewImage} alt="" />}
          </div>
          <div className="smo-seal"><img src={waxSeal} alt="" /><span>{initials}</span></div>
        </div>
        <div className="smo-text">
          <h2 id="smo-title" className="dg-h2">Undangan kalian <em>sudah aktif</em>.</h2>
          <p className="dg-lead">Tamu sudah bisa membukanya. Berikutnya: masukkan daftar tamu, lalu kirim tautan pribadi tiap tamu lewat WhatsApp.</p>
          <div className="smo-actions">
            <a className="dg-btn dg-btn-gold" href={`/dashboard/${inv.slug}`}>Tambah tamu &amp; kirim undangan {Icon.arrow}</a>
            <a className="dg-btn dg-btn-line on-dark" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan {Icon.external}</a>
            <button type="button" className="smo-later" ref={close} onClick={onClose}>Nanti saja</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
