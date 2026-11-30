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
  { slug: 'buku-tamu', name: 'Buku Tamu Digital', price: 50000, description: 'Penerima tamu memindai QR tamu di pintu: hitung kehadiran, nomor amplop, suvenir, dan layar sambutan.' },
  { slug: 'undangan-kedua', name: 'Undangan Kedua', price: 49000, description: 'Satu undangan lagi di akun yang sama, mis. untuk ngunduh mantu atau resepsi keluarga.' },
  { slug: 'bantu-isi', name: 'Kami Bantu Isi', price: 50000, description: 'Kirim data dan foto lewat WhatsApp, admin yang mengisi undangannya untuk kalian.' },
  { slug: 'aktif-1-tahun', name: 'Aktif 1 Tahun', price: 25000, description: 'Undangan tetap bisa dibuka sampai 1 tahun setelah pernikahan (standar 90 hari).' },
]

// 99000 -> "Rp99.000" (or "99.000" without the prefix).
export const formatRp = (n, prefix = true) => `${prefix ? 'Rp' : ''}${Number(n || 0).toLocaleString('id-ID')}`
