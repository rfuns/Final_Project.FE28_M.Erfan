export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0)

// Harga jual efektif sesuai PRD: priceDiscount dipakai jika tidak null dan lebih kecil dari price.
export const effectivePrice = (f) =>
  f.priceDiscount != null && f.priceDiscount < f.price ? f.priceDiscount : f.price
export const hasDiscount = (f) => f.priceDiscount != null && f.priceDiscount < f.price
export const discountPercent = (f) => Math.round((1 - f.priceDiscount / f.price) * 100)

// API mengembalikan ingredients dalam bentuk string JSON yang kadang terpecah menjadi array.
export function parseIngredients(raw) {
  if (!raw) return []
  const text = Array.isArray(raw) ? raw.join(',') : String(raw)
  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean)
  } catch {
    /* fallback di bawah */
  }
  return text
    .replace(/[[\]"]/g, '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-'

export const STATUS_LABEL = {
  pending: 'Menunggu Pembayaran',
  success: 'Berhasil',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
}

export const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#cbd5e1"/><text x="50%" y="50%" font-size="48" text-anchor="middle" dominant-baseline="middle">🍽️</text></svg>`,
  )

export const onImgError = (e) => {
  if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG
}
