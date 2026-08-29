import { getNavItems } from '../auth/routes'

function roleName(role) {
  if (role === 'ADMIN') {
    return 'Quản trị'
  }

  if (role === 'STUDENT') {
    return 'Sinh viên'
  }

  return 'Người dùng'
}

export default function Sidebar({
  currentPath,
  isOpen,
  loggingOut = false,
  onClose,
  onLogout,
  onNavigate,
  role,
}) {
  const navItems = getNavItems(role)
  const isAdmin = role === 'ADMIN'
  const isActiveItem = (item) => currentPath === item.path || currentPath.startsWith(`${item.path}/`)

  return (
    <>
      <aside className={isOpen ? 'app-sidebar is-open' : 'app-sidebar'}>
        <div className="sidebar-brand">
          <span className="material-symbols-outlined brand-icon" aria-hidden="true">
            account_balance
          </span>
          <div>
            <strong>UniBooking</strong>
            <span>Hệ thống đặt phòng</span>
          </div>
          {isOpen && (
            <button
              aria-label="Đóng menu"
              className="icon-button sidebar-close"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label={`Menu ${roleName(role)}`}>
          {navItems.map((item) => (
            <a
              aria-current={isActiveItem(item) ? 'page' : undefined}
              className={isActiveItem(item) ? 'sidebar-link active' : 'sidebar-link'}
              href={item.path}
              key={item.path}
              onClick={(event) => {
                event.preventDefault()
                onNavigate(item.path)
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        {isAdmin && (
          <div className="sidebar-utilities">
            <button
              className="sidebar-logout-button"
              disabled={loggingOut}
              onClick={onLogout}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                logout
              </span>
              <span>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
            </button>
          </div>
        )}
      </aside>

      <button
        aria-label="Đóng menu"
        className={isOpen ? 'sidebar-overlay is-open' : 'sidebar-overlay'}
        onClick={onClose}
        type="button"
      />
    </>
  )
}
