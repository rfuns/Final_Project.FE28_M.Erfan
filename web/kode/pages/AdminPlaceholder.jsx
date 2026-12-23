import { useAuth, useSignOut } from '../context/AppContext'
import { Brand } from '../components/Layout'
import { ThemeToggle } from '../components/UI'

export default function AdminPlaceholder() {
  const { user } = useAuth()
  const logout = useSignOut()
  return (
    <div className="auth-panel" style={{ minHeight: '100vh' }}>
      <div className="auth-theme"><ThemeToggle /></div>
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <Brand />
        <h2 style={{ marginTop: 24 }}>Dashboard Admin segera hadir</h2>
        <p className="muted">
          Halo {user?.name}. Akun Anda berperan sebagai admin. Halaman manajemen admin sedang dalam pengembangan.
        </p>
        <button className="btn btn-primary btn-block" onClick={logout}>Keluar</button>
      </div>
    </div>
  )
}
