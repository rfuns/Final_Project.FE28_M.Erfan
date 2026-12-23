import { useState } from 'react'
import { api } from '../lib/api'
import { uploadProfilePhoto } from '../lib/image'
import { useAuth, useSignOut, useTheme, useToast } from '../context/AppContext'
import { Icon } from '../components/UI'
import PhotoPicker from '../components/PhotoPicker'

export default function Profile() {
  const { user, setUser } = useAuth()
  const logout = useSignOut()
  const { theme, toggle } = useTheme()
  const toast = useToast()
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phoneNumber: user.phoneNumber || '',
  })
  const [photo, setPhoto] = useState(null) // file foto baru yang belum disimpan
  const [status, setStatus] = useState('') // '', 'uploading', 'saving'
  const busy = status !== ''
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    try {
      let profilePictureUrl = user.profilePictureUrl || ''
      if (photo) {
        setStatus('uploading')
        profilePictureUrl = await uploadProfilePhoto(photo)
      }
      setStatus('saving')
      await api.updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        profilePictureUrl,
      })
      const res = await api.me()
      setUser(res.user)
      setPhoto(null)
      toast.success('Profil berhasil diperbarui')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setStatus('')
    }
  }

  return (
    <div className="page narrow">
      <h1 className="page-title">Profil</h1>
      <form className="card form" onSubmit={save}>
        <PhotoPicker currentUrl={user.profilePictureUrl} file={photo} onChange={setPhoto} onError={toast.error} disabled={busy} />
        {photo && <div className="alert alert-info">Foto baru akan disimpan saat Anda menekan "Simpan perubahan".</div>}
        <label className="field"><span>Nama</span><input required value={form.name} onChange={set('name')} /></label>
        <label className="field"><span>Email</span><input type="email" required value={form.email} onChange={set('email')} /></label>
        <label className="field"><span>Nomor telepon</span><input type="tel" required value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {status === 'uploading' ? 'Mengunggah foto... (mohon tunggu)' : status === 'saving' ? 'Menyimpan...' : 'Simpan perubahan'}
        </button>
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
