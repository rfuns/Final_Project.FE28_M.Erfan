import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth, useToast } from '../context/AppContext'
import { Modal } from './UI'

// Form login (aturan sama seperti halaman Login sebelumnya), tampil sebagai dialog.
export default function LoginModal() {
  const { login, closeLogin, loginFrom } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const u = await login(form.email.trim(), form.password)
      toast.success(`Selamat datang, ${u.name}!`)
      closeLogin()
      if (loginFrom) nav(loginFrom, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Selamat Datang" onClose={closeLogin}>
      <p className="muted">Masuk untuk mulai memesan makanan.</p>
      <form onSubmit={submit} className="form">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label className="field">
          <span>Email</span>
          <input type="email" required autoFocus autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>Kata sandi</span>
          <input type="password" required autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
      <p className="auth-foot">Belum punya akun? <Link to="/register" onClick={closeLogin}>Daftar sekarang</Link></p>
    </Modal>
  )
}
