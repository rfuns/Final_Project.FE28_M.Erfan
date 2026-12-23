import { useMemo, useState } from 'react'
import { api } from '../../lib/api'
import { onImgError } from '../../lib/pricestrategy'
import { useAuth, useToast } from '../../context/AppContext'
import { Empty, ErrorState, Icon, Modal, Spinner, useAsync } from '../../components/UI'

const ROLE_LABEL = { admin: 'Admin', general: 'Pelanggan' }

export default function AdminUsers() {
  const toast = useToast()
  const { user: me } = useAuth()
  const { data, loading, error, reload, setData } = useAsync(() => api.allUsers().then((r) => r.data || []), [])
  const [q, setQ] = useState('')
  const [pending, setPending] = useState(null) // { user, role }
  const [busy, setBusy] = useState(false)

  const list = useMemo(
    () => (data || []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase())),
    [data, q],
  )

  const confirm = async () => {
    setBusy(true)
    try {
      await api.updateUserRole(pending.user.id, pending.role)
      setData((l) => l.map((u) => (u.id === pending.user.id ? { ...u, role: pending.role } : u)))
      toast.success(`Peran ${pending.user.name} diubah menjadi ${ROLE_LABEL[pending.role]}.`)
      setPending(null)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Kelola Pengguna</h1>
      <label className="search admin-search">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Cari nama atau email..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pengguna" />
      </label>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Empty icon="user" title="Pengguna tidak ditemukan" />
      ) : (
        <ul className="admin-list">
          {list.map((u) => {
            const self = u.id === me?.id
            return (
              <li key={u.id} className="card admin-row">
                <img className="avatar" src={u.profilePictureUrl} alt="" onError={onImgError} />
                <div className="grow">
                  <div className="food-name static">{u.name}{self && ' (Anda)'}</div>
                  <div className="muted small">{u.email}</div>
                  <div className="muted small">{u.phoneNumber || '-'}</div>
                </div>
                <label className="select-wrap">
                  <span className="sr-only">Peran {u.name}</span>
                  <select
                    value={u.role}
                    disabled={self}
                    title={self ? 'Tidak dapat mengubah peran sendiri' : undefined}
                    onChange={(e) => e.target.value !== u.role && setPending({ user: u, role: e.target.value })}
                  >
                    {Object.entries(ROLE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      {pending && (
        <Modal title="Ubah peran pengguna?" onClose={() => setPending(null)}>
          <p>
            Peran <b>{pending.user.name}</b> akan diubah dari {ROLE_LABEL[pending.user.role]} menjadi <b>{ROLE_LABEL[pending.role]}</b>.
          </p>
          <div className="btn-row end">
            <button className="btn btn-outline" onClick={() => setPending(null)}>Batal</button>
            <button className="btn btn-primary" onClick={confirm} disabled={busy}>{busy ? 'Memproses...' : 'Ya, ubah'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
