import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { STATUS_LABEL, discountPercent, effectivePrice, hasDiscount, onImgError, rupiah } from '../lib/pricestrategy'
import { useTheme } from '../context/AppContext'

const PATHS = {
  home: 'M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z',
  heart: 'M19 14c1.490-1.460 3-3.210 3-5.500A5.500 5.500 0 0 0 16.500 3c-1.760 0-3 .5-4.500 2-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4.050 3 5.500l7 7z',
  cart: 'M3 4h2l2.4 11.200a2 2 0 0 0 2 1.600h7.600a2 2 0 0 0 2-1.500L20.500 8H6M9 21a1 1 0 1 0 0-.01M17 21a1 1 0 1 0 0-.01',
  receipt: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.300-4.300',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M1 12h2M21 12h2M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400',
  moon: 'M21 12.800A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800z',
  back: 'M15 18l-6-6 6-6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  check: 'M5 13l4 4L19 7',
  close: 'M6 6l12 12M18 6L6 18',
  copy: 'M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h10',
  edit: 'M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z',
}

export function Icon({ name, size = 20, fill = false, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Spinner({ full = false }) {
  return (
    <div className={full ? 'spinner-full' : 'spinner-wrap'}>
      <div className="spinner" role="progressbar" aria-label="Memuat" />
    </div>
  )
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <button
      className="icon-btn"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

export function Stars({ value = 0, size = 16 }) {
  return (
    <span className="stars" aria-label={`Rating ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" className={n <= Math.round(value) ? 'star on' : 'star'}>
          <path d="M12 2l3.100 6.300 6.900 1-5 4.900 1.200 6.800L12 17.700 5.800 21l1.200-6.800-5-4.900 6.900-1z" fill="currentColor" />
        </svg>
      ))}
    </span>
  )
}

export function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Beri rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} bintang`}
          className={n <= value ? 'on' : ''}
          onClick={() => onChange(n)}
        >
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M12 2l3.100 6.300 6.900 1-5 4.900 1.200 6.800L12 17.700 5.800 21l1.200-6.800-5-4.900 6.900-1z" fill="currentColor" />
          </svg>
        </button>
      ))}
    </div>
  )
}

// Tautan bukti pembayaran. Browser memblokir navigasi ke data URL, jadi gambar dibuka di dialog.
export function ProofLink({ url, label = 'Lihat bukti pembayaran' }) {
  const [open, setOpen] = useState(false)
  if (!url) return null
  if (!url.startsWith('data:')) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="link small proof-link">
        {label} ↗
      </a>
    )
  }
  return (
    <>
      <button type="button" className="link small proof-link link-btn" onClick={() => setOpen(true)}>
        {label} ↗
      </button>
      {open && (
        <Modal title="Bukti pembayaran" onClose={() => setOpen(false)}>
          <div className="proof"><img src={url} alt="Bukti pembayaran" /></div>
        </Modal>
      )}
    </>
  )
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status] || status}</span>
}

export function Empty({ icon = 'receipt', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={36} />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty">
      <h3>Gagal memuat data</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-primary" onClick={onRetry}>
          Coba lagi
        </button>
      )}
    </div>
  )
}

export function Price({ food, large = false }) {
  return (
    <div className={`price ${large ? 'price-lg' : ''}`}>
      <span className="price-now">{rupiah(effectivePrice(food))}</span>
      {hasDiscount(food) && <span className="price-old">{rupiah(food.price)}</span>}
    </div>
  )
}

export function FoodCard({ food, onToggleLike, onAdd, busy }) {
  return (
    <article className="card food-card">
      <Link to={`/foods/${food.id}`} className="food-img-wrap">
        <img src={food.imageUrl} alt={food.name} loading="lazy" onError={onImgError} />
        {hasDiscount(food) && <span className="discount-tag">-{discountPercent(food)}%</span>}
      </Link>
      <button
        className={`like-btn ${food.isLike ? 'on' : ''}`}
        onClick={() => onToggleLike(food)}
        aria-label={food.isLike ? 'Hapus dari favorit' : 'Tambah ke favorit'}
        aria-pressed={!!food.isLike}
      >
        <Icon name="heart" size={18} fill={!!food.isLike} />
      </button>
      <div className="food-body">
        <Link to={`/foods/${food.id}`} className="food-name">
          {food.name}
        </Link>
        <div className="food-meta">
          <Stars value={food.rating} size={14} />
          <span>{food.rating ? Number(food.rating).toFixed(1) : 'Baru'}</span>
          <span className="dot">•</span>
          <span>{food.totalLikes ?? 0} suka</span>
        </div>
        <div className="food-foot">
          <Price food={food} />
          <button className="btn btn-primary btn-sm" onClick={() => onAdd(food)} disabled={busy} aria-label={`Tambah ${food.name} ke keranjang`}>
            <Icon name="plus" size={16} />
            <span className="hide-xs">Keranjang</span>
          </button>
        </div>
      </div>
    </article>
  )
}

export function FoodGridSkeleton({ count = 8 }) {
  return (
    <div className="grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card food-card skeleton-card">
          <div className="skeleton sk-img" />
          <div className="food-body">
            <div className="skeleton sk-line" />
            <div className="skeleton sk-line short" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Hook sederhana untuk memuat data async.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    return fn()
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    run()
  }, [run])
  return { ...state, reload: run, setData: (updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })) }
}

export function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
