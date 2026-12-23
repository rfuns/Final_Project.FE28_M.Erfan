import { useMemo, useState } from 'react'
import { api } from '../lib/api'
import { effectivePrice, hasDiscount } from '../lib/pricestrategy'
import { useAuth } from '../context/AppContext'
import { useFoodActions } from '../lib/useFoodActions'
import { Empty, ErrorState, FoodCard, FoodGridSkeleton, Icon, useAsync } from '../components/UI'

const SORTS = {
  default: 'Rekomendasi',
  popular: 'Terpopuler',
  rating: 'Rating tertinggi',
  cheap: 'Harga terendah',
  expensive: 'Harga tertinggi',
}

export default function Home() {
  const { user, openLogin } = useAuth()
  const { data, loading, error, reload, setData } = useAsync(() => api.foods().then((r) => r.data || []), [])
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('default')
  const [onlyDiscount, setOnlyDiscount] = useState(false)
  const [onlyFavorite, setOnlyFavorite] = useState(false)

  const patch = (id, changes) => setData((list) => list.map((f) => (f.id === id ? { ...f, ...changes } : f)))
  const { toggleLike, addToCart, busyId } = useFoodActions(patch)

  const list = useMemo(() => {
    let r = (data || []).filter((f) => {
      const text = `${f.name} ${f.description}`.toLowerCase()
      return text.includes(q.trim().toLowerCase()) && (!onlyDiscount || hasDiscount(f)) && (!onlyFavorite || f.isLike)
    })
    const by = {
      popular: (a, b) => (b.totalLikes || 0) - (a.totalLikes || 0),
      rating: (a, b) => (b.rating || 0) - (a.rating || 0),
      cheap: (a, b) => effectivePrice(a) - effectivePrice(b),
      expensive: (a, b) => effectivePrice(b) - effectivePrice(a),
    }[sort]
    if (by) r = [...r].sort(by)
    return r
  }, [data, q, sort, onlyDiscount, onlyFavorite])

  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="hero-hi">Halo{user ? `, ${user.name?.split(' ')[0]}` : ''} 👋</p>
          <h1>Mau makan apa hari ini?</h1>
        </div>
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Cari menu favoritmu..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari menu" />
        </label>
      </section>

      <div className="toolbar">
        <div className="toolbar-chips">
          <button className={`chip ${onlyDiscount ? 'active' : ''}`} onClick={() => setOnlyDiscount((v) => !v)} aria-pressed={onlyDiscount}>
            🏷️ Sedang diskon
          </button>
          <button
            className={`chip ${onlyFavorite ? 'active' : ''}`}
            onClick={() => (user ? setOnlyFavorite((v) => !v) : openLogin())}
            aria-pressed={onlyFavorite}
          >
            ❤️ Product Favorit
          </button>
        </div>
        <label className="select-wrap">
          <span className="sr-only">Urutkan</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <FoodGridSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Empty icon="search" title="Menu tidak ditemukan" text="Coba kata kunci atau filter yang berbeda." />
      ) : (
        <div className="grid">
          {list.map((f) => (
            <FoodCard key={f.id} food={f} onToggleLike={toggleLike} onAdd={addToCart} busy={busyId === f.id} />
          ))}
        </div>
      )}
    </div>
  )
}
