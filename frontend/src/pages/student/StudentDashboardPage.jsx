import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { getMyNotifications, getMyUpcomingBookings } from '../../api/dashboard'
import '../../styles/student-dashboard.css'

function formatDateVi(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function formatTimeVi(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function formatTimeRange(startIso, endIso) {
  const start = formatTimeVi(startIso)
  const end = formatTimeVi(endIso)
  if (!start && !end) return ''
  if (!start) return end
  if (!end) return start
  return `${start} - ${end}`
}

function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const created = new Date(isoString)
  const diffMs = Date.now() - created.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)
  if (diffMinutes < 1) return 'Vừa xong'
  if (diffMinutes < 60) return `${diffMinutes} phút trước`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} giờ trước`

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} ngày trước`
}

function getBookingBadge(status) {
  if (status === 'PENDING') {
    return { label: 'Chờ duyệt', className: 'pending'}
  }

  if (status === 'APPROVED') {
    return { label: 'Đã duyệt', className: 'approved'}
  }

  if (status === 'REJECTED') {
    return { label: 'Bị từ chối', className: 'muted'}
  }

  if (status === 'CANCELLED') {
    return { label: 'Đã hủy', className: 'muted'}
  }

  return { label: status || '—', className: 'muted', icon: null }
}

function getBookingIcon(booking) {
  const bookingFor = booking?.bookingFor

  if (bookingFor === 'INDIVIDUAL') {
    return 'person'
  }

  if (bookingFor === 'STUDY_GROUP') {
    return 'groups'
  }

  if (bookingFor === 'CLUB') {
    return 'diversity_3'
  }

  return 'meeting_room'
}

function getNotificationMeta(notification) {
  const text = `${notification?.title || ''} ${notification?.message || ''}`.toLowerCase()
  if (text.includes('từ chối')) {
    return { icon: 'error', className: 'error' }
  }

  if (text.includes('duyệt')) {
    return { icon: 'info', className: 'info' }
  }

  return { icon: 'campaign', className: 'campaign' }
}

