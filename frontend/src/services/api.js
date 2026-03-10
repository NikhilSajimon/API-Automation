import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Attach token from localStorage automatically
api.interceptors.request.use(config => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// ── Auth ──────────────────────────────────────────────────────────────────
export const authAPI = {
    login: (data) => api.post('/auth/login', data),
    register: (data) => api.post('/auth/register', data),
    me: () => api.get('/auth/me'),
}

// ── Flights ───────────────────────────────────────────────────────────────
export const flightsAPI = {
    search: (params) => api.get('/flights/search', { params }),
    getAll: () => api.get('/flights'),
    getById: (id) => api.get(`/flights/${id}`),
}

// ── Bookings ──────────────────────────────────────────────────────────────
export const bookingsAPI = {
    create: (data) => api.post('/bookings', data),
    getAll: () => api.get('/bookings'),
    getById: (id) => api.get(`/bookings/${id}`),
    cancel: (id) => api.delete(`/bookings/${id}`),
}

// ── Payments ──────────────────────────────────────────────────────────────
export const paymentsAPI = {
    process: (data) => api.post('/payments', data),
    getById: (id) => api.get(`/payments/${id}`),
}

export default api
