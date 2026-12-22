import { useRef, useState } from 'react'
import { api } from '../lib/api'
import { onImgError } from '../lib/utils'
import { useAuth, useTheme, useToast } from '../context/AppContext'
import { Icon } from '../components/UI'

export default function Profile() {
  const { user, setUser, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const toast = useToast()
  const fileRef = useRef(null)
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phoneNumber: user.phoneNumber || '',
    profilePictureUrl: user.profilePictureUrl || '',
  })
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const upload = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('File harus berupa gambar.')
    if (f.size > 2 * 1024 * 1024) return toast.error('Ukuran gambar maksimal 2 MB.')
    setUploading(true)
    try {
      const res = await api.uploadImage(f)
      setForm((s) => ({ ...s, profilePictureUrl: res.url }))
      toast.info('Foto diunggah. Simpan perubahan untuk menerapkan.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
    }
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        profilePictureUrl: form.profilePictureUrl,
      })
      const res = await api.me()
      setUser(res.user)
      toast.success('Profil berhasil diperbarui')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <h1 className="page-title">Profil</h1>
      <form className="card form" onSubmit={save}>
        <div className="profile-pic">
          <img src={form.profilePictureUrl} alt="Foto profil" onError={onImgError} />
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Icon name="upload" size={16} /> {uploading ? 'Mengunggah...' : 'Ganti foto'}
          </button>
        </div>
        <label className="field"><span>Nama</span><input required value={form.name} onChange={set('name')} /></label>
        <label className="field"><span>Email</span><input type="email" required value={form.email} onChange={set('email')} /></label>
        <label className="field"><span>Nomor telepon</span><input type="tel" required value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan perubahan'}</button>
      </form>

      <div className="card settings">
        <div className="setting-row">
          <div>
            <strong>Tampilan</strong>
            <div className="muted small">Saat ini: {theme === 'dark' ? 'Mode gelap' : 'Mode terang'}</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={toggle}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} /> {theme === 'dark' ? 'Terang' : 'Gelap'}
          </button>
        </div>
        <button className="btn btn-danger btn-block" onClick={logout}>
          <Icon name="logout" size={18} /> Keluar
        </button>
      </div>
    </div>
  )
}
