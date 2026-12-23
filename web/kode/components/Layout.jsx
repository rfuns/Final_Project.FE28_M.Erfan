import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth, useSignOut } from '../context/AppContext'
import { Icon, Spinner, ThemeToggle } from './UI'
import LoginModal from './LoginModal'
import AdminPlaceholder from '../pages/AdminPlaceholder'

const NAV = [
  { to: '/', label: 'Beranda', icon: 'home', end: true },
  { to: '/favorites', label: 'Favorit', icon: 'heart' },
  { to: '/cart', label: 'Keranjang', icon: 'cart', badge: true },
  { to: '/orders', label: 'Pesanan', icon: 'receipt' },
  { to: '/profile', label: 'Profil', icon: 'user' },
]

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Food App">
      <span className="brand-logo">🍜</span>
      <span className="brand-name">Food<b>App</b></span>
    </Link>
  )
}

export default function Layout() {
  const { user, loading, cartCount, loginOpen, openLogin } = useAuth()
  const signOut = useSignOut()
  const { pathname, search } = useLocation()
  const nav = useNavigate()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // ?login=1 (dari halaman terproteksi / tautan lama) membuka dialog login.
  useEffect(() => {
    const params = new URLSearchParams(search)
    if (!params.has('login') || loading) return
    if (!user) openLogin(params.get('from') || undefined)
    nav(pathname, { replace: true })
  }, [search, loading, user, pathname, openLogin, nav])

  if (loading) return <Spinner full />
  if (user?.role === 'admin') return <AdminPlaceholder />

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Navigasi utama">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Icon name={n.icon} size={18} />
                <span>{n.label}</span>
                {n.badge && cartCount > 0 && <span className="badge-count">{cartCount}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <ThemeToggle />
            <Link to="/cart" className="icon-btn mobile-only" aria-label="Keranjang">
              <Icon name="cart" />
              {cartCount > 0 && <span className="badge-count floating">{cartCount}</span>}
            </Link>
            {user ? (
              <>
                <Link to="/profile" className="avatar-link desktop-only" aria-label="Profil">
                  <img src={user.profilePictureUrl} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                  <span>Hi, {user.name?.split(' ')[0]}</span>
                </Link>
                <button type="button" className="logout-btn" onClick={signOut} aria-label="Keluar" title="Keluar">
                  <Icon name="logout" size={18} />
                  <span className="logout-label">Keluar</span>
                </button>
              </>
            ) : (
              <div className="auth-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => openLogin()}>Login</button>
                <Link to="/register" className="btn btn-primary btn-sm">Daftar</Link>
              </div>
            )}
          </div>
         </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Navigasi bawah">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
            <span className="tab-icon">
              <Icon name={n.icon} size={22} />
              {n.badge && cartCount > 0 && <span className="badge-count floating">{cartCount}</span>}
            </span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      {loginOpen && !user && <LoginModal />}
    </div>
  )
}
