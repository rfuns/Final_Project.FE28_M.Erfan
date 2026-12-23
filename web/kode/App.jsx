import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AppContext'
import Layout from './components/Layout'
import { Spinner } from './components/UI'
import Register from './pages/Register'
import Home from './pages/Home'
import FoodDetail from './pages/FoodDetail'
import Favorites from './pages/Favorites'
import Cart from './pages/Cart'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Profile from './pages/Profile'
import AdminLayout from './components/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminFoods from './pages/admin/AdminFoods'
import AdminUsers from './pages/admin/AdminUsers'
import AdminTransactions from './pages/admin/AdminTransactions'

// Halaman yang butuh login: tamu diarahkan ke Beranda dan dialog login dibuka.
function Protected({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner full />
  if (!user) return <Navigate to={`/?login=1&from=${encodeURIComponent(location.pathname)}`} replace />
  return children
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner full />
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/?login=1" replace />} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="foods/:id" element={<FoodDetail />} />
        <Route path="favorites" element={<Protected><Favorites /></Protected>} />
        <Route path="cart" element={<Protected><Cart /></Protected>} />
        <Route path="orders" element={<Protected><Orders /></Protected>} />
        <Route path="orders/:id" element={<Protected><OrderDetail /></Protected>} />
        <Route path="profile" element={<Protected><Profile /></Protected>} />
      </Route>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="foods" element={<AdminFoods />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="transactions" element={<AdminTransactions />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
