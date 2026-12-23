import { ThemeToggle } from './UI'

// Kerangka halaman autentikasi (dipakai halaman Daftar).
export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-inner">
          <div className="brand-logo big">🍽️</div>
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
