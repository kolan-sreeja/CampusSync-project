import { useState } from 'react'
import { LOGIN_PATH } from '../../auth/routes'
import { useAuth } from '../../auth/useAuth'

function getInitial(name) {
  const trimmedName = name?.trim()
  return trimmedName ? trimmedName.charAt(0).toUpperCase() : 'U'
}

export default function StudentAccountPage({ navigate }) {
  const { logout, user } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    navigate(LOGIN_PATH, true)
  }

  return (
    <section className="account-page" aria-labelledby="student-account-title">
      <h1 id="student-account-title">Hồ sơ cá nhân</h1>

      {user && (
        <div className="account-grid">
          <section className="account-profile-card" aria-label="Thông tin hồ sơ">
            <div className="account-avatar" aria-hidden="true">
              {getInitial(user.fullName)}
            </div>
            <h2>{user.fullName}</h2>
            <span className="account-role-badge">Sinh viên</span>

            <button
              className="account-logout-button"
              disabled={loggingOut}
              onClick={handleLogout}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                logout
              </span>
              {loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}
            </button>
          </section>

          <section className="account-detail-card" aria-labelledby="account-detail-title">
            <h2 id="account-detail-title">Thông tin chi tiết</h2>
            <dl className="account-detail-list">
              <div>
                <dt>Mã sinh viên</dt>
                <dd>{user.studentCode || 'Chưa cập nhật'}</dd>
              </div>
              <div>
                <dt>Lớp</dt>
                <dd>{user.className || 'Chưa cập nhật'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Số điện thoại</dt>
                <dd>{user.phone || 'Chưa cập nhật'}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}
    </section>
  )
}
