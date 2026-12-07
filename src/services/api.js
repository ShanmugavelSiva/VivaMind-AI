import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim()
const api = axios.create({
  baseURL,
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  if (!baseURL) throw new Error('Backend URL is not configured. Set VITE_API_BASE_URL in your .env file.')
  const token = localStorage.getItem('vivamind_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem('vivamind_token')
    localStorage.removeItem('vivamind_user')
    window.dispatchEvent(new Event('vivamind:unauthorized'))
  }
  return Promise.reject(error)
})

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error.isAxiosError && !error.response) return 'The server is unavailable. Check your connection and try again.'
  const message = error.response?.data?.detail || error.response?.data?.message
  if (typeof message === 'string' && message.length < 240 && !/(traceback|file ".*", line \d+|^\s+at\s)/im.test(message)) return message
  if (Array.isArray(message)) {
    const details = message.map((item) => item?.msg).filter((item) => typeof item === 'string')
    if (details.length) return details.join(' ')
  }
  if (error.response?.status === 401) return 'Your session has expired or the credentials were not accepted.'
  if (error.response?.status === 403) return 'You do not have permission to perform this action.'
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default api
