import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getToken, setToken, setUnauthorizedHandler } from '../lib/api'

const ThemeCtx = createContext(null)                /* ---------- Theme ---------- */
export const useTheme = () => useContext(ThemeCtx)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f172a' : '#f97316')
  }, [theme])
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>
}

const ToastCtx = createContext(null)            /* ---------- Toast ---------- */
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setItems((s) => [...s, { id, message, type }])
    setTimeout(() => setItems((s) => s.filter((i) => i.id !== id)), 3500)
  }, [])
  const value = useMemo(
    () => ({
      success: (m) => push(m, 'success'),
      error: (m) => push(m, 'error'),
      info: (m) => push(m, 'info'),
    }),
    [push],
  )
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`toast toast-${i.type}`}>
            {i.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

const AuthCtx = createContext(null)               /* ---------- Auth + Keranjang ---------- */
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())
  const [cartCount, setCartCount] = useState(0)
  const [loginOpen, setLoginOpen] = useState(false)
  const [loginFrom, setLoginFrom] = useState(null)
  const openLogin = useCallback((from) => {
    setLoginFrom(typeof from === 'string' ? from : null)
    setLoginOpen(true)
  }, [])
  const closeLogin = useCallback(() => setLoginOpen(false), [])

  const refreshCart = useCallback(async () => {
    if (!getToken()) return setCartCount(0)
    try {
      const res = await api.carts()
      setCartCount((res.data || []).reduce((n, c) => n + (c.quantity || 0), 0))
    } catch {
     
    }
  }, [])

  const clear = useCallback(() => {
    setToken(null)
    setUser(null)
    setCartCount(0)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clear)
  }, [clear])

  useEffect(() => {
    if (!getToken()) return
    api
      .me()
      .then((res) => {
        setUser(res.user)
        refreshCart()
      })
      .catch(clear)
      .finally(() => setLoading(false))
  }, [clear, refreshCart])

  const login = useCallback(
    async (email, password) => {
      const res = await api.login({ email, password })
      setToken(res.token)
      setUser(res.user)
      refreshCart()
      return res.user
    },
    [refreshCart],
  )

  const logout = useCallback(() => {

    api.logout().catch(() => {})
    clear()
  }, [clear])

  const value = { user, setUser, loading, login, logout, cartCount, refreshCart, loginOpen, loginFrom, openLogin, closeLogin }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useSignOut() {
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  return useCallback(() => {
    logout()
    navigate('/', { replace: true })
    toast.info('Anda telah keluar.')
  }, [logout, navigate, toast])
}
