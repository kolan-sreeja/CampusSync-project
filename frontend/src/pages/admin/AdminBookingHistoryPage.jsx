import { useEffect, useMemo, useState } from 'react'
import { getAdminBookingHistory } from '../../api/adminBookings'
import { getAdminRooms } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import '../../styles/admin-booking-history.css'

const DEFAULT_FILTERS = {
  status: '',
  from: '',
  to: '',
  roomId: '',
  requesterKeyword: '',
  bookingFor: '',
}

const PAGE_SIZE = 4

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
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

function normalizeList(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

function getInitialFilters() {
  const query = new URLSearchParams(window.location.search)

  return {
    ...DEFAULT_FILTERS,
    status: query.get('status') || DEFAULT_FILTERS.status,
    from: query.get('from') || DEFAULT_FILTERS.from,
    to: query.get('to') || DEFAULT_FILTERS.to,
    roomId: query.get('roomId') || DEFAULT_FILTERS.roomId,
    requesterKeyword:
      query.get('requesterKeyword') || query.get('requester') || query.get('keyword') || DEFAULT_FILTERS.requesterKeyword,
    bookingFor: query.get('bookingFor') || DEFAULT_FILTERS.bookingFor,
  }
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

function getVisiblePages(totalPages, currentPage) {
  const safeTotal = Math.max(1, totalPages)
  const start = Math.max(1, Math.min(currentPage - 1, safeTotal - 2))
  const end = Math.min(safeTotal, start + 2)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

function downloadCsv(filename, rows) {
  const headers = [
    'Mã YC',
    'Người gửi',
    'Phòng',
    'Ngày sử dụng',
    'Khung giờ',
    'Trạng thái',
    'Người xử lý',
    'Lý do',
  ]

  const csvRows = rows.map((row) => {
    const statusMeta = getStatusMeta(row.status)
    return [
      row.bookingCode || '',
      row.requesterName || '',
      row.roomCode || '',
      formatDateVi(row.startTime),
      formatTimeRange(row.startTime, row.endTime),
      statusMeta.label,
      row.decidedByName || '',
      row.rejectionReason || '',
    ]
  })

  const csv = [headers, ...csvRows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function AdminBookingHistoryPage({ navigate }) {
  const { accessToken } = useAuth()
  const initialFilters = useMemo(() => getInitialFilters(), [])
  const [draftFilters, setDraftFilters] = useState(initialFilters)
  const [activeFilters, setActiveFilters] = useState(initialFilters)
  const [bookings, setBookings] = useState([])
  const [rooms, setRooms] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')

  useEffect(() => {
    let active = true

    async function loadRooms() {
      if (!accessToken) return

      try {
        const payload = await getAdminRooms(accessToken, { sort: 'code', sortDir: 'asc' })
        if (active) setRooms(normalizeList(payload))
      } catch {
        if (active) setRooms([])
      }
    }

    loadRooms()

    return () => {
      active = false
    }
  }, [accessToken])

  useEffect(() => {
    let active = true

    async function loadHistory() {
      if (!accessToken) return

      setLoading(true)
      setError('')

      try {
        const payload = await getAdminBookingHistory(accessToken, activeFilters)
        if (!active) return
        setBookings(normalizeList(payload))
      } catch (loadError) {
        if (!active) return
        setBookings([])
        setError(loadError?.message || 'Không thể tải lịch sử đặt phòng.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadHistory()

    return () => {
      active = false
    }
  }, [accessToken, activeFilters])

  const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const pageStart = bookings.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1
  const pageEnd = Math.min(safeCurrentPage * PAGE_SIZE, bookings.length)
  const visibleBookings = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE
    return bookings.slice(start, start + PAGE_SIZE)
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

  function handleSubmit(event) {
    event.preventDefault()
    applyFilters(draftFilters)
  }

  function handleRetry() {
    setActiveFilters({ ...activeFilters })
  }

  function exportCurrentList() {
    downloadCsv('bao-cao-lich-su-dat-phong.csv', bookings)
  }

  function goToDetail(booking) {
    if (navigate) navigate(`/admin/bookings/${booking.id}?from=history`)
  }

  return (
    <section className="a07-page" aria-labelledby="admin-booking-history-title">
      <h1 className="sr-only" id="admin-booking-history-title">
        Lịch sử đặt phòng
      </h1>

      <form className="a07-filter-card" onSubmit={handleSubmit} aria-label="Bộ lọc lịch sử đặt phòng">
        <div className="a07-filter-content">
          <div className="a07-filter-grid">
            <label className="a07-field" htmlFor="a07-from">
              <span>Từ ngày</span>
              <input
                id="a07-from"
                onChange={(event) => updateDraftFilter('from', event.target.value)}
                type="date"
                value={draftFilters.from}
              />
            </label>

            <label className="a07-field" htmlFor="a07-to">
              <span>Đến ngày</span>
              <input
                id="a07-to"
                onChange={(event) => updateDraftFilter('to', event.target.value)}
                type="date"
                value={draftFilters.to}
              />
            </label>

            <label className="a07-field" htmlFor="a07-status">
              <span>Trạng thái</span>
              <select
                id="a07-status"
                onChange={(event) => updateDraftFilter('status', event.target.value)}
                value={draftFilters.status}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="a07-field" htmlFor="a07-room">
              <span>Phòng</span>
              <select
                id="a07-room"
                onChange={(event) => updateDraftFilter('roomId', event.target.value)}
                value={draftFilters.roomId}
              >
                <option value="">Tất cả phòng</option>
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.code}
                  </option>
                ))}
              </select>
            </label>

            <button className="a07-filter-button" disabled={loading} type="submit">
              <span className="material-symbols-outlined" aria-hidden="true">
                filter_alt
              </span>
              Lọc
            </button>
          </div>

          <button className="a07-export-button" disabled={bookings.length === 0} onClick={exportCurrentList} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              download
            </span>
            Xuất báo cáo
          </button>
        </div>
        {filterError && <p className="a07-filter-error">{filterError}</p>}
      </form>

      <section className="a07-table-card" aria-labelledby="a07-table-title">
        <h2 className="sr-only" id="a07-table-title">
          Danh sách booking
        </h2>

        {error && <p className="a07-error-message">{error}</p>}

        {error && (
          <button className="a07-link-button" onClick={handleRetry} type="button">
            Thử lại
          </button>
        )}

        <div className="a07-table-wrap">
          <table className="a07-table">
            <thead>
              <tr>
                <th>Mã YC</th>
                <th>Người gửi</th>
                <th>Phòng</th>
                <th>Ngày sử dụng</th>
                <th>Khung giờ</th>
                <th>Trạng thái</th>
                <th>Người xử lý</th>
                <th>Lý do (Preview)</th>
                <th className="a07-action-cell">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                visibleBookings.map((booking) => {
                  const statusMeta = getStatusMeta(booking.status)

                  return (
                    <tr key={booking.id}>
                      <td className="a07-code-cell">{booking.bookingCode || '—'}</td>
                      <td>{booking.requesterName || '—'}</td>
                      <td>
                        <strong>{booking.roomCode || '—'}</strong>
                      </td>
                      <td>{formatDateVi(booking.startTime)}</td>
                      <td>{formatTimeRange(booking.startTime, booking.endTime)}</td>
                      <td>
                        <span className={`a07-status-badge ${statusMeta.className}`}>{statusMeta.label}</span>
                      </td>
                      <td>{booking.decidedByName || '—'}</td>
                      <td className="a07-reason-cell" title={booking.rejectionReason || ''}>
                        {booking.rejectionReason || '—'}
                      </td>
                      <td className="a07-action-cell">
                        <button
                          className="a07-detail-button"
                          onClick={() => goToDetail(booking)}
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

          {loading && <div className="a07-state-message">Đang tải lịch sử đặt phòng...</div>}
          {!loading && !error && bookings.length === 0 && (
            <div className="a07-state-message">
              <span className="material-symbols-outlined" aria-hidden="true">
                manage_search
              </span>
              <strong>Không tìm thấy booking phù hợp</strong>
              <p>Hãy đổi bộ lọc hoặc xóa bộ lọc để xem toàn bộ lịch sử.</p>
            </div>
          )}
        </div>

        <div className="a07-pagination">
          <span>
            {bookings.length === 0
              ? 'Hiển thị 0 kết quả'
              : `Hiển thị ${pageStart}-${pageEnd} trên ${bookings.length} kết quả`}
          </span>

          <div className="a07-page-actions" aria-label="Phân trang lịch sử đặt phòng">
            <button
              disabled={safeCurrentPage === 1 || loading}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
              <span className="sr-only">Trang trước</span>
            </button>
            {getVisiblePages(totalPages, safeCurrentPage).map((page) => (
              <button
                className={page === safeCurrentPage ? 'is-active' : undefined}
                disabled={loading}
                key={page}
                onClick={() => setCurrentPage(page)}
                type="button"
              >
                {page}
              </button>
            ))}
            <button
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
