import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
  register as registerRequest,
} from '../api/auth'
import AuthContext from './authContextValue'

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    status: 'checking',
    accessToken: null,
    user: null,
  })

  const setSession = useCallback(async (session) => {
    const user = await getCurrentUser(session.accessToken).catch(() => session.user)
    setState({
      status: 'authenticated',
      accessToken: session.accessToken,
      user,
    })
    return user
  }, [])

  const clearSession = useCallback(() => {
    setState({
      status: 'guest',
      accessToken: null,
      user: null,
    })
  }, [])

  useEffect(() => {
    let active = true

    async function bootSession() {
      try {
        const session = await refreshSession()
        const user = await getCurrentUser(session.accessToken).catch(() => session.user)

        if (active) {
          setState({
            status: 'authenticated',
            accessToken: session.accessToken,
            user,
          })
        }
      } catch {
        if (active) {
          clearSession()
        }
      }
    }

    bootSession()

    return () => {
      active = false
    }
  }, [clearSession])

  const login = useCallback(
    async (credentials) => {
      const session = await loginRequest(credentials)
      return setSession(session)
    },
    [setSession],
  )

  const register = useCallback((payload) => registerRequest(payload), [])

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo(
    () => ({
      ...state,
      clearSession,
      login,
      logout,
      register,
    }),
    [clearSession, login, logout, register, state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
