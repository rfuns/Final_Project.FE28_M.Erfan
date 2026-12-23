import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { effectivePrice, formatDate, onImgError, rupiah } from '../lib/pricestrategy'
import { useToast } from '../context/AppContext'
import { ErrorState, Icon, Modal, Spinner, StatusBadge, useAsync } from '../components/UI'

const MAX_SIZE = 2 * 1024 * 1024

export default function OrderDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { data: t, loading, error, reload } = useAsync(() => api.transaction(id).then((r) => r.data), [id])
  // Dipakai untuk menautkan item pesanan ke halaman menu (item transaksi tidak memuat foodId).
  const foods = useAsync(() => api.foods().then((r) => r.data || []), [])
  const fileRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const pickFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('File harus berupa gambar.')
    if (f.size > MAX_SIZE) return toast.error('Ukuran gambar maksimal 2 MB.')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const sendProof = async () => {
    if (!file) return
    setBusy(true)
    try {
      const up = await api.uploadImage(file)
      await api.uploadProof(id, up.url)
      toast.success('Bukti pembayaran berhasil dikirim.')
      setFile(null)
      setPreview(null)
      reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const cancel = async () => {
    setBusy(true)
    try {
      await api.cancelTransaction(id)
      toast.success('Pesanan dibatalkan.')
      setConfirmCancel(false)
      reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Nomor disalin')
    } catch {
      toast.error('Gagal menyalin')
    }
  }

  if (loading && !t) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const pm = t.payment_method || {}
  const foodByName = (name) => foods.data?.find((f) => f.name === name)
  const subtotal = (t.transaction_items || []).reduce((s, i) => s + effectivePrice(i) * i.quantity, 0)

  return (
    <div className="page narrow">
      <button className="back-btn" onClick={() => nav('/orders')}>
        <Icon name="back" /> Pesanan saya
      </button>

      <div className="card order-head">
        <div>
          <h1 className="page-title sm">{t.invoiceId}</h1>
          <div className="muted small">Dipesan {formatDate(t.orderDate)}</div>
        </div>
        <StatusBadge status={t.status} />
      </div>

      {t.status === 'pending' && (
        <div className="card pay-card">
          <h3>Instruksi pembayaran</h3>
          <div className="pay-bank">
            {pm.imageUrl && <img src={pm.imageUrl} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />}
            <strong>{pm.name}</strong>
          </div>
          <div className="va-box">
            <div>
              <div className="muted small">Nomor Virtual Account</div>
              <div className="va-number">{pm.virtualAccountNumber}</div>
              <div className="muted small">a.n. {pm.virtualAccountName}</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => copy(pm.virtualAccountNumber)}>
              <Icon name="copy" size={16} /> Salin
            </button>
          </div>
          <div className="summary-row total"><span>Total tagihan</span><span>{rupiah(t.totalAmount)}</span></div>
          <p className="muted small">Bayar sebelum {formatDate(t.expiredDate)}, lalu unggah bukti transfer di bawah.</p>
        </div>
      )}

      {(t.status === 'pending' || t.proofPaymentUrl) && (
        <div className="card">
          <h3>Bukti pembayaran</h3>
          {t.proofPaymentUrl && !preview && (
            <>
              <div className="alert alert-success">
                <Icon name="check" size={16} />{' '}
                {t.status === 'pending' ? 'Bukti pembayaran sudah dikirim, menunggu verifikasi admin.' : 'Bukti pembayaran terkirim.'}
              </div>
              <div className="proof">
                <img src={t.proofPaymentUrl} alt="Bukti pembayaran" onError={onImgError} />
              </div>
              <a href={t.proofPaymentUrl} target="_blank" rel="noreferrer" className="link small proof-link">
                Lihat bukti pembayaran ↗
              </a>
            </>
          )}
          {preview && <div className="proof"><img src={preview} alt="Pratinjau bukti pembayaran" /></div>}
          {t.status === 'pending' && (
            <>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} />
              <div className="btn-row">
                <button className="btn btn-outline" onClick={() => fileRef.current?.click()} disabled={busy}>
                  <Icon name="upload" size={18} /> {t.proofPaymentUrl || file ? 'Ganti gambar' : 'Pilih gambar'}
                </button>
                {file && (
                  <button className="btn btn-primary" onClick={sendProof} disabled={busy}>
                    {busy ? 'Mengirim... (mohon tunggu)' : 'Kirim bukti'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="card">
        <h3>Rincian pesanan</h3>
        <ul className="line-items">
          {t.transaction_items?.map((i) => {
            const f = foodByName(i.name)
            return (
              <li key={i.id}>
                <img src={i.imageUrl} alt={i.name} onError={onImgError} />
                <div className="grow">
                  <div className="food-name static">{i.name}</div>
                  <div className="muted small">{i.quantity} × {rupiah(effectivePrice(i))}</div>
                  {t.status === 'success' && f && (
                    <Link to={`/foods/${f.id}`} className="link small">Beri ulasan</Link>
                  )}
                </div>
                <strong>{rupiah(effectivePrice(i) * i.quantity)}</strong>
              </li>
            )
          })}
        </ul>
        {subtotal !== t.totalAmount && (
          <div className="summary-row muted"><span>Subtotal item</span><span>{rupiah(subtotal)}</span></div>
        )}
        <div className="summary-row total"><span>Total tagihan</span><span>{rupiah(t.totalAmount)}</span></div>
        {subtotal !== t.totalAmount && (
          <p className="muted small" style={{ margin: 0 }}>Total tagihan ditetapkan oleh sistem dan menjadi nominal yang harus dibayar.</p>
        )}
        {t.status === 'pending' && (
          <button className="btn btn-danger btn-block" onClick={() => setConfirmCancel(true)}>Batalkan pesanan</button>
        )}
      </div>

      {confirmCancel && (
        <Modal title="Batalkan pesanan?" onClose={() => setConfirmCancel(false)}>
          <p>Pesanan {t.invoiceId} akan dibatalkan dan tidak dapat dikembalikan.</p>
          <div className="btn-row end">
            <button className="btn btn-outline" onClick={() => setConfirmCancel(false)}>Tidak</button>
            <button className="btn btn-danger" onClick={cancel} disabled={busy}>{busy ? 'Memproses...' : 'Ya, batalkan'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
