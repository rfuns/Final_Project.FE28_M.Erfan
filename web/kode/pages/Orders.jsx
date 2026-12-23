import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatDate, rupiah } from '../lib/pricestrategy'
import { Empty, ErrorState, Spinner, StatusBadge, useAsync } from '../components/UI'

const TABS = [
  ['all', 'Semua'],
  ['pending', 'Menunggu'],
  ['success', 'Berhasil'],
  ['failed', 'Gagal'],
  ['cancelled', 'Dibatalkan'],
]

export default function Orders() {
  const { data, loading, error, reload } = useAsync(() => api.myTransactions().then((r) => r.data || []), [])
  const [tab, setTab] = useState('success')

  const list = useMemo(
    () =>
      [...(data || [])]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .filter((t) => tab === 'all' || t.status === tab),
    [data, tab],
  )

  return (
    <div className="page">
      <h1 className="page-title">Pesanan Saya</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Empty icon="receipt" title="Belum ada pesanan" text="Pesanan Anda akan muncul di sini." action={<Link to="/" className="btn btn-primary">Mulai memesan</Link>} />
      ) : (
        <ul className="order-list">
          {list.map((t) => (
            <li key={t.id}>
              <Link to={`/orders/${t.id}`} className="card order-card">
                <div className="order-top">
                  <strong>{t.invoiceId}</strong>
                  <StatusBadge status={t.status} />
                </div>
                <div className="muted small">{formatDate(t.orderDate)} • {t.payment_method?.name}</div>
                <div className="order-items">
                  {t.transaction_items?.slice(0, 2).map((i) => (
                    <span key={i.id}>{i.quantity}× {i.name}</span>
                  ))}
                  {t.transaction_items?.length > 2 && <span>+{t.transaction_items.length - 2} lainnya</span>}
                </div>
                <div className="order-total"><span>Total</span><strong>{rupiah(t.totalAmount)}</strong></div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
