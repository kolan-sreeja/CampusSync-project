import { useEffect, useMemo, useState } from 'react'
import { getAdminDashboard } from '../../api/adminBookings'
import { useAuth } from '../../auth/useAuth'
import '../../styles/admin-dashboard.css'

const EMPTY_DASHBOARD = {
  pendingBookingCount: 0,
  availableRoomCount: 0,
  maintenanceRoomCount: 0,
  todayApprovedBookingCount: 0,
  maintenanceRooms: [],
  conflictAlerts: [],
  latestPendingBookings: [],
  todayBookings: [],
}

function normalizeList(value) {
  return Array.isArray(value) ? value : []
}

function formatTimeVi(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function formatDateVi(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function formatTimeRange(startIso, endIso) {
  const start = formatTimeVi(startIso)
  const end = formatTimeVi(endIso)
  if (!start && !end) return '—'
  if (!start) return end
  if (!end) return start
  return `${start} - ${end}`
}

function isToday(isoString) {
  if (!isoString) return false
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return false
  const today = new Date()
  return date.toDateString() === today.toDateString()
}

function formatPendingTime(booking) {
  const time = formatTimeRange(booking.startTime, booking.endTime)
  if (isToday(booking.startTime)) return `${time}, Hôm nay`
  return `${time}, ${formatDateVi(booking.startTime) || '—'}`
}

function isCurrentBooking(booking) {
  const start = new Date(booking.startTime).getTime()
  const end = new Date(booking.endTime).getTime()
  const now = Date.now()
  return Number.isFinite(start) && Number.isFinite(end) && start <= now && now <= end
}

export default function AdminDashboardPage({ navigate }) {
  const { accessToken } = useAuth()
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      if (!accessToken) return

      setLoading(true)
      setError('')

      try {
        const payload = await getAdminDashboard(accessToken)
        if (!active) return
        setDashboard({
          ...EMPTY_DASHBOARD,
          ...payload,
          maintenanceRooms: normalizeList(payload?.maintenanceRooms),
          conflictAlerts: normalizeList(payload?.conflictAlerts),
          latestPendingBookings: normalizeList(payload?.latestPendingBookings),
          todayBookings: normalizeList(payload?.todayBookings),
        })
      } catch (loadError) {
        if (!active) return
        setDashboard(EMPTY_DASHBOARD)
        setError(loadError?.message || 'Không thể tải tổng quan quản trị.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [accessToken])

  const conflictRoomCodes = useMemo(() => {
    return new Set(dashboard.conflictAlerts.map((alert) => alert.roomCode).filter(Boolean))
  }, [dashboard.conflictAlerts])
  const latestPendingRows = useMemo(() => dashboard.latestPendingBookings.slice(0, 4), [dashboard.latestPendingBookings])
  const todayApprovedRows = useMemo(
    () => dashboard.todayBookings.filter((booking) => booking.status === 'APPROVED'),
    [dashboard.todayBookings],
  )

  function go(path) {
    if (navigate) navigate(path)
  }

  const primaryMaintenanceRoom = dashboard.maintenanceRooms[0]
  const primaryConflict = dashboard.conflictAlerts[0]

  return (
    <section className="a01-page" aria-labelledby="admin-dashboard-title">
      <div className="a01-page-heading">
        <div>
          <h1 id="admin-dashboard-title">Tổng quan quản trị</h1>
          <p>Cập nhật hoạt động hệ thống ngày hôm nay.</p>
        </div>

        <button className="a01-primary-button" onClick={() => go('/admin/approvals')} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            playlist_add_check
          </span>
          Xem hàng đợi duyệt
        </button>
      </div>

      {error && <p className="a01-error-message">{error}</p>}

      <div className="a01-metric-grid" aria-label="Chỉ số vận hành">
        <MetricCard
          accent="primary"
          backgroundIcon="hourglass_empty"
          icon="pending_actions"
          label="Chờ duyệt"
          value={loading ? '—' : dashboard.pendingBookingCount}
        />
        <MetricCard
          accent="secondary"
          backgroundIcon="check_circle"
          icon="task_alt"
          label="Đã duyệt hôm nay"
          value={loading ? '—' : dashboard.todayApprovedBookingCount}
        />
        <MetricCard
          accent="room"
          backgroundIcon="meeting_room"
          icon="sensor_door"
          label="Phòng có thể đặt"
          value={loading ? '—' : dashboard.availableRoomCount}
        />
        <MetricCard
          accent="error"
          backgroundIcon="build"
          icon="handyman"
          label="Phòng bảo trì"
          value={loading ? '—' : dashboard.maintenanceRoomCount}
        />
      </div>

      {(primaryMaintenanceRoom || primaryConflict) && (
        <div className="a01-alert-row" aria-label="Cảnh báo vận hành">
          {primaryMaintenanceRoom && (
            <div className="a01-alert error">
              <span className="material-symbols-outlined" aria-hidden="true">
                warning
              </span>
              <div>
                <h2>Phòng {primaryMaintenanceRoom.code} đang bảo trì</h2>
                <p>
                  {primaryMaintenanceRoom.expectedAvailableAt
                    ? `Dự kiến hoàn thành: ${formatTimeVi(primaryMaintenanceRoom.expectedAvailableAt)} hôm nay.`
                    : `${primaryMaintenanceRoom.name || 'Phòng này'} cần admin chú ý.`}
                </p>
              </div>
            </div>
          )}

          {primaryConflict && (
            <div className="a01-alert conflict">
              <span className="material-symbols-outlined" aria-hidden="true">
                error
              </span>
              <div>
                <h2>Xung đột lịch tại {primaryConflict.roomCode || 'phòng đang chờ duyệt'}</h2>
                <p>{primaryConflict.message || 'Phát hiện yêu cầu đặt phòng có khả năng trùng lịch.'}</p>
              </div>
              <button onClick={() => go('/admin/approvals')} type="button">
                Xử lý ngay
              </button>
            </div>
          )}
        </div>
      )}

      <div className="a01-main-grid">
        <section className="a01-panel a01-pending-panel" aria-labelledby="a01-pending-title">
          <div className="a01-panel-header">
            <h2 id="a01-pending-title">Yêu cầu chờ duyệt gần nhất</h2>
            <button className="a01-link-button" onClick={() => go('/admin/approvals')} type="button">
              Xem tất cả
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          <div className="a01-table-wrap">
            <table className="a01-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Người gửi</th>
                  <th>Phòng</th>
                  <th>Thời gian</th>
                  <th className="a01-action-cell">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {!loading &&
                  latestPendingRows.map((booking) => {
                    const hasConflict = conflictRoomCodes.has(booking.roomCode)

                    return (
                      <tr key={booking.id}>
                        <td className="a01-code-cell">{booking.bookingCode || '—'}</td>
                        <td>{booking.requesterName || '—'}</td>
                        <td>
                          <span className="a01-room-cell">
                            {booking.roomCode || '—'}
                            {hasConflict && <span>Xung đột</span>}
                          </span>
                        </td>
                        <td className="a01-muted-cell">{formatPendingTime(booking)}</td>
                        <td className="a01-action-cell">
                          <button onClick={() => go(`/admin/bookings/${booking.id}`)} title="Xem chi tiết" type="button">
                            <span className="material-symbols-outlined" aria-hidden="true">
                              visibility
                            </span>
                            <span className="sr-only">Xem chi tiết {booking.bookingCode}</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>

            {loading && <p className="a01-state-message">Đang tải tổng quan...</p>}
            {!loading && latestPendingRows.length === 0 && (
              <p className="a01-state-message">Không có yêu cầu chờ duyệt mới.</p>
            )}
          </div>
        </section>

        <section className="a01-panel" aria-labelledby="a01-today-title">
          <div className="a01-panel-header">
            <h2 id="a01-today-title">Lịch sử dụng hôm nay</h2>
            <span className="material-symbols-outlined" aria-hidden="true">
              today
            </span>
          </div>

          <div className="a01-timeline">
            {!loading &&
              todayApprovedRows.map((booking) => {
                const current = isCurrentBooking(booking)

                return (
                  <div className={current ? 'a01-timeline-item is-current' : 'a01-timeline-item'} key={booking.id}>
                    <span className="a01-timeline-dot" aria-hidden="true" />
                    <div className="a01-timeline-time">
                      {formatTimeRange(booking.startTime, booking.endTime)}
                      {current ? ' (Đang diễn ra)' : ''}
                    </div>
                    <div className="a01-timeline-card">
                      <strong>Phòng {booking.roomCode || '—'}</strong>
                      <p>{booking.title || booking.bookingCode || 'Booking đã duyệt'}</p>
                    </div>
                  </div>
                )
              })}

            {loading && <p className="a01-state-message">Đang tải lịch hôm nay...</p>}
            {!loading && todayApprovedRows.length === 0 && <p className="a01-state-message">Hôm nay chưa có lịch sử dụng.</p>}
          </div>
        </section>
      </div>
    </section>
  )
}

function MetricCard({ accent, backgroundIcon, icon, label, value }) {
  return (
    <div className={`a01-metric-card ${accent}`}>
      <span className="material-symbols-outlined a01-metric-bg" aria-hidden="true">
        {backgroundIcon}
      </span>
      <div className="a01-metric-title">
        <span className="a01-metric-icon">
          <span className="material-symbols-outlined" aria-hidden="true">
            {icon}
          </span>
        </span>
        <h2>{label}</h2>
      </div>
      <strong>{value}</strong>
    </div>
  )
}
