import { useCallback, useMemo, useState } from 'react'
import { api, getToken, setToken, USER_KEY } from '../api'
import { AuthContext } from './auth-context.js'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(getToken)
  const [user, setUser] = useState(readStoredUser)

  const persist = useCallback((tok, username) => {
    setToken(tok)
    setTokenState(tok)
    localStorage.setItem(USER_KEY, JSON.stringify({ username }))
    setUser({ username })
  }, [])

  const login = useCallback(
    async (username, password) => {
      const data = await api('/auth/login', { method: 'POST', body: { username, password }, auth: false })
      persist(data.token, data.username)
      return data.username
    },
    [persist],
  )

  const register = useCallback(async (username, password) => {
    await api('/auth/register', { method: 'POST', body: { username, password }, auth: false })
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    localStorage.removeItem(USER_KEY)
    setTokenState(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ token, user, login, register, logout }),
    [token, user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
