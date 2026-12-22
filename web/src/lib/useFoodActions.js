import { useState } from 'react'
import { api } from './api'
import { useAuth, useToast } from '../context/AppContext'

// Aksi like & tambah keranjang yang dipakai di beberapa halaman.
// `patch(id, changes)` memperbarui item makanan di state halaman pemanggil.
export function useFoodActions(patch) {
  const toast = useToast()
  const { refreshCart } = useAuth()
  const [busyId, setBusyId] = useState(null)

  const toggleLike = async (food) => {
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
