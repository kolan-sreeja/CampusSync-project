import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  approveAdminBooking,
  getAdminBookingDetail,
  rejectAdminBooking,
} from '../../api/adminBookings'
import { useAuth } from '../../auth/useAuth'
import { Modal, useToast } from '../../components/common'
import '../../styles/admin-booking-detail.css'

const BOOKING_FOR_LABELS = {
  INDIVIDUAL: 'Cá nhân',
  STUDY_GROUP: 'Nhóm học tập',
  CLUB: 'Câu lạc bộ',
}

const ROOM_STATUS_LABELS = {
  AVAILABLE: 'Có thể sử dụng',
  MAINTENANCE: 'Đang bảo trì',
  INACTIVE: 'Ngưng sử dụng',
}

function statusLabel(status) {
  if (status === 'PENDING') return 'Chờ duyệt'
  if (status === 'APPROVED') return 'Đã duyệt'
  if (status === 'REJECTED') return 'Bị từ chối'
  if (status === 'CANCELLED') return 'Đã hủy'
  return status || 'Không xác định'
}

function formatDateVi(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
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

function formatTimeRange(startIso, endIso) {
  const start = formatTimeVi(startIso)
  const end = formatTimeVi(endIso)
  if (!start && !end) return '—'
  if (!start) return end
  if (!end) return start
  return `${start} - ${end}`
}

function requesterInitial(name) {
  const value = name?.trim()
  return value ? value.charAt(0).toUpperCase() : 'U'
}

export default function AdminBookingDetailPage({ navigate, routeParams }) {
  const { accessToken } = useAuth()
  const { showToast } = useToast()
  const bookingId = routeParams.bookingId

  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fromHistory = useMemo(() => new URLSearchParams(window.location.search).get('from') === 'history', [])
  const fromCalendar = useMemo(() => new URLSearchParams(window.location.search).get('from') === 'calendar', [])
  const calendarRoomId = useMemo(() => new URLSearchParams(window.location.search).get('roomId') || '', [])
  const backLabel = fromHistory ? 'Lịch sử đặt phòng' : fromCalendar ? 'Lịch phòng' : 'Chờ duyệt'

  const loadBooking = useCallback(async () => {
    if (!accessToken || !bookingId) return

    setLoading(true)
    setError('')

    try {
      const payload = await getAdminBookingDetail(accessToken, bookingId)
      setBooking(payload)
    } catch (loadError) {
      setBooking(null)
      setError(loadError?.message || 'Không thể tải chi tiết yêu cầu.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, bookingId])

  useEffect(() => {
    loadBooking()
  }, [loadBooking])

  const conflicts = useMemo(() => (Array.isArray(booking?.conflicts) ? booking.conflicts : []), [booking])
  const hasConflict = conflicts.length > 0
  const roomUnavailable = booking?.room?.status && booking.room.status !== 'AVAILABLE'
  const canApprove = booking?.status === 'PENDING' && !hasConflict && !roomUnavailable
  const canReject = booking?.status === 'PENDING'

  function goBack() {
    if (!navigate) return

    if (fromHistory) {
      navigate('/admin/history')
      return
    }

    if (fromCalendar) {
      navigate(calendarRoomId ? `/admin/room-calendar?roomId=${calendarRoomId}` : '/admin/room-calendar')
      return
    }

    navigate('/admin/approvals')
  }

  function goToRoomCalendar() {
    if (!navigate) return
    const roomId = booking?.room?.id
    navigate(roomId ? `/admin/room-calendar?roomId=${roomId}` : '/admin/room-calendar')
  }

  function closeModals() {
    if (submitting) return
    setApproveOpen(false)
    setRejectOpen(false)
    setRejectReason('')
    setActionError('')
  }

  async function handleApprove() {
    if (!accessToken || !booking?.id || !canApprove) return

    setSubmitting(true)
    setActionError('')

    try {
      await approveAdminBooking(accessToken, booking.id)
      await loadBooking()
      setApproveOpen(false)
      showToast({
        title: 'Đã duyệt booking',
        message: 'Yêu cầu đặt phòng đã được phê duyệt.',
        variant: 'success',
      })
    } catch (approveError) {
      setActionError(approveError?.message || 'Không thể duyệt booking.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReject() {
    if (!accessToken || !booking?.id || !canReject) return

    const reason = rejectReason.trim()
    if (!reason) {
      setActionError('Vui lòng nhập lý do từ chối.')
      return
    }

    setSubmitting(true)
    setActionError('')

    try {
      await rejectAdminBooking(accessToken, booking.id, reason)
      await loadBooking()
      setRejectOpen(false)
      showToast({
        title: 'Đã từ chối booking',
        message: 'Yêu cầu đặt phòng đã được từ chối và sinh viên sẽ nhận thông báo.',
        variant: 'success',
      })
    } catch (rejectError) {
      setActionError(rejectError?.message || 'Không thể từ chối booking.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="a03-state-message">Đang tải chi tiết yêu cầu...</p>
  }

  if (error || !booking) {
    return (
      <section className="a03-page" aria-labelledby="admin-booking-detail-title">
        <button className="a03-back-button" onClick={goBack} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_back
          </span>
          Quay lại {fromHistory ? 'lịch sử' : fromCalendar ? 'lịch phòng' : 'hàng đợi'}
        </button>
        <div className="a03-error-card">
          <h1 id="admin-booking-detail-title">Không thể tải yêu cầu</h1>
          <p>{error || 'Yêu cầu không tồn tại.'}</p>
          <button className="a03-primary-button" onClick={loadBooking} type="button">
            Thử lại
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="a03-page" aria-labelledby="admin-booking-detail-title">
      <nav className="a03-breadcrumb" aria-label="Đường dẫn">
        <button onClick={goBack} type="button">
          {backLabel}
        </button>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <span>{booking.bookingCode || 'Chi tiết yêu cầu'}</span>
      </nav>

      <div className="a03-header">
        <div>
          <h1 id="admin-booking-detail-title">
            Chi tiết yêu cầu
            <span className={`a03-status-badge ${booking.status?.toLowerCase() || 'unknown'}`}>
              {statusLabel(booking.status)}
            </span>
          </h1>
        </div>

        <div className="a03-header-actions">
          <button className="a03-outline-button" disabled={!canReject} onClick={() => setRejectOpen(true)} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
            Từ chối
          </button>
          <button className="a03-primary-button" disabled={!canApprove} onClick={() => setApproveOpen(true)} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              check
            </span>
            Duyệt yêu cầu
          </button>
        </div>
      </div>

      <div className="a03-layout">
        <div className="a03-left-column">
          <section className="a03-card">
            <h2>
              <span className="material-symbols-outlined" aria-hidden="true">
                person
              </span>
              Thông tin người mượn
            </h2>
            <div className="a03-requester-box">
              <div aria-hidden="true">{requesterInitial(booking.requester?.fullName)}</div>
              <p>
                <strong>{booking.requester?.fullName || '—'}</strong>
                <span>
                  Sinh viên - {booking.requester?.studentCode || 'Chưa có MSSV'} • {booking.requester?.email || 'Chưa có email'}
                </span>
              </p>
            </div>
          </section>

          <section className="a03-card">
            <h2>
              <span className="material-symbols-outlined" aria-hidden="true">
                info
              </span>
              Thông tin đăng ký
            </h2>
            <div className="a03-info-grid">
              <InfoItem label="Tiêu đề" value={booking.title} />
              <InfoItem label="Mã đặt phòng" value={booking.bookingCode} />
              <InfoItem icon="schedule" label="Thời gian" value={formatTimeRange(booking.startTime, booking.endTime)} />
              <InfoItem icon="event" label="Ngày" value={formatDateVi(booking.startTime)} />
              <InfoItem icon="groups" label="Số lượng người" value={booking.attendeeCount ? `${booking.attendeeCount} người` : '—'} />
              <InfoItem label="Loại booking" value={BOOKING_FOR_LABELS[booking.bookingFor] || booking.bookingFor} />
              <InfoItem label="Nhóm/Tổ chức" value={booking.groupName || 'Không áp dụng'} />
              <div className="a03-info-item span-2">
                <span>Mục đích sử dụng</span>
                <p className="a03-purpose">{booking.purpose || 'Chưa có mục đích sử dụng.'}</p>
              </div>
            </div>
          </section>

          <section className="a03-card">
            <h2>
              <span className="material-symbols-outlined" aria-hidden="true">
                meeting_room
              </span>
              Phòng yêu cầu
            </h2>
            <div className="a03-room-box">
              <div className="a03-room-code" aria-hidden="true">
                {booking.room?.code?.slice(0, 2) || 'P'}
              </div>
              <div>
                <strong>{booking.room?.name || booking.room?.code || '—'}</strong>
                <span>
                  Mã phòng: {booking.room?.code || '—'} • Sức chứa: {booking.room?.capacity || '—'} người •{' '}
                  {ROOM_STATUS_LABELS[booking.room?.status] || booking.room?.status || 'Chưa rõ'}
                </span>
              </div>
              <button className="a03-link-button" onClick={goToRoomCalendar} type="button">
                Xem lịch phòng
                <span className="material-symbols-outlined" aria-hidden="true">
                  open_in_new
                </span>
              </button>
            </div>
          </section>
        </div>

        <aside className="a03-right-column">
          {hasConflict && (
            <section className="a03-conflict-card">
              <div className="a03-conflict-header">
                <span className="material-symbols-outlined" aria-hidden="true">
                  warning
                </span>
                <div>
                  <h2>Xung đột lịch trình</h2>
                  <p>Không thể duyệt yêu cầu này do trùng thời gian với booking đã được phê duyệt.</p>
                </div>
              </div>
              <div className="a03-conflict-list">
                {conflicts.map((conflict) => (
                  <div key={conflict.bookingId} className="a03-conflict-item">
                    <strong>{formatTimeRange(conflict.startTime, conflict.endTime)} đã có booking được duyệt</strong>
                    <span>
                      Mã tham chiếu: BK-{conflict.bookingId} • {conflict.requesterName || 'Không rõ người đặt'} •{' '}
                      {statusLabel(conflict.status)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {roomUnavailable && (
            <section className="a03-warning-card">
              <span className="material-symbols-outlined" aria-hidden="true">
                build
              </span>
              <p>Phòng hiện đang bảo trì hoặc đã ngưng sử dụng.</p>
            </section>
          )}

          <section className="a03-card">
            <h2>
              <span className="material-symbols-outlined" aria-hidden="true">
                calendar_view_day
              </span>
              Lịch phòng {booking.room?.code || ''}
            </h2>
            <div className="a03-schedule-preview">
              {conflicts.length === 0 ? (
                <div className="a03-schedule-slot available">
                  <span>Có thể đặt</span>
                  <strong>{formatTimeRange(booking.startTime, booking.endTime)}</strong>
                </div>
              ) : (
                conflicts.map((conflict) => (
                  <div key={conflict.bookingId} className="a03-schedule-slot conflict">
                    <span>{formatTimeRange(conflict.startTime, conflict.endTime)} • Booking đã duyệt</span>
                    <strong>Trùng với yêu cầu hiện tại {booking.bookingCode}</strong>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>

      <Modal
        footer={
          <>
            <button className="a03-outline-button" disabled={submitting} onClick={closeModals} type="button">
              Hủy
            </button>
            <button className="a03-primary-button" disabled={submitting} onClick={handleApprove} type="button">
              {submitting ? 'Đang duyệt...' : 'Xác nhận duyệt'}
            </button>
          </>
        }
        isOpen={approveOpen}
        onClose={closeModals}
        title="Duyệt booking"
      >
        <div className="a03-modal-body">
          <p>Bạn chắc chắn muốn duyệt yêu cầu {booking.bookingCode}? Hệ thống sẽ kiểm tra conflict lại ở backend.</p>
          {actionError && <p className="a03-modal-error">{actionError}</p>}
        </div>
      </Modal>

      <Modal
        footer={
          <>
            <button className="a03-outline-button" disabled={submitting} onClick={closeModals} type="button">
              Hủy
            </button>
            <button className="a03-danger-button" disabled={submitting} onClick={handleReject} type="button">
              {submitting ? 'Đang từ chối...' : 'Xác nhận từ chối'}
            </button>
          </>
        }
        isOpen={rejectOpen}
        onClose={closeModals}
        title="Từ chối booking"
      >
        <div className="a03-modal-body">
          <label htmlFor="a03-reject-reason">
            <span>Lý do từ chối</span>
            <textarea
              id="a03-reject-reason"
              onChange={(event) => {
                setRejectReason(event.target.value)
                setActionError('')
              }}
              placeholder="Ví dụ: Phòng đã có lịch sử dụng cho hoạt động khác."
              rows={4}
              value={rejectReason}
            />
          </label>
          <p className="a03-modal-note">Hệ thống sẽ gửi thông báo kèm lý do này đến sinh viên.</p>
          {actionError && <p className="a03-modal-error">{actionError}</p>}
        </div>
      </Modal>
    </section>
  )
}

function InfoItem({ icon, label, value }) {
  return (
    <div className="a03-info-item">
      <span>{label}</span>
      <p>
        {icon && (
          <span className="material-symbols-outlined" aria-hidden="true">
            {icon}
          </span>
        )}
        {value || '—'}
      </p>
    </div>
  )
}
