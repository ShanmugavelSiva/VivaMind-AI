import { useEffect, useState } from 'react'
import AuthContext from './auth-state'
import { login as loginRequest, register as registerRequest } from '../services/authService'

function restoreUser() {
  const token = localStorage.getItem('vivamind_token')
  const storedUser = localStorage.getItem('vivamind_user')
  if (!token || !storedUser) {
    localStorage.removeItem('vivamind_token')
    localStorage.removeItem('vivamind_user')
    return null
  }

  try {
    const user = JSON.parse(storedUser)
    if (!user || typeof user !== 'object' || typeof user.email !== 'string') throw new Error('Stored user is invalid.')
    return user
  } catch {
    localStorage.removeItem('vivamind_token')
    localStorage.removeItem('vivamind_user')
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(restoreUser)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const clearSession = () => setUser(null)
    window.addEventListener('vivamind:unauthorized', clearSession)
    return () => window.removeEventListener('vivamind:unauthorized', clearSession)
  }, [])

  const establishSession = (result) => {
    if (!result.token || !result.user) throw new Error('The login response did not include a token and user.')
    localStorage.setItem('vivamind_token', result.token)
    localStorage.setItem('vivamind_user', JSON.stringify(result.user))
    const nextUser = result.user
    setUser(nextUser)
    return nextUser
  }

  const authenticate = async (request) => {
    setLoading(true)
    try { return establishSession(await request) } finally { setLoading(false) }
  }

  const signIn = (credentials) => authenticate(loginRequest(credentials))
  const signUp = async (details) => {
    setLoading(true)
    try { return await registerRequest(details) } finally { setLoading(false) }
  }
  const signOut = () => {
    localStorage.removeItem('vivamind_token')
    localStorage.removeItem('vivamind_user')
    setUser(null)
  }
  const updateUser = (nextUser) => {
    localStorage.setItem('vivamind_user', JSON.stringify(nextUser))
    setUser(nextUser)
  }

  return <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, updateUser }}>{children}</AuthContext.Provider>
}
