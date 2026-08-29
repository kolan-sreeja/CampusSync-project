import { useEffect, useMemo, useState } from 'react'
import { getMyBookings } from '../../api/bookings'
import { useAuth } from '../../auth/useAuth'
import '../../styles/student-bookings.css'

const DEFAULT_FILTERS = {
  status: '',
  from: '',
  to: '',
  keyword: '',
}

const PAGE_SIZE = 4

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const STATUS_META = {
  PENDING: { label: 'Chờ duyệt', className: 'pending' },
  APPROVED: { label: 'Đã duyệt', className: 'approved' },
  REJECTED: { label: 'Bị từ chối', className: 'rejected' },
  CANCELLED: { label: 'Đã hủy', className: 'cancelled' },
}

const BOOKING_FOR_LABELS = {
  INDIVIDUAL: 'Cá nhân',
  STUDY_GROUP: 'Nhóm học tập',
  CLUB: 'Câu lạc bộ',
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

function getStatusMeta(status) {
  return STATUS_META[status] || { label: status || 'Không xác định', className: 'neutral' }
}

function validateFilters(filters) {
  if (filters.from && filters.to && filters.to < filters.from) {
    return 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'
  }

  return ''
}

function normalizeBookings(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

export default function StudentBookingsPage({ navigate }) {
  const { accessToken } = useAuth()
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS)
  const [activeFilters, setActiveFilters] = useState(DEFAULT_FILTERS)
  const [bookings, setBookings] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')

  useEffect(() => {
    let active = true

    async function loadBookings() {
      if (!accessToken) return

      setLoading(true)
      setError('')

      try {
        const payload = await getMyBookings(accessToken, activeFilters)
        if (!active) return
        setBookings(normalizeBookings(payload))
      } catch (loadError) {
        if (!active) return
        setBookings([])
        setError(loadError?.message || 'Không thể tải lịch đặt của bạn. Vui lòng thử lại.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadBookings()

    return () => {
      active = false
    }
  }, [accessToken, activeFilters])

  const summaryText = useMemo(() => {
    if (loading) return 'Đang tải dữ liệu...'
    if (bookings.length === 0) return 'Không có yêu cầu nào phù hợp.'
    return `Hiển thị ${bookings.length} yêu cầu đặt phòng`
  }, [bookings.length, loading])

  const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const pageStartIndex = bookings.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1
  const pageEndIndex = Math.min(safeCurrentPage * PAGE_SIZE, bookings.length)
  const visibleBookings = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE
    return bookings.slice(startIndex, startIndex + PAGE_SIZE)
  }, [bookings, safeCurrentPage])

  function updateDraftFilter(key, value) {
    setDraftFilters((current) => ({ ...current, [key]: value }))
    setFilterError('')
  }

  function applyFilters(nextFilters) {
    const nextError = validateFilters(nextFilters)
    setFilterError(nextError)
    if (nextError) return

    setDraftFilters(nextFilters)
    setActiveFilters(nextFilters)
    setCurrentPage(1)
  }

  function handleTabClick(status) {
    applyFilters({ ...draftFilters, status })
  }

  function handleSubmit(event) {
    event.preventDefault()
    applyFilters(draftFilters)
  }

  function handleReset() {
    setFilterError('')
    setDraftFilters(DEFAULT_FILTERS)
    setActiveFilters(DEFAULT_FILTERS)
    setCurrentPage(1)
  }

  function goToRooms() {
    if (navigate) navigate('/student/rooms')
  }

  function goToBookingDetail(bookingId) {
    if (navigate) navigate(`/student/bookings/${bookingId}`)
  }

  return (
    <section className="u06-page" aria-labelledby="student-bookings-title">
      <div className="u06-page-header">
        <div>
          <h1 id="student-bookings-title">Lịch đặt của tôi</h1>
          <p className="u06-page-subtitle">Theo dõi trạng thái các yêu cầu đặt phòng của bạn.</p>
        </div>

        <button className="u06-primary-button" onClick={goToRooms} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            add
          </span>
          Tìm phòng mới
        </button>
      </div>

      <form className="u06-filter-card" onSubmit={handleSubmit} aria-label="Bộ lọc lịch đặt">
        <div className="u06-tabs" role="tablist" aria-label="Lọc theo trạng thái">
          {STATUS_TABS.map((tab) => (
            <button
              aria-selected={draftFilters.status === tab.value}
              className={draftFilters.status === tab.value ? 'u06-tab is-active' : 'u06-tab'}
              key={tab.value || 'all'}
              onClick={() => handleTabClick(tab.value)}
              role="tab"
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="u06-filter-grid">
          <label className="u06-field" htmlFor="u06-from">
            <span>Từ ngày</span>
            <input
              id="u06-from"
              onChange={(event) => updateDraftFilter('from', event.target.value)}
              type="date"
              value={draftFilters.from}
            />
          </label>

          <label className="u06-field" htmlFor="u06-to">
            <span>Đến ngày</span>
            <input
              id="u06-to"
              onChange={(event) => updateDraftFilter('to', event.target.value)}
              type="date"
              value={draftFilters.to}
            />
          </label>

          <label className="u06-field u06-field-search" htmlFor="u06-keyword">
            <span>Tìm kiếm</span>
            <input
              id="u06-keyword"
              onChange={(event) => updateDraftFilter('keyword', event.target.value)}
              placeholder="Mã đặt / phòng / tiêu đề"
              type="search"
              value={draftFilters.keyword}
            />
          </label>
        </div>

        <div className="u06-filter-actions">
          {filterError && <p className="u06-filter-error">{filterError}</p>}
          <button className="u06-outline-button" onClick={handleReset} type="button">
            Xóa lọc
          </button>
          <button className="u06-primary-button" disabled={loading} type="submit">
            Lọc lịch đặt
          </button>
        </div>
      </form>

      <section className="u06-table-card" aria-labelledby="u06-table-title">
        <div className="u06-table-header">
          <div>
            <h2 id="u06-table-title">Danh sách booking</h2>
            <p>{summaryText}</p>
          </div>
          {error && (
            <button className="u06-link-button" onClick={() => setActiveFilters({ ...activeFilters })} type="button">
              Thử lại
            </button>
          )}
        </div>

        {error && <p className="u06-error-message">{error}</p>}

        <div className="u06-table-wrap">
          <table className="u06-table">
            <thead>
              <tr>
                <th>Mã đặt</th>
                <th>Tiêu đề</th>
                <th>Phòng</th>
                <th>Thời gian</th>
                <th>Loại</th>
                <th>Số người</th>
                <th>Trạng thái</th>
                <th className="u06-table-action">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                visibleBookings.map((booking) => {
                  const statusMeta = getStatusMeta(booking.status)
                  return (
                    <tr key={booking.id}>
                      <td className="u06-code-cell">{booking.bookingCode || '—'}</td>
                      <td>{booking.title || '—'}</td>
                      <td>
                        <div className="u06-room-cell">
                          <strong>{booking.roomCode || booking.room?.code || '—'}</strong>
                          <span>{booking.roomName || booking.room?.name || 'Chưa có tên phòng'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="u06-time-cell">
                          <span>
                            <span className="material-symbols-outlined" aria-hidden="true">
                              event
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
                      </td>
                      <td>{BOOKING_FOR_LABELS[booking.bookingFor] || booking.bookingFor || '—'}</td>
                      <td>{booking.attendeeCount ?? '—'}</td>
                      <td>
                        <span className={`u06-status-badge ${statusMeta.className}`}>{statusMeta.label}</span>
                      </td>
                      <td className="u06-table-action">
                        <button
                          className="u06-icon-button"
                          onClick={() => goToBookingDetail(booking.id)}
                          title="Xem chi tiết"
                          type="button"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            visibility
                          </span>
                          <span className="sr-only">Xem chi tiết booking {booking.bookingCode}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>

          {loading && <div className="u06-table-empty">Đang tải lịch đặt...</div>}
          {!loading && !error && bookings.length === 0 && (
            <div className="u06-table-empty">
              <span className="material-symbols-outlined" aria-hidden="true">
                event_busy
              </span>
              <strong>Không tìm thấy lịch đặt phù hợp</strong>
              <p>Hãy đổi bộ lọc hoặc tìm phòng mới để tạo yêu cầu đặt phòng.</p>
            </div>
          )}
        </div>

        <div className="u06-pagination">
          <span>
            {bookings.length === 0
              ? 'Hiển thị 0 yêu cầu'
              : `Hiển thị ${pageStartIndex}-${pageEndIndex} của ${bookings.length} yêu cầu`}
          </span>

          <div className="u06-pagination-actions" aria-label="Phân trang lịch đặt">
            <button
              className="u06-page-button"
              disabled={safeCurrentPage === 1 || loading}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
              <span className="sr-only">Trang trước</span>
            </button>

            <span className="u06-page-current">{safeCurrentPage}</span>

            <button
              className="u06-page-button"
              disabled={safeCurrentPage === totalPages || loading}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
              <span className="sr-only">Trang sau</span>
            </button>
          </div>
        </div>
      </section>
    </section>
  )
}