export default function StudentDashboardPage({ navigate }) {
  const { accessToken } = useAuth()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [bookings, setBookings] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    let active = true

    async function load() {
      if (!accessToken) return

      setLoading(true)
      setError(null)

      try {
        const [bookingsRes, notificationsRes] = await Promise.all([
          getMyUpcomingBookings(accessToken),
          getMyNotifications(accessToken, 5),
        ])

        if (!active) return
        setBookings(Array.isArray(bookingsRes) ? bookingsRes : [])
        setNotifications(Array.isArray(notificationsRes) ? notificationsRes : [])
      } catch (e) {
        if (!active) return
        setError(e?.message || 'Có lỗi xảy ra. Vui lòng thử lại.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      active = false
    }
  }, [accessToken])

  const metric = useMemo(() => {
    const pendingCount = bookings.filter((b) => b?.status === 'PENDING').length
    const approvedCount = bookings.filter((b) => b?.status === 'APPROVED').length
    const upcomingCount = bookings.length
    const unreadCount = notifications.filter((n) => !n?.read).length

    return {
      pendingCount,
      approvedCount,
      upcomingCount,
      unreadCount,
    }
  }, [bookings, notifications])

  const upcomingRows = useMemo(() => {
    const sorted = [...bookings].sort((a, b) => {
      const da = a?.startTime ? new Date(a.startTime).getTime() : 0
      const db = b?.startTime ? new Date(b.startTime).getTime() : 0
      return da - db
    })

    return sorted.slice(0, 2)
  }, [bookings])

  const recentNotifications = useMemo(() => notifications.slice(0, 3), [notifications])

  function go(path) {
    if (!navigate) return
    navigate(path)
  }

  return (
    <section className="page-section" aria-labelledby="student-dashboard-title">
      <div className="u02-page-header">
        <div className="u02-page-header-text">
          <h1 id="student-dashboard-title">Tổng quan</h1>
          <p className="u02-page-subtitle">Quản lý lịch trình và phòng học của bạn.</p>
        </div>

        <div className="u02-primary-actions">
          <button type="button" className="u02-primary-button" onClick={() => go('/student/rooms')}>
            <span className="material-symbols-outlined" aria-hidden="true">
              search
            </span>
            Tìm phòng trống
          </button>
        </div>
      </div>

      <div className="u02-metrics-grid" aria-label="Tổng quan chỉ số">
        <div className="u02-metric-card">
          <div className="u02-metric-icon upcoming" aria-hidden="true">
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
              event_upcoming
            </span>
          </div>
          <div>
            <div className="u02-metric-label">Lịch sắp tới</div>
            <div className="u02-metric-value">{loading ? '—' : metric.upcomingCount}</div>
          </div>
        </div>

        <div className="u02-metric-card">
          <div className="u02-metric-icon pending" aria-hidden="true">
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
              pending_actions
            </span>
          </div>
          <div>
            <div className="u02-metric-label">Chờ duyệt</div>
            <div className="u02-metric-value">{loading ? '—' : metric.pendingCount}</div>
          </div>
        </div>

        <div className="u02-metric-card">
          <div className="u02-metric-icon approved" aria-hidden="true">
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
              check_circle
            </span>
          </div>
          <div>
            <div className="u02-metric-label">Đã duyệt</div>
            <div className="u02-metric-value">{loading ? '—' : metric.approvedCount}</div>
          </div>
        </div>

        <div className="u02-metric-card">
          <div className="u02-metric-icon notifications" aria-hidden="true">
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
              notifications_active
            </span>
          </div>
          <div>
            <div className="u02-metric-label">Thông báo mới</div>
            <div className="u02-metric-value">{loading ? '—' : metric.unreadCount}</div>
          </div>
        </div>
      </div>

      {error && <p className="u02-empty-text">{error}</p>}

      <div className="u02-dashboard-grid" aria-label="Nội dung dashboard">
        <div className="u02-main-column">
          <section className="u02-card" aria-labelledby="u02-upcoming-title">
            <div className="u02-card-header">
              <h2 id="u02-upcoming-title" className="u02-card-title">
                Lịch đặt sắp tới
              </h2>
              <button type="button" className="u02-link-button" onClick={() => go('/student/bookings')}>
                Xem tất cả
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>

            <div className="u02-section-body">
              {loading ? (
                <p className="u02-empty-text">Đang tải dữ liệu...</p>
              ) : bookings.length === 0 ? (
                <p className="u02-empty-text">
                  Bạn chưa có yêu cầu đặt phòng nào. Hãy tìm phòng để tạo yêu cầu đầu tiên.
                </p>
              ) : (
                <div className="u02-booking-list">
                  {upcomingRows.map((booking) => {
                    const badge = getBookingBadge(booking?.status)
                    const roomText = booking?.roomCode || booking?.room?.code || ''
                    const bookingIcon = getBookingIcon(booking)
                    return (
                      <div key={booking.id} className="u02-booking-row">
                        <div className="u02-booking-left">
                          <div className="u02-booking-icon" aria-hidden="true">
                            <span className="material-symbols-outlined">{bookingIcon}</span>
                          </div>

                          <div className="u02-booking-meta">
                            <div className="u02-booking-topline">
                              <span className="u02-booking-code">{booking.bookingCode}</span>
                              <span className={`u02-badge ${badge.className}`}>
                                {badge.icon && (
                                  <span className="material-symbols-outlined" aria-hidden="true">
                                    {badge.icon}
                                  </span>
                                )}
                                {badge.label}
                              </span>
                            </div>

                            <h3 className="u02-booking-title">{booking.title}</h3>

                            <div className="u02-booking-details">
                              <span>
                                <span className="material-symbols-outlined" aria-hidden="true">
                                  location_on
                                </span>
                                {roomText || '—'}
                              </span>
                              <span>
                                <span className="material-symbols-outlined" aria-hidden="true">
                                  calendar_today
                                </span>
                                {formatDateVi(booking.startTime)}
                              </span>
                              <span>
                                <span className="material-symbols-outlined" aria-hidden="true">
                                  schedule
                                </span>
                                {formatTimeRange(booking.startTime, booking.endTime)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button type="button" className="u02-row-action" onClick={() => go(`/student/bookings/${booking.id}`)}>
                          Xem chi tiết
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="u02-side-column">
          <section className="u02-card" aria-labelledby="u02-notifications-title">
            <div className="u02-card-header">
              <h2 id="u02-notifications-title" className="u02-card-title">
                Thông báo gần đây
              </h2>
            </div>

            <div className="u02-section-body u02-notification-body">
              {loading ? (
                <p className="u02-empty-text">Đang tải dữ liệu...</p>
              ) : recentNotifications.length === 0 ? (
                <p className="u02-empty-text">Bạn chưa có thông báo mới.</p>
              ) : (
                <ul className="u02-notification-list">
                  {recentNotifications.map((n) => {
                    const notificationMeta = getNotificationMeta(n)

                    return (
                      <li
                        key={n.id}
                        className="u02-notification-item"
                        role="button"
                        tabIndex={0}
                        onClick={() => go('/student/notifications')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') go('/student/notifications')
                        }}
                      >
                        <span className={`material-symbols-outlined u02-notification-icon ${notificationMeta.className}`} aria-hidden="true">
                          {notificationMeta.icon}
                        </span>
                        <div className="u02-notification-content">
                          <p className="u02-notification-title">{n.title}</p>
                          <p className="u02-notification-message">{n.message}</p>
                          <span className="u02-notification-time">{formatRelativeTime(n.createdAt)}</span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="u02-card u02-rules-card" aria-labelledby="u02-rules-title">
            <div className="u02-rules-header">
              <span className="material-symbols-outlined u02-rules-icon" aria-hidden="true">
                rule_folder
              </span>
              <h2 id="u02-rules-title" className="u02-rules-title">
                Lưu ý đặt phòng
              </h2>
            </div>

            <div className="u02-section-body u02-rules-body">
              <ul className="u02-rules-list">
                <li className="u02-rules-item">Vui lòng đặt phòng trước ít nhất 24 giờ.</li>
                <li className="u02-rules-item">Không thể đặt các phòng đang trong trạng thái bảo trì.</li>
                <li className="u02-rules-item">Thường xuyên theo dõi trạng thái duyệt trên hệ thống.</li>
                <li className="u02-rules-item">Bạn có thể hủy booking trước giờ bắt đầu nếu không sử dụng.</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
