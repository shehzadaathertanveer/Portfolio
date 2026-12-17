import axios from 'axios'
import { TOKEN_KEY } from '../utils/constants'

// On GitHub Pages this points at the Render API (e.g.
// https://your-service.onrender.com/api). Locally it falls back to `/api`,
// which Vite proxies to localhost:5000.
const apiBaseUrl =
  (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '') || '/api'

const axiosClient = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
  // Render's free tier can take a while to wake from sleep.
  timeout: 60000,
})

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const unreachable =
      !error.response &&
      (error.code === 'ECONNABORTED' ||
        error.code === 'ERR_NETWORK' ||
        /Network Error/i.test(error.message ?? ''))
    const message = unreachable
      ? 'Could not reach the server. It may be waking up — please try again in a moment.'
      : error.response?.data?.message || error.message || 'Something went wrong'
    const apiError = new Error(message)
    apiError.status = error.response?.status ?? 0
    apiError.errors = error.response?.data?.errors ?? []
    return Promise.reject(apiError)
  },
)

export default axiosClient
