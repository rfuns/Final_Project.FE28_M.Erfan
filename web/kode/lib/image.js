import { api } from './api'

// Format yang diterima: semua file gambar (jpg, jpeg, png, gif, webp, bmp, svg, avif, ...).
export const IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.png,.gif,.webp,.bmp,.svg,.avif'
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|avif|ico|tiff?)$/i
export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, gambar diperkecil sebelum dikirim

// Sebagian sistem tidak mengisi file.type, jadi ekstensi juga diperiksa.
export function validateImageFile(file) {
  if (!file) return 'Pilih file gambar terlebih dahulu.'
  if (!file.type.startsWith('image/') && !IMAGE_EXT.test(file.name)) {
    return 'File harus berupa gambar (JPG, JPEG, PNG, GIF, WebP, dan lainnya).'
  }
  if (file.size > MAX_FILE_SIZE) return 'Ukuran gambar maksimal 10 MB.'
  return null
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Format gambar ini tidak dapat dibaca oleh browser. Coba JPG atau PNG.'))
    img.src = src
  })
}

// Memotong gambar menjadi persegi di tengah lalu memperkecilnya.
async function renderSquare(file, size) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const side = Math.min(img.naturalWidth || size, img.naturalHeight || size)
    const sx = ((img.naturalWidth || side) - side) / 2
    const sy = ((img.naturalHeight || side) - side) / 2
    const target = Math.min(size, side || size)
    const canvas = document.createElement('canvas')
    canvas.width = target
    canvas.height = target
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff' // latar untuk PNG/SVG transparan
    ctx.fillRect(0, 0, target, target)
    ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target)
    return canvas
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const toBlob = (canvas, type, quality) => new Promise((r) => canvas.toBlob(r, type, quality))

// Cek apakah URL gambar benar-benar bisa ditampilkan browser.
function canDisplay(url, timeout = 6000) {
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve(false), timeout)
    img.onload = () => {
      clearTimeout(timer)
      resolve(img.naturalWidth > 0)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(false)
    }
    img.src = url
  })
}

// Data URL kecil (< 60 KB) agar muat di batas body JSON server (~100 KB).
async function toCompactDataUrl(file) {
  const canvas = await renderSquare(file, 256)
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length < 60 * 1024) return url
  }
  return (await renderSquare(file, 128)).toDataURL('image/jpeg', 0.6)
}

/**
 * Mengunggah foto profil dan mengembalikan URL yang siap disimpan ke profilePictureUrl.
 * 1. Sesuai PRD: gambar dikirim ke POST /upload-image dan URL dari respons dipakai.
 * 2. Jika URL hasil unggah tidak bisa ditampilkan (saat ini host gambar server tidak dapat
 *    diakses), foto disimpan sebagai data URL berukuran kecil agar tetap tampil.
 * Butuh pengguna yang sudah login (endpoint upload memerlukan token).
 */
export async function uploadProfilePhoto(file) {
  const error = validateImageFile(file)
  if (error) throw new Error(error)

  const canvas = await renderSquare(file, 512)
  const blob = await toBlob(canvas, 'image/jpeg', 0.9)
  const name = file.name.replace(/\.[^.]+$/, '') || 'profile'
  try {
    const res = await api.uploadImage(new File([blob], `${name}.jpg`, { type: 'image/jpeg' }))
    if (res?.url && (await canDisplay(res.url))) return res.url
  } catch {
    /* lanjut ke cadangan */
  }
  return toCompactDataUrl(file)
}
