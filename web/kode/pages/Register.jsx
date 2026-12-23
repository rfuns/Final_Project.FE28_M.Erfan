import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, setToken } from '../lib/api'
import { uploadProfilePhoto } from '../lib/image'
import { useAuth, useToast } from '../context/AppContext'
import PhotoPicker from '../components/PhotoPicker'
import { AuthShell } from '../components/AuthShell'

const defaultAvatar = (name) =>
  `https://ui-avatars.com/api/?background=f97316&color=fff&size=200&name=${encodeURIComponent(name)}`

export default function Register() {
  const { login, setUser } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phoneNumber: '', password: '', passwordRepeat: '' })
  const [photo, setPhoto] = useState(null)
  const [status, setStatus] = useState('') // '', 'register', 'uploading'
  const busy = status !== ''
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Kata sandi minimal 6 karakter.')
    if (form.password !== form.passwordRepeat) return setError('Konfirmasi kata sandi tidak sama.')
    const name = form.name.trim()
    const email = form.email.trim()
    const phoneNumber = form.phoneNumber.trim()
    setStatus('register')
    try {
     
      await api.register({                   // Akun dibuat utk Photo Profile sementara, karena unggah foto memerlukan login terlebih dahulu.
        name,                           
        email,
        password: form.password,
        passwordRepeat: form.passwordRepeat,
        role: 'general',
        profilePictureUrl: defaultAvatar(name),
        phoneNumber,
      })
      if (!photo) {
        await login(email, form.password)
        toast.success('Akun berhasil dibuat!')
        nav('/', { replace: true })
        return
      }
      
      
      const res = await api.login({ email, password: form.password })  // Simpan token tanpa mengisi data user dulu, agar halaman ini tetap tampil
      setToken(res.token)
    } catch (err) {
      setError(err.message)
      setStatus('')
      return
    }

    setStatus('uploading')
    try {
      const profilePictureUrl = await uploadProfilePhoto(photo)
      await api.updateProfile({ name, email, phoneNumber, profilePictureUrl })
      toast.success('Akun berhasil dibuat!')
    } catch (err) {
      toast.error(`Akun dibuat, tetapi foto gagal disimpan: ${err.message} Anda bisa mengunggahnya lagi di halaman Profil.`)
    }
    try {
      const me = await api.me()
      setUser(me.user) 
    } catch {
      await login(email, form.password)
    }
    nav('/', { replace: true })
  }

  return (
    <AuthShell
      title="Buat akun"
      subtitle="Daftar gratis dan nikmati berbagai menu pilihan."
      footer={<>Sudah punya akun? <Link to="/?login=1">Masuk</Link></>}
    >
      <form onSubmit={submit} className="form">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="field">
          <span>Foto profil <small>(opsional)</small></span>
          <PhotoPicker
            file={photo}
            onChange={(f) => {
              setPhoto(f)
              setError('')
            }}
            onError={setError}
            disabled={busy}
          />
        </div>
        <label className="field">
          <span>Nama lengkap</span>
          <input required autoComplete="name" value={form.name} placeholder="nama lengkap" onChange={set('name')} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={set('email')} />
        </label>
        <label className="field">
          <span>Nomor telepon</span>
          <input type="tel" required autoComplete="tel" inputMode="tel" pattern="[0-9+]{8,16}" title="8-16 digit angka" placeholder="08xxxxxxxxxxx" value={form.phoneNumber} onChange={set('phoneNumber')} />
        </label>
        <div className="row-2">
          <label className="field">
            <span>Kata sandi</span>
            <input type="password" required autoComplete="new-password" value={form.password} placeholder="password" onChange={set('password')} />
          </label>
          <label className="field">
            <span>Ulangi kata sandi</span>
            <input type="password" required autoComplete="new-password" value={form.passwordRepeat} placeholder="ulangi password" onChange={set('passwordRepeat')} />
          </label>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {status === 'uploading' ? 'Mengunggah foto... (mohon tunggu)' : busy ? 'Memproses...' : 'Daftar'}
        </button>
      </form>
    </AuthShell>
  )
}
