import { useCallback, useEffect, useState } from 'react'
import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { ToastProvider } from './components/common'
import {
  ADMIN_BOOKING_DETAIL,
  ADMIN_CREATE_ROOM,
  ADMIN_DASHBOARD,
  ADMIN_EDIT_ROOM,
  dashboardPathFor,
  LOGIN_PATH,
  matchRouteConfig,
  STUDENT_BOOKING_DETAIL,
  STUDENT_CREATE_BOOKING,
  STUDENT_DASHBOARD,
  STUDENT_ROOM_DETAIL,
} from './auth/routes'
import { useAuth } from './auth/useAuth'
import AppShell from './layouts/AppShell'
import AdminApprovalQueuePage from './pages/admin/AdminApprovalQueuePage'
import AdminBookingDetailPage from './pages/admin/AdminBookingDetailPage'
import AdminBookingHistoryPage from './pages/admin/AdminBookingHistoryPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminRoomCalendarPage from './pages/admin/AdminRoomCalendarPage'
import AdminRoomFormPage from './pages/admin/AdminRoomFormPage'
import AdminRoomManagementPage from './pages/admin/AdminRoomManagementPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import LoginPage from './pages/LoginPage'
import StudentAccountPage from './pages/student/StudentAccountPage'
import StudentBookingDetailPage from './pages/student/StudentBookingDetailPage'
import StudentBookingsPage from './pages/student/StudentBookingsPage'
import StudentCreateBookingPage from './pages/student/StudentCreateBookingPage'
import StudentDashboardPage from './pages/student/StudentDashboardPage'
import StudentNotificationsPage from './pages/student/StudentNotificationsPage'
import StudentRoomDetailPage from './pages/student/StudentRoomDetailPage'
import StudentRoomSearchPage from './pages/student/StudentRoomSearchPage'

const PAGE_COMPONENTS = {
  [STUDENT_DASHBOARD]: StudentDashboardPage,
  '/student/rooms': StudentRoomSearchPage,
  [STUDENT_ROOM_DETAIL]: StudentRoomDetailPage,
  [STUDENT_CREATE_BOOKING]: StudentCreateBookingPage,
  [STUDENT_BOOKING_DETAIL]: StudentBookingDetailPage,
  '/student/bookings': StudentBookingsPage,
  '/student/notifications': StudentNotificationsPage,
  '/student/account': StudentAccountPage,
  [ADMIN_DASHBOARD]: AdminDashboardPage,
  '/admin/approvals': AdminApprovalQueuePage,
  [ADMIN_BOOKING_DETAIL]: AdminBookingDetailPage,
  '/admin/rooms': AdminRoomManagementPage,
  [ADMIN_CREATE_ROOM]: AdminRoomFormPage,
  [ADMIN_EDIT_ROOM]: AdminRoomFormPage,
  '/admin/room-calendar': AdminRoomCalendarPage,
  '/admin/history': AdminBookingHistoryPage,
  '/admin/users': AdminUsersPage,
}

function App() {
  const [path, setPath] = useState(() => window.location.pathname)

  const navigate = useCallback((nextPath, replace = false) => {
    if (window.location.pathname !== nextPath) {
      const method = replace ? 'replaceState' : 'pushState'
      window.history[method]({}, '', nextPath)
    }
    setPath(new URL(nextPath, window.location.origin).pathname)
  }, [])

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  return (
    <ToastProvider>
      <AuthProvider>
        <AppRoutes navigate={navigate} path={path} />
      </AuthProvider>
    </ToastProvider>
  )
}

function AppRoutes({ navigate, path }) {
  const { clearSession, status, user } = useAuth()
  const route = matchRouteConfig(path)

  useEffect(() => {
    if (status === 'checking') {
      return
    }

    if (path === '/' || path === '') {
      const nextPath = user ? dashboardPathFor(user.role) : LOGIN_PATH
      if (user && nextPath === LOGIN_PATH) {
        clearSession()
      }
      navigate(nextPath, true)
      return
    }

    if (path === LOGIN_PATH && user) {
      const nextPath = dashboardPathFor(user.role)
      if (nextPath === LOGIN_PATH) {
        clearSession()
      } else {
        navigate(nextPath, true)
      }
      return
    }

    if (path !== LOGIN_PATH && !route) {
      const nextPath = user ? dashboardPathFor(user.role) : LOGIN_PATH
      if (user && nextPath === LOGIN_PATH) {
        clearSession()
      }
      navigate(nextPath, true)
    }
  }, [clearSession, navigate, path, route, status, user])

  if (status === 'checking') {
    return <LoadingScreen />
  }

  if (path === LOGIN_PATH && !user) {
    return <LoginPage navigate={navigate} />
  }

  if (route) {
    const PageComponent = PAGE_COMPONENTS[route.path]

    return (
      <ProtectedRoute navigate={navigate} requiredRole={route.role}>
        <AppShell currentPath={path} navigate={navigate} route={route}>
          <PageComponent navigate={navigate} routeParams={route.params || {}} />
        </AppShell>
      </ProtectedRoute>
    )
  }

  return <LoadingScreen />
}

function LoadingScreen() {
  return (
    <main className="app-loading">
      <p>Checking login session...</p>
    </main>
  )
}

export default App
