import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { discountPercent, hasDiscount, onImgError, parseIngredients } from '../lib/pricestrategy'
import { useFoodActions } from '../lib/useFoodActions'
import { useAuth, useToast } from '../context/AppContext'
import { Empty, ErrorState, Icon, Price, Spinner, StarInput, Stars, useAsync } from '../components/UI'

export default function FoodDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { user, openLogin } = useAuth()
  const food = useAsync(() => api.food(id).then((r) => r.data), [id])
  const reviews = useAsync(() => api.ratings(id).then((r) => r.data || []), [id])
  const patch = (_id, changes) => food.setData((f) => ({ ...f, ...changes }))
  const { toggleLike, addToCart, busyId } = useFoodActions(patch)

  const [rating, setRating] = useState(0)
  const [review, setReview] = useState('')
  const [sending, setSending] = useState(false)

  const submitReview = async (e) => {
    e.preventDefault()
    if (!user) return openLogin()
    if (!rating) return toast.error('Pilih jumlah bintang terlebih dahulu.')
    setSending(true)
    try {
      await api.rate(id, { rating, review: review.trim() })
      toast.success('Terima kasih atas ulasan Anda!')
      setRating(0)
      setReview('')
      reviews.reload()
      food.reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  if (food.loading && !food.data) return <Spinner />
  if (food.error) return <ErrorState message={food.error} onRetry={food.reload} />
  const f = food.data
  const ingredients = parseIngredients(f.ingredients)

  return (
    <div className="page">
      <button className="back-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}>
        <Icon name="back" /> Kembali
      </button>

      <div className="detail">
        <div className="detail-img">
          <img src={f.imageUrl} alt={f.name} onError={onImgError} />
          {hasDiscount(f) && <span className="discount-tag">-{discountPercent(f)}%</span>}
        </div>

        <div className="detail-info">
          <h1>{f.name}</h1>
          <div className="food-meta lg">
            <Stars value={f.rating} />
            <span>{f.rating ? Number(f.rating).toFixed(1) : 'Belum ada rating'}</span>
            <span className="dot">•</span>
            <span>{f.totalLikes ?? 0} suka</span>
          </div>
          <Price food={f} large />
          <p className="desc">{f.description}</p>

          <h3>Bahan-bahan</h3>
          <ul className="chips">
            {ingredients.map((i) => (
              <li key={i} className="chip static">{i}</li>
            ))}
          </ul>

          <div className="detail-actions">
            <button className={`btn btn-outline ${f.isLike ? 'liked' : ''}`} onClick={() => toggleLike(f)} aria-pressed={!!f.isLike}>
              <Icon name="heart" fill={!!f.isLike} /> {f.isLike ? 'Difavoritkan' : 'Favoritkan'}
            </button>
            <button className="btn btn-primary" onClick={() => addToCart(f)} disabled={busyId === f.id}>
              <Icon name="cart" /> Tambah ke keranjang
            </button>
          </div>
        </div>
      </div>

      <section className="reviews">
        <h2>Ulasan Pelanggan</h2>
        <form className="card review-form" onSubmit={submitReview}>
          <h3>Tulis ulasan</h3>
          <StarInput value={rating} onChange={setRating} />
          <textarea rows="3" placeholder="Ceritakan pengalaman Anda (opsional)" value={review} onChange={(e) => setReview(e.target.value)} />
          <button className="btn btn-primary" disabled={sending}>{sending ? 'Mengirim...' : 'Kirim ulasan'}</button>
        </form>

        {reviews.loading ? (
          <Spinner />
        ) : reviews.error ? (
          <ErrorState message={reviews.error} onRetry={reviews.reload} />
        ) : reviews.data.length === 0 ? (
          <Empty icon="heart" title="Belum ada ulasan" text="Jadilah yang pertama memberi ulasan." />
        ) : (
          <ul className="review-list">
            {reviews.data.map((r) => (
              <li key={r.id} className="card review">
                <img src={r.user?.profilePictureUrl} alt="" className="avatar" onError={onImgError} />
                <div>
                  <div className="review-head">
                    <strong>{r.user?.name || 'Pengguna'}</strong>
                    <Stars value={r.rating} size={14} />
                  </div>
                  {r.review && <p>{r.review}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
