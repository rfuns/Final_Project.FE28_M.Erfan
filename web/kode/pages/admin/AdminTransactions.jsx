import { useMemo, useState } from 'react'
import { api } from '../../lib/api'
import { effectivePrice, formatDate, onImgError, rupiah } from '../../lib/pricestrategy'
import { useToast } from '../../context/AppContext'
import { Empty, ErrorState, Modal, ProofLink, Spinner, StatusBadge, useAsync } from '../../components/UI'

const TABS = [
  ['all', 'Semua'],
  ['pending', 'Menunggu'],
  ['success', 'Berhasil'],
  ['failed', 'Gagal'],
  ['cancelled', 'Dibatalkan'],
]

function TransactionModal({ id, customer, onClose, onChanged }) {
  const toast = useToast()
  const { data: t, loading, error, reload } = useAsync(() => api.transaction(id).then((r) => r.data), [id])
  const [busy, setBusy] = useState(false)

  const setStatus = async (status) => {
    setBusy(true)
    try {
      await api.updateTransactionStatus(id, status)
      toast.success(status === 'success' ? 'Pembayaran diverifikasi (berhasil).' : 'Transaksi ditandai gagal.')
      onChanged()
      reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Detail transaksi" onClose={onClose}>
      {loading && !t ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="trx-detail">
          <div className="row-between">
            <strong>{t.invoiceId}</strong>
            <StatusBadge status={t.status} />
          </div>
          <div className="muted small">
            {formatDate(t.orderDate)} • {t.payment_method?.name}
            {customer && <> • {customer.name} ({customer.email})</>}
          </div>

          <ul className="line-items">
            {t.transaction_items?.map((i) => (
              <li key={i.id}>
                <img src={i.imageUrl} alt={i.name} onError={onImgError} />
                <div className="grow">
                  <div className="food-name static">{i.name}</div>
                  <div className="muted small">{i.quantity} × {rupiah(effectivePrice(i))}</div>
                </div>
                <strong>{rupiah(effectivePrice(i) * i.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary-row total"><span>Total tagihan</span><span>{rupiah(t.totalAmount)}</span></div>

          <h3>Bukti pembayaran</h3>
          {t.proofPaymentUrl ? (
            <>
              <div className="proof"><img src={t.proofPaymentUrl} alt="Bukti pembayaran" onError={onImgError} /></div>
              <ProofLink url={t.proofPaymentUrl} label="Buka gambar" />
            </>
          ) : (
            <p className="muted small" style={{ margin: 0 }}>Pelanggan belum mengunggah bukti pembayaran.</p>
          )}

          {t.status === 'pending' && (
            <div className="btn-row end">
              <button className="btn btn-danger" onClick={() => setStatus('failed')} disabled={busy}>Tolak (Failed)</button>
              <button className="btn btn-primary" onClick={() => setStatus('success')} disabled={busy || !t.proofPaymentUrl} title={!t.proofPaymentUrl ? 'Menunggu bukti pembayaran' : undefined}>
                {busy ? 'Memproses...' : 'Verifikasi (Success)'}
              </button>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export default function AdminTransactions() {
  const { data, loading, error, reload } = useAsync(() => api.allTransactions().then((r) => r.data || []), [])
  const [tab, setTab] = useState('pending')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  // Respons all-transactions hanya memuat userId, jadi nama pelanggan dicocokkan dari daftar pengguna.
  const users = useAsync(() => api.allUsers().then((r) => r.data || []), [])
  const userById = useMemo(() => new Map((users.data || []).map((u) => [u.id, u])), [users.data])

  const list = useMemo(
    () =>
      [...(data || [])]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .filter((t) => (tab === 'all' || t.status === tab) && `${t.invoiceId} ${userById.get(t.userId)?.name || ''}`.toLowerCase().includes(q.trim().toLowerCase())),
    [data, tab, q, userById],
  )

  return (
    <div className="page">
      <h1 className="page-title">Kelola Transaksi</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      <label className="search admin-search">
        <input type="search" placeholder="Cari invoice atau nama pelanggan..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari transaksi" />
      </label>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Empty icon="receipt" title="Tidak ada transaksi" text="Transaksi pada filter ini akan muncul di sini." />
      ) : (
        <ul className="order-list">
          {list.map((t) => (
            <li key={t.id}>
              <button className="card order-card admin-trx" onClick={() => setOpenId(t.id)}>
                <div className="order-top">
                  <strong>{t.invoiceId}</strong>
                  <StatusBadge status={t.status} />
                </div>
                <div className="muted small">{formatDate(t.orderDate)} • {t.payment_method?.name}</div>
                {userById.get(t.userId) && <div className="small">{userById.get(t.userId).name}</div>}
                <div className="muted small">{t.proofPaymentUrl ? '✅ Bukti pembayaran terkirim' : 'Belum ada bukti pembayaran'}</div>
                <div className="order-total"><span>Total</span><strong>{rupiah(t.totalAmount)}</strong></div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {openId && <TransactionModal id={openId} customer={userById.get(data?.find((t) => t.id === openId)?.userId)} onClose={() => setOpenId(null)} onChanged={reload} />}
    </div>
  )
}
