import { useEffect, useRef, useState } from 'react'
import { IMAGE_ACCEPT, validateImageFile } from '../lib/image'
import { onImgError } from '../lib/utils'
import { Icon } from './UI'

export default function PhotoPicker({ currentUrl, file, onChange, onError, disabled = false }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const pick = (e) => {
    const f = e.target.files?.[0]
    e.target.value = '' // agar file yang sama bisa dipilih ulang
    if (!f) return
    const error = validateImageFile(f)
    if (error) return onError?.(error)
    onChange(f)
  }

  const src = preview || currentUrl

  return (
    <div className="photo-picker">
      <button
        type="button"
        className="photo-circle"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-label={src ? 'Ganti foto profil' : 'Pilih foto profil'}
      >
        {src ? <img src={src} alt="Foto profil" onError={onImgError} /> : <Icon name="user" size={44} />}
        <span className="photo-badge" aria-hidden="true"><Icon name="upload" size={14} /></span>
      </button>
      <input ref={inputRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={pick} />
      <div className="btn-row center">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
          <Icon name="upload" size={16} /> {src ? 'Ganti foto' : 'Pilih foto'}
        </button>
        {file && (
          <button type="button" className="btn btn-sm btn-danger" onClick={() => onChange(null)} disabled={disabled}>
            <Icon name="close" size={16} /> Batal
          </button>
        )}
      </div>
      <p className="muted small photo-hint">
        {file ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)` : 'JPG, JPEG, PNG, GIF, WebP, atau format gambar lain. Maks 10 MB.'}
      </p>
    </div>
  )
}
