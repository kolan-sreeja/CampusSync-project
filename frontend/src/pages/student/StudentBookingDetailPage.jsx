import { useCallback, useEffect, useMemo, useState } from 'react'
import { cancelBooking, getBookingDetail } from '../../api/bookings'
import { getRoomDetail } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import { Modal, useToast } from '../../components/common'
import '../../styles/student-booking-detail.css'

const STATUS_META = {
  PENDING: { label: 'Chờ duyệt', className: 'pending', icon: 'pending_actions' },
  APPROVED: { label: 'Đã duyệt', className: 'approved', icon: 'check_circle' },
  REJECTED: { label: 'Bị từ chối', className: 'rejected', icon: 'cancel' },
  CANCELLED: { label: 'Đã hủy', className: 'cancelled', icon: 'event_busy' },
}

const BOOKING_FOR_LABELS = {
  INDIVIDUAL: 'Cá nhân',
  STUDY_GROUP: 'Nhóm học tập',
  CLUB: 'Câu lạc bộ',
}

const DEFAULT_CANCEL_REASON = 'Sinh viên hủy booking.'

function getStatusMeta(status) {
  return STATUS_META[status] || { label: status || 'Không xác định', className: 'neutral', icon: 'info' }
}

function formatDateVi(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function formatShortDateTimeVi(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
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

function toDateInputValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTimeRange(startIso, endIso) {
  const start = formatTimeVi(startIso)
  const end = formatTimeVi(endIso)
  if (!start && !end) return '—'
  if (!start) return end
  if (!end) return start
  return `${start} - ${end}`
}

function formatDuration(startIso, endIso) {
  if (!startIso || !endIso) return ''

  const start = new Date(startIso)
  const end = new Date(endIso)
  const diffMinutes = Math.round((end.getTime() - start.getTime()) / 60000)
  if (!Number.isFinite(diffMinutes) || diffMinutes <= 0) return ''

  const hours = Math.floor(diffMinutes / 60)
  const minutes = diffMinutes % 60
  if (hours > 0 && minutes > 0) return ` (${hours} giờ ${minutes} phút)`
  if (hours > 0) return ` (${hours} giờ)`
  return ` (${minutes} phút)`
}

function getHistoryLabel(status) {
  if (status === 'PENDING') return 'Tạo yêu cầu'
  if (status === 'APPROVED') return 'Đã duyệt'
  if (status === 'REJECTED') return 'Bị từ chối'
  if (status === 'CANCELLED') return 'Đã hủy'
  return status || 'Cập nhật trạng thái'
}

function getLatestReason(booking, status) {
  if (status === 'REJECTED' && booking?.rejectionReason) return booking.rejectionReason
  if (status === 'CANCELLED' && booking?.cancellationReason) return booking.cancellationReason

  return booking?.history?.findLast?.((item) => item.toStatus === status && item.reason)?.reason || ''
}

function canCancelBooking(booking) {
  if (!booking || !['PENDING', 'APPROVED'].includes(booking.status)) return false
  if (!booking.startTime) return false
  return new Date(booking.startTime).getTime() > Date.now()
}

export default function StudentBookingDetailPage({ navigate, routeParams }) {
  const { accessToken, user } = useAuth()
  const { showToast } = useToast()
  const bookingId = routeParams.bookingId

  const [booking, setBooking] = useState(null)
  const [roomDetail, setRoomDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelModalOpen, setCancelModalOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const loadBooking = useCallback(async () => {
    if (!accessToken || !bookingId) return

    setLoading(true)
    setError('')

    try {
      const payload = await getBookingDetail(accessToken, bookingId)
      setBooking(payload)

      if (payload?.room?.id) {
        const roomPayload = await getRoomDetail(accessToken, payload.room.id)
        setRoomDetail(roomPayload)
      } else {
        setRoomDetail(null)
      }
    } catch (loadError) {
      setBooking(null)
      setRoomDetail(null)
      setError(loadError?.message || 'Không thể tải chi tiết booking.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, bookingId])

  useEffect(() => {
    loadBooking()
  }, [loadBooking])

  const statusMeta = useMemo(() => getStatusMeta(booking?.status), [booking?.status])
  const displayRoom = roomDetail || booking?.room || {}
  const canCancel = useMemo(() => canCancelBooking(booking), [booking])
  const terminalReason = useMemo(() => getLatestReason(booking, booking?.status), [booking])
  const historyItems = useMemo(() => {
    if (Array.isArray(booking?.history) && booking.history.length > 0) return booking.history
    if (!booking?.status) return []
    return [{ fromStatus: null, toStatus: booking.status, reason: terminalReason, createdAt: booking.startTime }]
  }, [booking, terminalReason])

  function goBack() {
    if (navigate) navigate('/student/bookings')
  }

  function goToRooms() {
    if (navigate) navigate('/student/rooms')
  }

  function goToSimilarBooking() {
    if (!navigate || !displayRoom?.id) return

    const query = new URLSearchParams({
      roomId: String(displayRoom.id),
      date: toDateInputValue(booking.startTime),
      startTime: formatTimeVi(booking.startTime),
      endTime: formatTimeVi(booking.endTime),
    })

    navigate(`/student/bookings/new?${query.toString()}`)
  }

  function openCancelModal() {
    setCancelError('')
    setCancelReason('')
    setCancelModalOpen(true)
  }

  function closeCancelModal() {
    if (cancelling) return
    setCancelModalOpen(false)
    setCancelError('')
  }

  async function handleCancelBooking() {
    if (!accessToken || !booking?.id) return

    setCancelling(true)
    setCancelError('')

    try {
      const reason = cancelReason.trim() || DEFAULT_CANCEL_REASON
      await cancelBooking(accessToken, booking.id, reason)
      await loadBooking()
      setCancelModalOpen(false)
      showToast({
        title: 'Đã hủy booking',
        message: 'Yêu cầu đặt phòng đã được chuyển sang trạng thái Đã hủy.',
        variant: 'success',
      })
    } catch (cancelLoadError) {
      setCancelError(cancelLoadError?.message || 'Không thể hủy booking. Vui lòng thử lại.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <section className="u07-page" aria-labelledby="student-booking-detail-title">
        <p className="u07-state-message">Đang tải chi tiết booking...</p>
      </section>
    )
  }

  if (error || !booking) {
    return (
      <section className="u07-page" aria-labelledby="student-booking-detail-title">
        <button className="u07-back-button" onClick={goBack} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_back
          </span>
          Quay lại
        </button>
        <div className="u07-error-card">
          <h1 id="student-booking-detail-title">Không thể tải booking</h1>
          <p>{error || 'Booking không tồn tại hoặc bạn không có quyền xem.'}</p>
          <button className="u07-primary-button" onClick={loadBooking} type="button">
            Thử lại
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="u07-page" aria-labelledby="student-booking-detail-title">
      <nav className="u07-breadcrumb" aria-label="Đường dẫn">
        <button type="button" onClick={goBack}>
          Lịch đặt của tôi
        </button>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <span>{booking.bookingCode || 'Chi tiết booking'}</span>
      </nav>

      <div className="u07-page-header">
        <div className="u07-title-wrap">
          <h1 id="student-booking-detail-title">Chi tiết yêu cầu đặt phòng</h1>
          <span className={`u07-status-badge ${statusMeta.className}`}>
            <span className="material-symbols-outlined" aria-hidden="true">
              {statusMeta.icon}
            </span>
            {statusMeta.label}
          </span>
        </div>

        <button className="u07-outline-button" onClick={goBack} type="button">
          Quay lại
        </button>
      </div>

      {terminalReason && ['REJECTED', 'CANCELLED'].includes(booking.status) && (
        <div className={`u07-alert ${booking.status === 'REJECTED' ? 'rejected' : 'cancelled'}`}>
          <span className="material-symbols-outlined" aria-hidden="true">
            {booking.status === 'REJECTED' ? 'error' : 'event_busy'}
          </span>
          <div>
            <p>{booking.status === 'REJECTED' ? 'Lý do từ chối' : 'Lý do hủy'}</p>
            <span>{terminalReason}</span>
          </div>
        </div>
      )}

      <div className="u07-layout-grid">
        <div className="u07-main-column">
          <section className="u07-card" aria-labelledby="u07-info-title">
            <h2 id="u07-info-title">
              <span className="material-symbols-outlined" aria-hidden="true">
                receipt_long
              </span>
              Thông tin đăng ký
            </h2>

            <div className="u07-info-grid">
              <InfoItem label="Mã booking" value={booking.bookingCode} />
              <InfoItem label="Tiêu đề" value={booking.title} />
              <InfoItem label="Phòng" value={displayRoom.code || booking.roomCode} strong />
              <InfoItem label="Ngày đăng ký" value={formatDateVi(booking.startTime)} />
              <InfoItem
                label="Thời gian"
                value={`${formatTimeRange(booking.startTime, booking.endTime)}${formatDuration(
                  booking.startTime,
                  booking.endTime,
                )}`}
              />
              <InfoItem label="Loại đặt phòng" value={BOOKING_FOR_LABELS[booking.bookingFor] || booking.bookingFor} />
              <InfoItem label="Nhóm/Tổ chức" value={booking.groupName || 'Không áp dụng'} />
              <InfoItem label="Số lượng người" value={booking.attendeeCount ? `${booking.attendeeCount} người` : '—'} />

              <div className="u07-info-item span-2">
                <span>Người tạo yêu cầu</span>
                <div className="u07-requester">
                  <div aria-hidden="true">{user?.fullName?.charAt(0)?.toUpperCase() || 'U'}</div>
                  <p>
                    <strong>{user?.fullName || 'Bạn'}</strong>
                    <small>{user?.email || 'Sinh viên đăng nhập'}</small>
                  </p>
                </div>
              </div>

              <div className="u07-info-item span-2">
                <span>Mục đích sử dụng</span>
                <p className="u07-purpose">{booking.purpose || 'Chưa có mô tả mục đích.'}</p>
              </div>
            </div>
          </section>

          <section className="u07-card" aria-labelledby="u07-room-title">
            <h2 id="u07-room-title">
              <span className="material-symbols-outlined" aria-hidden="true">
                door_open
              </span>
              Thông tin phòng {displayRoom.code || ''}
            </h2>

            <div className="u07-room-summary">
              <div className="u07-room-icon" aria-hidden="true">
                <span className="material-symbols-outlined">meeting_room</span>
              </div>
              <div className="u07-room-details">
                <RoomInfoItem
                  icon="group"
                  label="Sức chứa"
                  value={displayRoom.capacity ? `${displayRoom.capacity} người` : '—'}
                />
                <RoomInfoItem label="Vị trí" value={displayRoom.location || 'Chưa cập nhật'} />
                <div className="u07-room-equipment">
                  <span>Trang thiết bị</span>
                  <div>
                    {(displayRoom.equipment || 'Chưa cập nhật')
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean)
                      .map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="u07-side-column" aria-label="Thao tác và trạng thái">
          <section className="u07-card u07-actions-card">
            <h2>Thao tác</h2>
            <div className="u07-actions">
              {canCancel ? (
                <button className="u07-danger-button" onClick={openCancelModal} type="button">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    cancel
                  </span>
                  Hủy booking
                </button>
              ) : ['REJECTED', 'CANCELLED'].includes(booking.status) ? (
                <>
                  <button className="u07-primary-button" onClick={goToRooms} type="button">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add_circle
                    </span>
                    Đặt phòng khác
                  </button>
                  <button
                    className="u07-outline-button full"
                    disabled={!displayRoom.id}
                    onClick={goToSimilarBooking}
                    type="button"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      content_copy
                    </span>
                    Tạo yêu cầu tương tự
                  </button>
                </>
              ) : (
                <p className="u07-action-note">Booking hiện không có thao tác khả dụng.</p>
              )}
            </div>
          </section>

          <section className="u07-card">
            <h2>Trạng thái phê duyệt</h2>
            <ol className="u07-timeline">
              {historyItems.map((item, index) => {
                const itemMeta = getStatusMeta(item.toStatus)
                return (
                  <li key={`${item.toStatus || 'status'}-${item.createdAt || index}`} className={itemMeta.className}>
                    <span className="u07-timeline-dot" aria-hidden="true" />
                    <p>{getHistoryLabel(item.toStatus)}</p>
                    <time>{formatShortDateTimeVi(item.createdAt)}</time>
                    {item.reason && <small>{item.reason}</small>}
                  </li>
                )
              })}
            </ol>
          </section>
        </aside>
      </div>

      <Modal
        footer={
          <>
            <button className="u07-outline-button" disabled={cancelling} onClick={closeCancelModal} type="button">
              Không hủy
            </button>
            <button className="u07-danger-button" disabled={cancelling} onClick={handleCancelBooking} type="button">
              {cancelling ? 'Đang hủy...' : 'Xác nhận hủy'}
            </button>
          </>
        }
        isOpen={cancelModalOpen}
        onClose={closeCancelModal}
        title="Xác nhận hủy booking"
      >
        <div className="u07-cancel-modal">
          <p>Booking sau khi hủy sẽ chuyển sang trạng thái Đã hủy và vẫn được lưu trong lịch sử.</p>
          <label htmlFor="u07-cancel-reason">
            <span>Lý do hủy</span>
            <textarea
              id="u07-cancel-reason"
              onChange={(event) => {
                setCancelReason(event.target.value)
                setCancelError('')
              }}
              placeholder="Ví dụ: Nhóm đổi lịch học."
              rows={4}
              value={cancelReason}
            />
            <small>Không bắt buộc. Nếu để trống, hệ thống sẽ ghi nhận lý do hủy mặc định.</small>
          </label>
          {cancelError && <p className="u07-modal-error">{cancelError}</p>}
        </div>
      </Modal>
    </section>
  )
}

function InfoItem({ label, strong = false, value }) {
  return (
    <div className="u07-info-item">
      <span>{label}</span>
      <p className={strong ? 'strong' : undefined}>{value || '—'}</p>
    </div>
  )
}

function RoomInfoItem({ icon, label, value }) {
  return (
    <div className="u07-room-info-item">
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
