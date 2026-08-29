import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../api/notifications'
import { useAuth } from '../../auth/useAuth'
import { useToast } from '../../components/common'
import '../../styles/student-notifications.css'

function normalizeNotifications(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

function notificationMeta(notification) {
  const text = `${notification?.title || ''} ${notification?.message || ''}`.toLowerCase()

  if (text.includes('duyệt') && !text.includes('từ chối')) {
    return { className: 'approved', icon: 'check_circle' }
  }

  if (text.includes('từ chối') || text.includes('reject')) {
    return { className: 'rejected', icon: 'cancel' }
  }

  if (text.includes('nhắc') || text.includes('sắp diễn ra')) {
    return { className: 'reminder', icon: 'schedule' }
  }

  return { className: 'info', icon: 'info' }
}

function formatRelativeTime(isoString) {
  if (!isoString) return ''

  const created = new Date(isoString)
  if (Number.isNaN(created.getTime())) return ''

  const diffMs = Date.now() - created.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)
  if (diffMinutes < 1) return 'Vừa xong'
  if (diffMinutes < 60) return `${diffMinutes} phút trước`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} giờ trước`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(created)
}

export default function StudentNotificationsPage({ navigate }) {
  const { accessToken } = useAuth()
  const { showToast } = useToast()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)

  const loadNotifications = useCallback(async () => {
    if (!accessToken) return

    setLoading(true)
    setError('')

    try {
      const payload = await getMyNotifications(accessToken)
      setNotifications(normalizeNotifications(payload))
    } catch (loadError) {
      setNotifications([])
      setError(loadError?.message || 'Không thể tải thông báo. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification?.read).length,
    [notifications],
  )

  async function markRead(notification) {
    if (!accessToken || !notification?.id || notification.read) return

    setUpdatingId(notification.id)

    try {
      await markNotificationAsRead(accessToken, notification.id)
      setNotifications((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
      )
    } catch (markError) {
      showToast({
        title: 'Không thể cập nhật thông báo',
        message: markError?.message || 'Vui lòng thử lại.',
        variant: 'danger',
      })
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleMarkAllRead() {
    if (!accessToken || unreadCount === 0) return

    setMarkingAll(true)

    try {
      await markAllNotificationsAsRead(accessToken)
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
      showToast({
        title: 'Đã đánh dấu tất cả',
        message: 'Tất cả thông báo đã được chuyển sang trạng thái đã đọc.',
        variant: 'success',
      })
    } catch (markError) {
      showToast({
        title: 'Không thể đánh dấu tất cả',
        message: markError?.message || 'Vui lòng thử lại.',
        variant: 'danger',
      })
    } finally {
      setMarkingAll(false)
    }
  }

  async function goToBooking(notification) {
    await markRead(notification)
    if (navigate && notification?.bookingId) {
      navigate(`/student/bookings/${notification.bookingId}`)
    }
  }

  return (
    <section className="u08-page" aria-labelledby="student-notifications-title">
      <div className="u08-page-header">
        <div>
          <h1 id="student-notifications-title">Thông báo</h1>
          <p>Theo dõi cập nhật về booking, lịch sử dụng phòng và quy định mới.</p>
        </div>
      </div>

      <div className="u08-list-header">
        <div>
          <h2>Thông báo gần đây</h2>
          <p>{loading ? 'Đang tải...' : `${unreadCount} thông báo chưa đọc`}</p>
        </div>
        <button
          className="u08-mark-all-button"
          disabled={loading || markingAll || unreadCount === 0}
          onClick={handleMarkAllRead}
          type="button"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            done_all
          </span>
          {markingAll ? 'Đang cập nhật...' : 'Đánh dấu tất cả đã đọc'}
        </button>
      </div>

      <section className="u08-list-card" aria-label="Danh sách thông báo">
        {loading && <p className="u08-state-message">Đang tải thông báo...</p>}

        {!loading && error && (
          <div className="u08-error-card">
            <p>{error}</p>
            <button className="u08-outline-button" onClick={loadNotifications} type="button">
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="u08-empty-state">
            <span className="material-symbols-outlined" aria-hidden="true">
              notifications_off
            </span>
            <strong>Chưa có thông báo</strong>
            <p>Các cập nhật liên quan đến booking của bạn sẽ xuất hiện tại đây.</p>
          </div>
        )}

        {!loading &&
          !error &&
          notifications.map((notification) => {
            const meta = notificationMeta(notification)
            const isUpdating = updatingId === notification.id

            return (
              <article
                className={notification.read ? 'u08-notification-item is-read' : 'u08-notification-item is-unread'}
                key={notification.id}
              >
                <div className="u08-notification-main">
                  <div className={`u08-notification-icon ${meta.className}`} aria-hidden="true">
                    <span className="material-symbols-outlined">{meta.icon}</span>
                  </div>

                  <div className="u08-notification-content">
                    <h3>
                      {notification.title || 'Thông báo'}
                      {!notification.read && <span aria-label="Chưa đọc" />}
                    </h3>
                    <p>{notification.message || 'Không có nội dung thông báo.'}</p>
                    <time>{formatRelativeTime(notification.createdAt)}</time>
                  </div>
                </div>

                <div className="u08-notification-actions">
                  {!notification.read && (
                    <button
                      className="u08-link-button"
                      disabled={isUpdating}
                      onClick={() => markRead(notification)}
                      type="button"
                    >
                      {isUpdating ? 'Đang đọc...' : 'Đánh dấu đã đọc'}
                    </button>
                  )}

                  {notification.bookingId && (
                    <button
                      className="u08-outline-button"
                      disabled={isUpdating}
                      onClick={() => goToBooking(notification)}
                      type="button"
                    >
                      Xem booking
                    </button>
                  )}
                </div>
              </article>
            )
          })}
      </section>
    </section>
  )
}
