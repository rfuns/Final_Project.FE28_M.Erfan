import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { discountPercent, effectivePrice, hasDiscount, onImgError, rupiah } from '../lib/pricestrategy'
import { useAuth, useToast } from '../context/AppContext'
import { Empty, ErrorState, Icon, Spinner, useAsync } from '../components/UI'

export default function Cart() {
  const toast = useToast()
  const nav = useNavigate()
  const { refreshCart } = useAuth()
  const carts = useAsync(() => api.carts().then((r) => r.data || []), [])
  const methods = useAsync(() => api.paymentMethods().then((r) => r.data || []), [])
  const [selected, setSelected] = useState(null) // Set id item terpilih; null = belum diinisialisasi
  const [method, setMethod] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingId, setPendingId] = useState(null)

  useEffect(() => {
    if (carts.data && selected === null) setSelected(new Set(carts.data.map((c) => c.id)))
  }, [carts.data, selected])
  useEffect(() => {
    if (methods.data?.length && !method) setMethod(methods.data[0].id)
  }, [methods.data, method])

  const items = carts.data || []
  const chosen = items.filter((c) => selected?.has(c.id))
  // Rekap: total harga normal - total diskon = subtotal yang dibayar.
  const recap = useMemo(() => {
    const normal = chosen.reduce((s, c) => s + c.food.price * c.quantity, 0)
    const total = chosen.reduce((s, c) => s + effectivePrice(c.food) * c.quantity, 0)
    return { normal, total, discount: normal - total }
  }, [chosen])
  const total = recap.total
  const allChecked = items.length > 0 && chosen.length === items.length

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(items.map((c) => c.id)))

  const changeQty = async (c, qty) => {
    if (qty < 1) return
    setPendingId(c.id)
    try {
      await api.updateCart(c.id, qty)
      carts.setData((list) => list.map((x) => (x.id === c.id ? { ...x, quantity: qty } : x)))
      refreshCart()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setPendingId(null)
    }
  }

  const remove = async (c) => {
    setPendingId(c.id)
    try {
      await api.deleteCart(c.id)
      carts.setData((list) => list.filter((x) => x.id !== c.id))
      setSelected((s) => {
        const n = new Set(s)
        n.delete(c.id)
        return n
      })
      refreshCart()
      toast.info('Item dihapus dari keranjang')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setPendingId(null)
    }
  }

  const checkout = async () => {
    if (!chosen.length) return toast.error('Pilih minimal satu item.')
    if (!method) return toast.error('Pilih metode pembayaran.')
    setBusy(true)
    try {
      await api.createTransaction({ cartIds: chosen.map((c) => c.id), paymentMethodId: method })
      await refreshCart()
      toast.success('Pesanan berhasil dibuat. Silakan lakukan pembayaran.')
      // Respons checkout tidak memuat ID transaksi, jadi ambil transaksi terbaru.
      try {
        const res = await api.myTransactions()
        const latest = [...(res.data || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]
        nav(latest ? `/orders/${latest.id}` : '/orders')
      } catch {
        nav('/orders')
      }
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (carts.loading && !carts.data) return <Spinner />
  if (carts.error) return <ErrorState message={carts.error} onRetry={carts.reload} />

  return (
    <div className="page">
      <h1 className="page-title">Keranjang</h1>
      {items.length === 0 ? (
        <Empty icon="cart" title="Keranjang masih kosong" text="Tambahkan menu favoritmu untuk mulai memesan." action={<Link to="/" className="btn btn-primary">Lihat menu</Link>} />
      ) : (
        <div className="cart-layout">
          <div className="cart-list">
            <label className="check-all">
              <input type="checkbox" checked={allChecked} onChange={toggleAll} />
              <span>Pilih semua ({items.length})</span>
            </label>
            {items.map((c) => (
              <div key={c.id} className="card cart-item">
                <input type="checkbox" checked={!!selected?.has(c.id)} onChange={() => toggle(c.id)} aria-label={`Pilih ${c.food.name}`} />
                <Link to={`/foods/${c.food.id}`}>
                  <img src={c.food.imageUrl} alt={c.food.name} onError={onImgError} />
                </Link>
                <div className="cart-info">
                  <Link to={`/foods/${c.food.id}`} className="food-name">{c.food.name}</Link>
                  <div className="price">
                    <span className="price-now">{rupiah(effectivePrice(c.food))}</span>
                    {selected?.has(c.id) && hasDiscount(c.food) && (
                      <>
                        <span className="price-old">{rupiah(c.food.price)}</span>
                        <span className="cart-disc">Hemat {discountPercent(c.food)}%</span>
                      </>
                    )}
                  </div>
                  {selected?.has(c.id) && (
                    <div className="muted small">
                      {c.quantity} × {rupiah(effectivePrice(c.food))} = <b>{rupiah(effectivePrice(c.food) * c.quantity)}</b>
                    </div>
                  )}
                  <div className="cart-actions">
                    <div className="qty">
                      <button onClick={() => changeQty(c, c.quantity - 1)} disabled={pendingId === c.id || c.quantity <= 1} aria-label="Kurangi jumlah">
                        <Icon name="minus" size={16} />
                      </button>
                      <span aria-live="polite">{c.quantity}</span>
                      <button onClick={() => changeQty(c, c.quantity + 1)} disabled={pendingId === c.id} aria-label="Tambah jumlah">
                        <Icon name="plus" size={16} />
                      </button>
                    </div>
                    <button className="icon-btn danger" onClick={() => remove(c)} disabled={pendingId === c.id} aria-label={`Hapus ${c.food.name}`}>
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="card summary">
            <h3>Metode pembayaran</h3>
            {methods.loading ? (
              <Spinner />
            ) : methods.error ? (
              <ErrorState message={methods.error} onRetry={methods.reload} />
            ) : (
              <div className="methods">
                {methods.data.map((m) => (
                  <label key={m.id} className={`method ${method === m.id ? 'active' : ''}`}>
                    <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} />
                    <img src={m.imageUrl} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    <span>{m.name}</span>
                  </label>
                ))}
              </div>
            )}
            <h3>Item dipilih ({chosen.reduce((n, c) => n + c.quantity, 0)})</h3>
            {chosen.length === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>Belum ada item yang dipilih.</p>
            ) : (
              <ul className="recap">
                {chosen.map((c) => {
                  const f = c.food
                  const disc = (f.price - effectivePrice(f)) * c.quantity
                  return (
                    <li key={c.id} className="recap-item">
                      <div className="recap-name">{f.name}</div>
                      <div className="summary-row small">
                        <span>Harga normal ({c.quantity} × {rupiah(f.price)})</span>
                        <span>{rupiah(f.price * c.quantity)}</span>
                      </div>
                      {hasDiscount(f) && (
                        <div className="summary-row small recap-disc">
                          <span>Diskon {discountPercent(f)}% ({c.quantity} × {rupiah(f.price - effectivePrice(f))})</span>
                          <span>-{rupiah(disc)}</span>
                        </div>
                      )}
                      <div className="summary-row recap-line">
                        <span>Harga bayar</span>
                        <span>{rupiah(effectivePrice(f) * c.quantity)}</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="summary-row"><span>Total harga normal</span><span>{rupiah(recap.normal)}</span></div>
            <div className="summary-row recap-disc"><span>Total diskon</span><span>-{rupiah(recap.discount)}</span></div>
            <div className="summary-row total"><span>Subtotal</span><span>{rupiah(total)}</span></div>
            <p className="muted small" style={{ margin: 0 }}>Nominal akhir tercantum pada tagihan setelah checkout.</p>
            <button className="btn btn-primary btn-block" onClick={checkout} disabled={busy || !chosen.length}>
              {busy ? 'Memproses...' : 'Checkout'}
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
