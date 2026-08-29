import { useState } from 'react'
import { LOGIN_PATH } from '../auth/routes'
import { useAuth } from '../auth/useAuth'
import '../styles/layout.css'
import Footer from './Footer'
import Header from './Header'
import Sidebar from './Sidebar'

export default function AppShell({ children, currentPath, navigate, route }) {
  const { logout, user } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  function handleNavigate(nextPath) {
    setSidebarOpen(false)
    navigate(nextPath)
  }

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    navigate(LOGIN_PATH, true)
  }

  return (
    <div className="app-shell">
      <Sidebar
        currentPath={route?.activePath || currentPath}
        isOpen={sidebarOpen}
        loggingOut={loggingOut}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
        role={user?.role}
      />

      <div className="app-main">
        <Header
          onToggleSidebar={() => setSidebarOpen(true)}
          title={route?.title || 'UniBooking'}
          user={user}
        />

        <main className="app-content">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
