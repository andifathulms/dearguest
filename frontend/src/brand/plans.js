// Fallback pricing if /api/site/marketing/ can't be reached: what migration
// 0064 seeds (one price per invitation, plus add-ons). The admin's copy (Plan,
// Tambahan) is the one shown normally.
export const DEFAULT_PLANS = [
  {
    slug: 'gratis', name: 'Coba Gratis', price: 0, compare_at_price: null, badge: '', is_featured: false,
    audience: 'Buat dan lihat pratinjau sepuasnya, tanpa transfer dulu.', cta_label: 'Mulai gratis',
    features: ['Semua tema dan fitur bisa dicoba', 'Pratinjau langsung saat mengisi', 'Bayar hanya saat siap dibagikan'],
  },
  {
    slug: 'premium', name: 'Undangan', price: 79000, compare_at_price: null, badge: 'Sekali bayar', is_featured: true,
    audience: 'Satu undangan lengkap, semua fitur, tanpa biaya bulanan.', cta_label: 'Buat undangan',
    features: ['Semua tema berlukis', 'Tautan pribadi untuk setiap tamu', 'Kirim lewat WhatsApp dari daftar tamu',
      'RSVP, ucapan & amplop digital', 'Galeri foto, kisah cinta & musik', 'Tanpa watermark, aktif sampai 90 hari setelah acara'],
  },
]

export const DEFAULT_ADDONS = [
  { slug: 'photobooth', name: 'Photobooth', price: 15000, description: 'Bingkai undangan kalian untuk foto tamu: 1 foto, strip 3 foto atau grid 4 foto, langsung ke story.' },
  { slug: 'kamera-tamu-5', name: 'Kamera Tamu (5 foto)', price: 49000, description: 'Tamu memotret dengan HP mereka, 5 foto per HP, lengkap dengan nama dan ucapan. Hanya untuk kalian.' },
  { slug: 'kamera-tamu-10', name: 'Kamera Tamu (10 foto)', price: 89000, description: 'Seperti kamera sekali pakai: 10 foto per HP tamu, lengkap dengan nama dan ucapan. Hanya untuk kalian.' },
]

// 99000 -> "Rp99.000" (or "99.000" without the prefix).
export const formatRp = (n, prefix = true) => `${prefix ? 'Rp' : ''}${Number(n || 0).toLocaleString('id-ID')}`
