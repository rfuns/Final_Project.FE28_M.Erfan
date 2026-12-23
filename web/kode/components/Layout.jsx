import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth, useSignOut } from '../context/AppContext'
import { Icon, ThemeToggle } from './UI'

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
  const { user, cartCount } = useAuth()
  const signOut = useSignOut()
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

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
            <Link to="/profile" className="avatar-link desktop-only" aria-label="Profil">
              <img src={user?.profilePictureUrl} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
              <span>Hi, {user?.name?.split(' ')[0]}</span>
            </Link>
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
    </div>
  )
}
