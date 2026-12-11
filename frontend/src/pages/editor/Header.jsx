import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../brand/icons.jsx'
import { invitationUrl } from '../../utils/publicUrl.js'

// The editor's top bar: who this invitation is for, its status, and one
// primary action. Everything used less often sits in the menu.

export const EdIcon = {
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  link: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>,
  upload: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>,
  music: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>,
  chevron: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>,
  pencil: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M14 6l4 4" /></svg>,
}

export function coupleTitle(inv) {
  const c = inv.couple || {}
  const names = [c.bride_name, c.groom_name].map(n => (n || '').trim().split(/\s+/)[0]).filter(Boolean)
  return names.length ? names.join(' & ') : 'Undangan baru'
}

function Menu({ items }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDoc = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="ed-menu" ref={ref}>
      <button type="button" className="ed-icon-btn" aria-label="Menu lainnya" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {Icon.menu}
      </button>
      {open && (
        <div className="ed-menu-list" role="menu">
          {items.map(it => it.href ? (
            <a key={it.label} role="menuitem" href={it.href} target={it.external ? '_blank' : undefined}
              rel={it.external ? 'noopener noreferrer' : undefined} onClick={e => { it.onClick?.(e); setOpen(false) }}>
              {it.label}{it.external && Icon.external}
            </a>
          ) : (
            <button key={it.label} type="button" role="menuitem" className={it.danger ? 'danger' : ''} onClick={e => { setOpen(false); it.onClick(e) }}>{it.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function EditorHeader({ inv, saveStatus, showPreview, onTogglePreview, onCopyLink, onPublish, guardNav, onLogout }) {
  const live = inv.is_active
  return (
    <div className="ed-bar">
      <a className="ed-icon-btn ed-back" href="/my" onClick={guardNav} aria-label="Kembali ke Undangan Saya">{Icon.back}</a>
      <div className="ed-bar-title">
        <span className="ed-bar-names">{coupleTitle(inv)}</span>
        <small>
          <span className={`ed-badge ${live ? 'active' : 'draft'}`}>{live ? 'Aktif' : 'Coba gratis'}</span>
          <span className="ed-bar-url">{invitationUrl(inv.slug).replace(/^https?:\/\//, '')}</span>
        </small>
      </div>
      <div className="ed-bar-actions">
        {saveStatus}
        <button type="button" className="ed-link ed-hide-sm" onClick={onCopyLink}>{EdIcon.link}Salin link</button>
        <button type="button" className={`ed-link ed-preview-toggle ${showPreview ? 'on' : ''}`} aria-pressed={showPreview} onClick={onTogglePreview}>
          {EdIcon.eye}{showPreview ? 'Tutup pratinjau' : 'Pratinjau'}
        </button>
        {live
          ? <a className="ed-btn ed-btn-sm ed-hide-sm" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan{Icon.external}</a>
          : <button type="button" className="ed-btn ed-btn-sm ed-hide-sm" onClick={onPublish}>Publikasikan</button>}
        <Menu items={[
          { label: 'Undangan Saya', href: '/my', onClick: guardNav },
          { label: 'Tamu & RSVP', href: `/dashboard/${inv.slug}`, onClick: guardNav },
          { label: 'Buka pratinjau di tab baru', href: `/${inv.slug}`, external: true },
          { label: 'Uji coba Photobooth & Kamera Tamu', href: `/${inv.slug}/photobooth`, external: true },
          { label: 'Salin link undangan', onClick: onCopyLink },
          { label: 'Keluar', onClick: onLogout, danger: true },
        ]} />
      </div>
    </div>
  )
}
