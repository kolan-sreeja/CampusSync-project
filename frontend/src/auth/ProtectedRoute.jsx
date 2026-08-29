import { useEffect } from 'react'
import { dashboardPathFor, LOGIN_PATH } from './routes'
import { useAuth } from './useAuth'

export function ProtectedRoute({ children, navigate, requiredRole }) {
  const { clearSession, status, user } = useAuth()

  useEffect(() => {
    if (status === 'checking') {
      return
    }

    if (!user) {
      navigate('/login', true)
      return
    }

    if (user.role !== requiredRole) {
      const nextPath = dashboardPathFor(user.role)
      if (nextPath === LOGIN_PATH) {
        clearSession()
      }
      navigate(nextPath, true)
    }
  }, [clearSession, navigate, requiredRole, status, user])

  if (status === 'checking' || !user || user.role !== requiredRole) {
    return (
      <main className="app-loading">
        <p>Đang kiểm tra quyền truy cập...</p>
      </main>
    )
  }

  return children
}
