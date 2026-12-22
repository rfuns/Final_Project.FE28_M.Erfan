import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth, useToast } from '../context/AppContext'
import { AuthShell } from './Login'

export default function Register() {
  const { login } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phoneNumber: '', password: '', passwordRepeat: '', profilePictureUrl: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Kata sandi minimal 6 karakter.')
    if (form.password !== form.passwordRepeat) return setError('Konfirmasi kata sandi tidak sama.')
    setBusy(true)
    try {
      const name = form.name.trim()
      await api.register({
        name,
        email: form.email.trim(),
        password: form.password,
        passwordRepeat: form.passwordRepeat,
        role: 'general',
        profilePictureUrl:
          form.profilePictureUrl.trim() || `https://ui-avatars.com/api/?background=f97316&color=fff&size=200&name=${encodeURIComponent(name)}`,
        phoneNumber: form.phoneNumber.trim(),
      })
      await login(form.email.trim(), form.password)
      toast.success('Akun berhasil dibuat!')
      nav('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Buat akun"
      subtitle="Daftar gratis dan nikmati berbagai menu pilihan."
      footer={<>Sudah punya akun? <Link to="/login">Masuk</Link></>}
    >
      <form onSubmit={submit} className="form">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label className="field">
          <span>Nama lengkap</span>
          <input required autoComplete="name" value={form.name} onChange={set('name')} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </label>
        <label className="field">
          <span>Nomor telepon</span>
          <input type="tel" required autoComplete="tel" inputMode="tel" pattern="[0-9+]{8,16}" title="8-16 digit angka" value={form.phoneNumber} onChange={set('phoneNumber')} />
        </label>
        <label className="field">
          <span>URL foto profil <small>(opsional)</small></span>
          <input type="url" placeholder="https://..." value={form.profilePictureUrl} onChange={set('profilePictureUrl')} />
        </label>
        <div className="row-2">
          <label className="field">
            <span>Kata sandi</span>
            <input type="password" required autoComplete="new-password" value={form.password} onChange={set('password')} />
          </label>
          <label className="field">
            <span>Ulangi kata sandi</span>
            <input type="password" required autoComplete="new-password" value={form.passwordRepeat} onChange={set('passwordRepeat')} />
          </label>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Memproses...' : 'Daftar'}
        </button>
      </form>
    </AuthShell>
  )
}
