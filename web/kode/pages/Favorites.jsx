import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useFoodActions } from '../lib/useFoodActions'
import { Empty, ErrorState, FoodCard, FoodGridSkeleton, useAsync } from '../components/UI'

export default function Favorites() {
  const { data, loading, error, reload, setData } = useAsync(() => api.likedFoods().then((r) => r.data || []), [])
  const patch = (id, changes) => setData((list) => list.map((f) => (f.id === id ? { ...f, ...changes } : f)))
  const { toggleLike, addToCart, busyId } = useFoodActions(patch)

  // Item yang di-unlike tetap tampil sampai halaman dimuat ulang, agar bisa di-like kembali.
  return (
    <div className="page">
      <h1 className="page-title">Menu Favorit</h1>
      {loading ? (
        <FoodGridSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty
          icon="heart"
          title="Belum ada favorit"
          text="Tekan ikon hati pada menu untuk menyimpannya di sini."
          action={<Link to="/" className="btn btn-primary">Jelajahi menu</Link>}
        />
      ) : (
        <div className="grid">
          {data.map((f) => (
            <FoodCard key={f.id} food={f} onToggleLike={toggleLike} onAdd={addToCart} busy={busyId === f.id} />
          ))}
        </div>
      )}
    </div>
  )
}
