// Shared marketing constants: the admin's WhatsApp line and the sitemap the
// header and footer both render.
const ADMIN_WA = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER || '6285111044573'

export const waLink = (msg) => `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(msg)}`
export const WA_HELP = waLink('Halo, saya ingin dibantu membuat undangan digital')

// "0851-1104-4573" from "6285111044573", for showing the number as text.
export const WA_DISPLAY = ('0' + ADMIN_WA.replace(/^62/, '')).replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3')

// Vowvella's own accounts, in the footer.
export const SOCIAL = [
  { id: 'instagram', label: 'Instagram', handle: '@vowvella.id', href: 'https://www.instagram.com/vowvella.id/' },
  { id: 'tiktok', label: 'TikTok', handle: '@vowvella', href: 'https://www.tiktok.com/@vowvella' },
]
export const MAKER = { name: 'Andi Fathul', href: 'https://andifathulms.github.io/en/' }

// Header menu. Hash links point at landing sections; from other pages they
// lead back to the landing page first.
export const NAV = [
  { label: 'Tema', to: '/tema' },
  { label: 'Cara Kerja', to: '/#cara-kerja' },
  { label: 'Harga', to: '/#harga' },
  { label: 'Blog', to: '/blog' },
  { label: 'FAQ', to: '/#faq' },
]
