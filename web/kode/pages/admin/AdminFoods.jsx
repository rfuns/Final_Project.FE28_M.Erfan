import { useMemo, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { IMAGE_ACCEPT, uploadProfilePhoto, validateImageFile } from '../../lib/image'
import { hasDiscount, onImgError, parseIngredients, rupiah } from '../../lib/pricestrategy'
import { useToast } from '../../context/AppContext'
import { Empty, ErrorState, Icon, Modal, Spinner, useAsync } from '../../components/UI'

const EMPTY = { name: '', description: '', imageUrl: '', ingredients: '', price: '', priceDiscount: '' }

function FoodForm({ food, onClose, onSaved }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [form, setForm] = useState(
    food
      ? {
          name: food.name || '',
          description: food.description || '',
          imageUrl: food.imageUrl || '',
          ingredients: parseIngredients(food.ingredients).join(', '),
          price: String(food.price ?? ''),
          priceDiscount: hasDiscount(food) ? String(food.priceDiscount) : '',
        }
      : EMPTY,
  )
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const pick = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const err = validateImageFile(f)
    if (err) return setError(err)
    setError('')
    setFile(f)
  }
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : form.imageUrl), [file, form.imageUrl])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const price = Number(form.price)
    const discount = form.priceDiscount === '' ? null : Number(form.priceDiscount)
    if (!(price > 0)) return setError('Harga harus lebih dari 0.')
    if (discount !== null && (!(discount >= 0) || discount >= price)) return setError('Harga diskon harus lebih kecil dari harga normal.')
    if (!file && !form.imageUrl) return setError('Gambar menu wajib diunggah.')
    const ingredients = form.ingredients.split(',').map((s) => s.trim()).filter(Boolean)
    if (!ingredients.length) return setError('Isi minimal satu bahan.')

    setBusy(true)
    try {
      let imageUrl = form.imageUrl
      // Host gambar server sedang tidak aktif; helper ini memakai data URL kompak bila URL hasil unggah tidak bisa dimuat.
      if (file) imageUrl = await uploadProfilePhoto(file)
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        imageUrl,
        ingredients,
        price,
        // Tanpa diskon: samakan dengan harga normal agar tidak dihitung sebagai diskon.
        priceDiscount: discount ?? price,
      }
      await (food ? api.updateFood(food.id, body) : api.createFood(body))
      toast.success(food ? 'Menu diperbarui.' : 'Menu ditambahkan.')
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={food ? 'Ubah menu' : 'Tambah menu'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="field">
          <span>Gambar menu</span>
          {preview && <img className="admin-preview" src={preview} alt="Pratinjau" onError={onImgError} />}
          <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={pick} />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="upload" size={16} /> {preview ? 'Ganti gambar' : 'Pilih gambar'}
          </button>
        </div>
        <label className="field">
          <span>Nama menu</span>
          <input required value={form.name} onChange={set('name')} placeholder="Ayam geprek sambal matah" />
        </label>
        <label className="field">
          <span>Deskripsi</span>
          <textarea required rows="3" value={form.description} onChange={set('description')} />
        </label>
        <label className="field">
          <span>Bahan <small>(pisahkan dengan koma)</small></span>
          <input required value={form.ingredients} onChange={set('ingredients')} placeholder="ayam, sambal, bawang" />
        </label>
        <div className="row-2">
          <label className="field">
            <span>Harga normal (Rp)</span>
            <input required type="number" min="1" value={form.price} onChange={set('price')} />
          </label>
          <label className="field">
            <span>Harga diskon (Rp) <small>opsional</small></span>
            <input type="number" min="0" value={form.priceDiscount} onChange={set('priceDiscount')} />
          </label>
        </div>
        <div className="btn-row end">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Batal</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function AdminFoods() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => api.foods().then((r) => r.data || []), [])
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | food
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const list = useMemo(
    () => (data || []).filter((f) => `${f.name} ${f.description}`.toLowerCase().includes(q.trim().toLowerCase())),
    [data, q],
  )

  const remove = async () => {
    setBusy(true)
    try {
      await api.deleteFood(deleting.id)
      toast.success('Menu dihapus.')
      setDeleting(null)
      reload()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="section-head">
        <h1 className="page-title">Kelola Menu</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> Tambah menu
        </button>
      </div>
      <label className="search admin-search">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Cari menu..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari menu" />
      </label>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Empty icon="search" title="Menu tidak ditemukan" text="Tambahkan menu baru atau ubah kata kunci." />
      ) : (
        <ul className="admin-list">
          {list.map((f) => (
            <li key={f.id} className="card admin-row">
              <img src={f.imageUrl} alt={f.name} onError={onImgError} />
              <div className="grow">
                <div className="food-name static">{f.name}</div>
                <div className="muted small">{f.totalLikes ?? 0} suka • rating {f.rating ? Number(f.rating).toFixed(1) : '-'}</div>
                <div className="price">
                  <span className="price-now">{rupiah(hasDiscount(f) ? f.priceDiscount : f.price)}</span>
                  {hasDiscount(f) && <span className="price-old">{rupiah(f.price)}</span>}
                </div>
              </div>
              <div className="admin-actions">
                <button className="icon-btn" onClick={() => setEditing(f)} aria-label={`Ubah ${f.name}`}><Icon name="edit" /></button>
                <button className="icon-btn danger" onClick={() => setDeleting(f)} aria-label={`Hapus ${f.name}`}><Icon name="trash" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <FoodForm
          food={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
      {deleting && (
        <Modal title="Hapus menu?" onClose={() => setDeleting(null)}>
          <p>Menu <b>{deleting.name}</b> akan dihapus dan tidak dapat dikembalikan.</p>
          <div className="btn-row end">
            <button className="btn btn-outline" onClick={() => setDeleting(null)}>Batal</button>
            <button className="btn btn-danger" onClick={remove} disabled={busy}>{busy ? 'Memproses...' : 'Ya, hapus'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
