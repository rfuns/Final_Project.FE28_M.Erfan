import { useState } from 'react'
import { api } from './api'
import { useAuth, useToast } from '../context/AppContext'

// Aksi like & tambah keranjang yang dipakai di beberapa halaman.
// `patch(id, changes)` memperbarui item makanan di state halaman pemanggil.
export function useFoodActions(patch) {
  const toast = useToast()
  const { user, refreshCart, openLogin } = useAuth()
  const [busyId, setBusyId] = useState(null)
  const needLogin = () => {
    toast.info('Silakan login terlebih dahulu.')
    openLogin()
  }

  const toggleLike = async (food) => {
    if (!user) return needLogin()
    const next = !food.isLike
    patch(food.id, { isLike: next, totalLikes: Math.max(0, (food.totalLikes || 0) + (next ? 1 : -1)) })
    try {
      await (next ? api.like(food.id) : api.unlike(food.id))
    } catch (e) {
      patch(food.id, { isLike: food.isLike, totalLikes: food.totalLikes })
      toast.error(e.message)
    }
  }

  const addToCart = async (food) => {
    if (!user) return needLogin()
    setBusyId(food.id)
    try {
      await api.addCart(food.id)
      await refreshCart()
      toast.success(`${food.name} ditambahkan ke keranjang`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return { toggleLike, addToCart, busyId }
}
