import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { formatDate, rupiah } from '../../lib/pricestrategy'
import { useToast } from '../../context/AppContext'
import { ErrorState, Spinner, StatusBadge, useAsync } from '../../components/UI'

export default function AdminDashboard() {
  const toast = useToast()
  const stats = useAsync(async () => {
    const [foods, users, trx, methods] = await Promise.all([
      api.foods(),
      api.allUsers(),
      api.allTransactions(),
      api.paymentMethods(),
    ])
    return {
      foods: foods.data || [],
      users: users.data || [],
      trx: trx.data || [],
      methods: methods.data || [],
    }
  }, [])
  const [seeding, setSeeding] = useState(false)

  const seed = async () => {
    setSeeding(true)
    try {
      await api.generatePaymentMethods()
      toast.success('Metode pembayaran default dibuat.')
      stats.reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSeeding(false)
    }
  }

  if (stats.loading && !stats.data) return <Spinner />
  if (stats.error) return <ErrorState message={stats.error} onRetry={stats.reload} />

  const { foods, users, trx, methods } = stats.data
  const pending = trx.filter((t) => t.status === 'pending')
  const waiting = pending.filter((t) => t.proofPaymentUrl)
  const revenue = trx.filter((t) => t.status === 'success').reduce((s, t) => s + (t.totalAmount || 0), 0)
  const recent = [...trx].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  const cards = [
    ['Total menu', foods.length, '/admin/foods'],
    ['Total pengguna', users.length, '/admin/users'],
    ['Total transaksi', trx.length, '/admin/transactions'],
    ['Menunggu verifikasi', waiting.length, '/admin/transactions'],
    ['Pendapatan (berhasil)', rupiah(revenue), '/admin/transactions'],
  ]

  return (
    <div className="page">
      <h1 className="page-title">Dashboard Admin</h1>

      <div className="stat-grid">
        {cards.map(([label, value, to]) => (
          <Link key={label} to={to} className="card stat-card">
            <span className="muted small">{label}</span>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>

      <section className="card">
        <div className="section-head">
          <h3>Transaksi terbaru</h3>
          <Link to="/admin/transactions" className="link small">Lihat semua</Link>
        </div>
        {recent.length === 0 ? (
          <p className="muted">Belum ada transaksi.</p>
        ) : (
          <ul className="plain-list">
            {recent.map((t) => (
              <li key={t.id} className="row-between">
                <div>
                  <strong>{t.invoiceId}</strong>
                  <div className="muted small">{formatDate(t.orderDate)}</div>
                </div>
                <div className="row-end">
                  <strong>{rupiah(t.totalAmount)}</strong>
                  <StatusBadge status={t.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Metode pembayaran</h3>
        {methods.length > 0 ? (
          <p className="muted" style={{ margin: 0 }}>{methods.length} metode tersedia: {methods.map((m) => m.name).join(', ')}.</p>
        ) : (
          <>
            <p className="muted">Belum ada metode pembayaran. Buat data default agar pelanggan bisa checkout.</p>
            <button className="btn btn-primary" onClick={seed} disabled={seeding}>
              {seeding ? 'Memproses...' : 'Generate metode pembayaran'}
            </button>
          </>
        )}
      </section>
    </div>
  )
}
