import { api } from './api'

export const IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.png,.gif,.webp,.bmp,.svg,.avif'
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|avif|ico|tiff?)$/i
export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, gambar diperkecil sebelum dikirim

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
    ctx.fillStyle = '#ffffff' 
    ctx.fillRect(0, 0, target, target)
    ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target)
    return canvas
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const toBlob = (canvas, type, quality) => new Promise((r) => canvas.toBlob(r, type, quality))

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

async function toCompactDataUrl(file) {
  const canvas = await renderSquare(file, 256)
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length < 60 * 1024) return url
  }
  return (await renderSquare(file, 128)).toDataURL('image/jpeg', 0.6)
}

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

  }
  return toCompactDataUrl(file)
}

// ---- Bukti pembayaran ----
// Gambar dipertahankan proporsinya (tidak dipotong persegi) agar teks struk tetap terbaca.
async function renderFit(file, maxSide) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const w = img.naturalWidth || maxSide
    const h = img.naturalHeight || maxSide
    const scale = Math.min(1, maxSide / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

// Batas body JSON server ±100 KB, jadi data URL dijaga di bawah ±80 KB.
const PROOF_MAX_CHARS = 80 * 1024

async function toProofDataUrl(file) {
  for (const side of [900, 720, 560, 420]) {
    const canvas = await renderFit(file, side)
    for (const q of [0.8, 0.65, 0.5, 0.4]) {
      const url = canvas.toDataURL('image/jpeg', q)
      if (url.length <= PROOF_MAX_CHARS) return url
    }
  }
  throw new Error('Gambar terlalu rumit untuk dikompres. Coba gambar lain atau tangkapan layar yang lebih sederhana.')
}

// Host gambar server (api-bootcamp.do.dibimbing.id) sedang tidak aktif, jadi URL hasil unggah dicek dulu.
// Jika tidak bisa dimuat, bukti disimpan sebagai data URL JPEG hasil kompresi.
export async function uploadProofImage(file) {
  const error = validateImageFile(file)
  if (error) throw new Error(error)
  try {
    const canvas = await renderFit(file, 1600)
    const blob = await toBlob(canvas, 'image/jpeg', 0.85)
    const name = file.name.replace(/\.[^.]+$/, '') || 'bukti'
    const res = await api.uploadImage(new File([blob], `${name}.jpg`, { type: 'image/jpeg' }))
    if (res?.url && (await canDisplay(res.url))) return res.url
  } catch {
    // lanjut ke data URL
  }
  return toProofDataUrl(file)
}
