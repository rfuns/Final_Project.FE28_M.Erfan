import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth, useSignOut } from '../context/AppContext'
import { Brand } from './Layout'
import { Icon, Spinner, ThemeToggle } from './UI'

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: 'home', end: true },
  { to: '/admin/foods', label: 'Menu', icon: 'cart' },
  { to: '/admin/users', label: 'Pengguna', icon: 'user' },
  { to: '/admin/transactions', label: 'Transaksi', icon: 'receipt' },
]

// Pembatas rute: hanya role `admin` yang boleh masuk (RBAC sisi tampilan).
export default function AdminLayout() {
  const { user, loading } = useAuth()
  const signOut = useSignOut()
  if (loading) return <Spinner full />
  if (!user) return <Navigate to="/?login=1" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  return (
    <div className="app-shell admin-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="admin-brand">
            <Brand />
            <span className="badge badge-pending">Admin</span>
          </div>
          <nav className="desktop-nav" aria-label="Navigasi admin">
            {ADMIN_NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Icon name={n.icon} size={18} />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <ThemeToggle />
            <span className="avatar-link desktop-only">
              <img src={user.profilePictureUrl} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
              <span>Hi, {user.name?.split(' ')[0]}</span>
            </span>
            <button type="button" className="logout-btn" onClick={signOut} aria-label="Keluar" title="Keluar">
              <Icon name="logout" size={18} />
              <span className="logout-label">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <nav className="bottom-nav admin-bottom" aria-label="Navigasi admin bawah">
        {ADMIN_NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
            <span className="tab-icon"><Icon name={n.icon} size={22} /></span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
