import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, useToast } from '../context/AppContext'
import { ThemeToggle } from '../components/UI'

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-inner">
          <div className="brand-logo big">🍽️</div>   {/* 🍜  */}
          <h1>Food<b>App</b></h1>
          <p>Pesan makanan favoritmu dengan mudah, cepat, dan hemat.</p>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-theme">
          <ThemeToggle />
        </div>
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-foot">{footer}</p>
        </div>
      </div>
    </div>
  )
}

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const location = useLocation()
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
      nav(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Selamat Datang"
      subtitle="Masuk untuk mulai memesan makanan."
      footer={<>Belum punya akun? <Link to="/register">Daftar sekarang</Link></>}
    >
      <form onSubmit={submit} className="form">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>Kata sandi</span>
          <input type="password" required autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </AuthShell>
  )
}
