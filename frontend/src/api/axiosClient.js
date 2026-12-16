import axios from 'axios'
import { TOKEN_KEY } from '../utils/constants'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 12000,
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
    const message =
      error.response?.data?.message || error.message || 'Something went wrong'
    const apiError = new Error(message)
    apiError.status = error.response?.status ?? 0
    apiError.errors = error.response?.data?.errors ?? []
    return Promise.reject(apiError)
  },
)

export default axiosClient
