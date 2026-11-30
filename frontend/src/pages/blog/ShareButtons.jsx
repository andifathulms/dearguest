import { useState } from 'react'
import api from '../../api/client.js'
import { Icon } from '../../brand/icons.jsx'
import { copyText } from '../../utils/clipboard.js'
import { publicUrl } from '../../utils/publicUrl.js'

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }
const ICONS = {
  whatsapp: Icon.whatsapp,
  facebook: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" /></svg>,
  x: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.2L5.6 21h-3l7.1-8.1L2.2 3h6.2l4.3 5.7L17.8 3zm-1 16.2h1.7L7.4 4.7H5.6l11.2 14.5z" /></svg>,
  telegram: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.1 2.9 11.2c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.5c.3-1.3-.5-1.8-1.4-1.1zM9.9 14.6l-.4 4-1.5-4.8 10.2-6.5-8.3 7.3z" /></svg>,
  copy: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>,
  native: <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>,
}

// The article's address for one channel: tagged so a reader who arrives
// through it counts as coming from a share (backend blog_views.source_of).
const shareUrl = (slug, channel) => `${publicUrl(`/blog/${slug}`)}?utm_source=${channel}&utm_medium=share`

const LINKS = {
  whatsapp: (url, title) => `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
  facebook: url => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (url, title) => `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
  telegram: (url, title) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
}
const NAMES = { whatsapp: 'WhatsApp', facebook: 'Facebook', x: 'X', telegram: 'Telegram', copy: 'Salin tautan', native: 'Bagikan…' }

function record(slug, channel) {
  api.post(`/blog/${slug}/share/`, { channel }).catch(() => {})
}

// Share buttons for an article. `variant="icons"` is the round row (byline,
// table of contents); `"block"` the labelled set at the end of the article.
// Phones with a share sheet get it first; everyone gets WhatsApp first after.
export default function ShareButtons({ article, variant = 'icons', label = 'Bagikan' }) {
  const [copied, setCopied] = useState('')
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const { slug, title } = article

  async function native() {
    try {
      await navigator.share({ title, text: article.excerpt || title, url: shareUrl(slug, 'native') })
      record(slug, 'native')
    } catch { /* closed without sharing */ }
  }

  function copy() {
    copyText(shareUrl(slug, 'copy'))
      .then(() => { setCopied('Tautan tersalin'); record(slug, 'copy') })
      .catch(() => setCopied('Gagal menyalin'))
    setTimeout(() => setCopied(''), 2200)
  }

  const channels = ['whatsapp', 'facebook', 'x', 'telegram']
  return (
    <div className={`bl-share ${variant}`}>
      {label && <span className="bl-share-label">{label}</span>}
      <div className="bl-share-buttons">
        {canNative && (
          <button type="button" className="bl-share-btn native" onClick={native} aria-label="Bagikan lewat menu ponsel">
            {ICONS.native}{variant === 'block' && <span>{NAMES.native}</span>}
          </button>
        )}
        {channels.map(ch => (
          <a key={ch} className={`bl-share-btn ${ch}`} href={LINKS[ch](shareUrl(slug, ch), title)} target="_blank"
            rel="noopener noreferrer" aria-label={`Bagikan ke ${NAMES[ch]}`} onClick={() => record(slug, ch)}>
            {ICONS[ch]}{variant === 'block' && <span>{NAMES[ch]}</span>}
          </a>
        ))}
        <button type="button" className="bl-share-btn copy" onClick={copy} aria-label="Salin tautan artikel">
          {ICONS.copy}{variant === 'block' && <span>{copied || NAMES.copy}</span>}
        </button>
      </div>
      {variant !== 'block' && <span className="bl-share-note" aria-live="polite">{copied}</span>}
    </div>
  )
}
