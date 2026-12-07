import api from './api'

export async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials)
  return { token: data.access_token || data.token, user: data.user || data }
}

export async function register(details) {
  const { data } = await api.post('/auth/register', details)
  return data
}

export async function updateProfile(details) {
  const { data } = await api.put('/auth/profile', details)
  return data.user || data
}

export async function updatePassword(details) {
  const { data } = await api.put('/auth/password', details)
  return data
}
