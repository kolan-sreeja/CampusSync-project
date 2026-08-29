function formatToday() {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date())
}

function getInitial(name) {
  const trimmedName = name?.trim()
  return trimmedName ? trimmedName.charAt(0).toUpperCase() : 'U'
}

export default function Header({ onToggleSidebar, title, user }) {
  return (
    <header className="app-header">
      <div className="app-header-left">
        <button
          aria-label="Mở menu"
          className="icon-button mobile-menu-button"
          onClick={onToggleSidebar}
          type="button"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            menu
          </span>
        </button>
        <div>
          <p className="app-header-kicker">UniBooking</p>
          <h2>{title}</h2>
        </div>
      </div>

      <div className="app-header-right">
        <time className="app-date" dateTime={new Date().toISOString()}>
          {formatToday()}
        </time>
        <div className="user-chip">
          <div className="user-chip-text">
            <span>Xin chào, {user?.fullName || 'Người dùng'}</span>
            <small>{user?.role === 'ADMIN' ? 'Quản trị' : 'Sinh viên'}</small>
          </div>
          <span className="avatar" aria-hidden="true">
            {getInitial(user?.fullName)}
          </span>
        </div>
      </div>
    </header>
  )
}
