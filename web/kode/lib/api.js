const BASE_URL = import.meta.env.VITE_BASE_URL || 'https://food-journal.do.dibimbing.id'
const API_KEY = import.meta.env.VITE_API_KEY

export const getToken = () => localStorage.getItem('token')
export const setToken = (t) => (t ? localStorage.setItem('token', t) : localStorage.removeItem('token'))

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn)

const RETRY_WINDOW_MS = 25000
const RETRY_STATUSES = new Set([502, 503, 504])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const MESSAGES = [
  [/wrong password/i, 'Kata sandi salah.'],
  [/user not found|email not found/i, 'Email belum terdaftar.'],
  [/email.*(already|exist|registered)/i, 'Email sudah terdaftar.'],
  [/password.*(not match|doesn)/i, 'Konfirmasi kata sandi tidak sama.'],
  [/unauthori[sz]ed|token/i, 'Sesi Anda telah berakhir. Silakan masuk kembali.'],
]
const translate = (msg) => MESSAGES.find(([re]) => re.test(msg))?.[1] || msg

async function request(path, { method = 'GET', body, auth = true, form } = {}) {
  const headers = { apiKey: API_KEY }
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) payload = form
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  let res
  const started = Date.now()
  for (let attempt = 0; ; attempt++) {
    let networkError = false
    try {
      res = await fetch(`${BASE_URL}/api/v1${path}`, { method, headers, body: payload })
    } catch {
      networkError = true
    }
    const retryable = networkError || RETRY_STATUSES.has(res.status)
    if (!retryable) break
    if (Date.now() - started > RETRY_WINDOW_MS) {
      throw new Error('Server sedang tidak dapat dihubungi. Silakan coba lagi beberapa saat lagi.')
    }
    await sleep(Math.min(500 + attempt * 500, 2000))
  }
  let data = null
  try {
    data = await res.json()
  } catch {
   
  }
  if (!res.ok) {
    if (res.status === 401 && auth && token) onUnauthorized()
    const msg = data?.message || data?.errors?.[0]?.message || `Terjadi kesalahan (${res.status})`
    throw new Error(typeof msg === 'string' ? translate(msg) : 'Terjadi kesalahan')
  }
  return data
}

export const api = {
  register: (b) => request('/register', { method: 'POST', body: b, auth: false }),
  login: (b) => request('/login', { method: 'POST', body: b, auth: false }),
  logout: () => request('/logout'),
  me: () => request('/user'),
  updateProfile: (b) => request('/update-profile', { method: 'POST', body: b }),
  uploadImage: (file) => {
    const form = new FormData()
    form.append('image', file)
    return request('/upload-image', { method: 'POST', form })
  },

  // Admin
  allUsers: () => request('/all-user'),
  updateUserRole: (userId, role) => request(`/update-user-role/${userId}`, { method: 'POST', body: { role } }),
  createFood: (b) => request('/create-food', { method: 'POST', body: b }),
  updateFood: (id, b) => request(`/update-food/${id}`, { method: 'POST', body: b }),
  deleteFood: (id) => request(`/delete-food/${id}`, { method: 'DELETE' }),
  allTransactions: () => request('/all-transactions'),
  updateTransactionStatus: (id, status) => request(`/update-transaction-status/${id}`, { method: 'POST', body: { status } }),
  generatePaymentMethods: () => request('/generate-payment-methods', { method: 'POST' }),

  foods: () => request('/foods'),
  food: (id) => request(`/foods/${id}`),
  likedFoods: () => request('/like-foods'),
  like: (foodId) => request('/like', { method: 'POST', body: { foodId } }),
  unlike: (foodId) => request('/unlike', { method: 'POST', body: { foodId } }),
  rate: (foodId, b) => request(`/rate-food/${foodId}`, { method: 'POST', body: b }),
  ratings: (foodId) => request(`/food-rating/${foodId}`, { auth: false }),

  carts: () => request('/carts'),
  addCart: (foodId) => request('/add-cart', { method: 'POST', body: { foodId } }),
  updateCart: (id, quantity) => request(`/update-cart/${id}`, { method: 'POST', body: { quantity } }),
  deleteCart: (id) => request(`/delete-cart/${id}`, { method: 'DELETE' }),

  paymentMethods: () => request('/payment-methods', { auth: false }),
  createTransaction: (b) => request('/create-transaction', { method: 'POST', body: b }),
  myTransactions: () => request('/my-transactions'),
  transaction: (id) => request(`/transaction/${id}`),
  uploadProof: (id, proofPaymentUrl) =>
    request(`/update-transaction-proof-payment/${id}`, { method: 'POST', body: { proofPaymentUrl } }),
  cancelTransaction: (id) => request(`/cancel-transaction/${id}`, { method: 'POST' }),
}
