import { useCallback, useEffect, useMemo, useState } from 'react'
import { getPendingBookings } from '../../api/adminBookings'
import { getAdminRooms } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import '../../styles/admin-approval-queue.css'

const DEFAULT_FILTERS = {
  fromDate: '',
  toDate: '',
  roomId: '',
  conflictStatus: '',
}

const PAGE_SIZE = 10

const BOOKING_FOR_LABELS = {
  INDIVIDUAL: 'Cá nhân',
  STUDY_GROUP: 'Nhóm học tập',
  CLUB: 'Câu lạc bộ',
}

function normalizeList(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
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

function getInitial(name) {
  const trimmedName = name?.trim()
  return trimmedName ? trimmedName.charAt(0).toUpperCase() : 'U'
}

function toDateKey(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function matchesDateRange(booking, filters) {
  const bookingDate = toDateKey(booking.startTime)
  if (!bookingDate) return true
  if (filters.fromDate && bookingDate < filters.fromDate) return false
  if (filters.toDate && bookingDate > filters.toDate) return false
  return true
}

function downloadCsv(filename, rows) {
  const headers = [
    'Mã booking',
    'Người đặt',
    'Mã sinh viên',
    'Phòng',
    'Tiêu đề',
    'Ngày',
    'Khung giờ',
    'Số người',
    'Loại booking',
    'Có conflict',
  ]

  const csvRows = rows.map((row) => [
    row.bookingCode || '',
    row.requesterName || '',
    row.studentCode || '',
    row.roomCode || '',
    row.title || '',
    formatDateVi(row.startTime),
    formatTimeRange(row.startTime, row.endTime),
    row.attendeeCount ?? '',
    BOOKING_FOR_LABELS[row.bookingFor] || row.bookingFor || '',
    row.hasConflict ? 'Có' : 'Không',
  ])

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

function getVisiblePages(totalPages, currentPage) {
  const safeTotal = Math.max(1, totalPages)
  const start = Math.max(1, Math.min(currentPage - 1, safeTotal - 2))
  const end = Math.min(safeTotal, start + 2)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

export default function AdminApprovalQueuePage({ navigate }) {
  const { accessToken } = useAuth()
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS)
  const [bookings, setBookings] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const loadQueue = useCallback(
    async (filters) => {
      if (!accessToken) return

      setLoading(true)
      setError('')

      try {
        const payload = await getPendingBookings(accessToken, {
          roomId: filters.roomId,
          hasConflict:
            filters.conflictStatus === 'conflict' ? true : filters.conflictStatus === 'none' ? false : '',
        })
        setBookings(normalizeList(payload).filter((booking) => matchesDateRange(booking, filters)))
        setCurrentPage(1)
      } catch (loadError) {
        setBookings([])
        setError(loadError?.message || 'Không thể tải hàng đợi duyệt.')
      } finally {
        setLoading(false)
      }
    },
    [accessToken],
  )

  useEffect(() => {
    if (!accessToken) return

    let active = true

    async function loadFilterData() {
      try {
        const roomsPayload = await getAdminRooms(accessToken, { sort: 'code', sortDir: 'asc' })

        if (!active) return
        setRooms(normalizeList(roomsPayload))
      } catch {
        if (!active) return
        setRooms([])
      }
    }

    loadFilterData()
    loadQueue(DEFAULT_FILTERS)

    return () => {
      active = false
    }
  }, [accessToken, loadQueue])

  const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const visibleBookings = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE
    return bookings.slice(start, start + PAGE_SIZE)
  }, [bookings, safeCurrentPage])
  const pageStart = bookings.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1
  const pageEnd = Math.min(safeCurrentPage * PAGE_SIZE, bookings.length)

  function updateDraftFilter(key, value) {
    setDraftFilters((current) => ({ ...current, [key]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    loadQueue(draftFilters)
  }

  function handleReset() {
    setDraftFilters(DEFAULT_FILTERS)
    loadQueue(DEFAULT_FILTERS)
  }

  function exportCurrentList() {
    downloadCsv('hang-doi-duyet.csv', bookings)
  }

  function goToDetail(booking) {
    if (navigate) navigate(`/admin/bookings/${booking.id}`)
  }

  return (
    <section className="a02-page" aria-labelledby="admin-approval-queue-title">
      <div className="a02-heading-row">
        <div>
          <h1 id="admin-approval-queue-title">Hàng đợi duyệt</h1>
          <p>Quản lý và xét duyệt các yêu cầu đặt phòng đang chờ.</p>
        </div>

        <button className="a02-export-button" disabled={bookings.length === 0} onClick={exportCurrentList} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            download
          </span>
          Xuất báo cáo
        </button>
      </div>

      <form className="a02-filter-card" onSubmit={handleSubmit} aria-label="Bộ lọc hàng đợi duyệt">
        <div className="a02-filter-grid">
          <label className="a02-field" htmlFor="a02-from-date">
            <span>Từ ngày</span>
            <input
              id="a02-from-date"
              onChange={(event) => updateDraftFilter('fromDate', event.target.value)}
              type="date"
              value={draftFilters.fromDate}
            />
          </label>

          <label className="a02-field" htmlFor="a02-to-date">
            <span>Đến ngày</span>
            <input
              id="a02-to-date"
              onChange={(event) => updateDraftFilter('toDate', event.target.value)}
              type="date"
              value={draftFilters.toDate}
            />
          </label>

          <label className="a02-field" htmlFor="a02-room">
            <span>Phòng</span>
            <select
              id="a02-room"
              onChange={(event) => updateDraftFilter('roomId', event.target.value)}
              value={draftFilters.roomId}
            >
              <option value="">Tất cả phòng</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.code} - {room.name}
                </option>
              ))}
            </select>
          </label>

          <label className="a02-field" htmlFor="a02-conflict">
            <span>Trạng thái conflict</span>
            <select
              id="a02-conflict"
              onChange={(event) => updateDraftFilter('conflictStatus', event.target.value)}
              value={draftFilters.conflictStatus}
            >
              <option value="">Tất cả</option>
              <option value="none">Không xung đột</option>
              <option value="conflict">Có xung đột</option>
            </select>
          </label>

          <div className="a02-filter-actions">
            <button className="a02-primary-button" disabled={loading} type="submit">
              <span className="material-symbols-outlined" aria-hidden="true">
                filter_list
              </span>
              Lọc
            </button>
            <button className="a02-outline-button icon-only" onClick={handleReset} title="Xóa bộ lọc" type="button">
              <span className="material-symbols-outlined" aria-hidden="true">
                restart_alt
              </span>
            </button>
          </div>
        </div>
      </form>

      <section className="a02-table-card" aria-label="Danh sách yêu cầu chờ duyệt">
        <div className="a02-table-header">
          <h2>Danh sách yêu cầu ({bookings.length})</h2>
          <div className="a02-legend">
            <span>
              <i className="conflict" /> Có xung đột
            </span>
            <span>
              <i className="clear" /> Không xung đột
            </span>
          </div>
        </div>

        {error && <p className="a02-error">{error}</p>}

        <div className="a02-table-wrap">
          <table className="a02-table">
            <thead>
              <tr>
                <th>Mã yêu cầu</th>
                <th>Người gửi</th>
                <th>Tiêu đề</th>
                <th>Phòng</th>
                <th>Thời gian</th>
                <th>Số người</th>
                <th>Loại đặt</th>
                <th>Conflict</th>
                <th className="a02-action-cell">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                visibleBookings.map((booking) => (
                  <tr className={booking.hasConflict ? 'has-conflict' : undefined} key={booking.id}>
                    <td className="a02-code-cell">{booking.bookingCode || '—'}</td>
                    <td>
                      <div className="a02-requester">
                        <span aria-hidden="true">{getInitial(booking.requesterName)}</span>
                        <div>
                          <strong>{booking.requesterName || '—'}</strong>
                          <small>{booking.studentCode || 'Chưa có MSSV'}</small>
                        </div>
                      </div>
                    </td>
                    <td className="a02-title-cell" title={booking.title || ''}>
                      {booking.title || '—'}
                    </td>
                    <td>
                      <strong>{booking.roomCode || '—'}</strong>
                      <small>{booking.roomName || ''}</small>
                    </td>
                    <td>
                      <div className="a02-time-cell">
                        <span>{formatDateVi(booking.startTime)}</span>
                        <small>{formatTimeRange(booking.startTime, booking.endTime)}</small>
                      </div>
                    </td>
                    <td>{booking.attendeeCount ?? '—'}</td>
                    <td>{BOOKING_FOR_LABELS[booking.bookingFor] || booking.bookingFor || '—'}</td>
                    <td>
                      <span className={booking.hasConflict ? 'a02-conflict-badge conflict' : 'a02-conflict-badge clear'}>
                        <span className="material-symbols-outlined" aria-hidden="true">
                          {booking.hasConflict ? 'error' : 'check_circle'}
                        </span>
                        {booking.hasConflict ? 'Có xung đột' : 'Không'}
                      </span>
                    </td>
                    <td className="a02-action-cell">
                      <button
                        className="a02-detail-button"
                        onClick={() => goToDetail(booking)}
                        title="Xem chi tiết"
                        type="button"
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          visibility
                        </span>
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {loading && <div className="a02-state-message">Đang tải hàng đợi duyệt...</div>}
          {!loading && !error && bookings.length === 0 && (
            <div className="a02-state-message">Không có yêu cầu chờ duyệt phù hợp.</div>
          )}
        </div>

        <div className="a02-pagination">
          <span>
            {bookings.length === 0
              ? 'Hiển thị 0 yêu cầu'
              : `Hiển thị ${pageStart}-${pageEnd} trong ${bookings.length} yêu cầu`}
          </span>
          <div className="a02-page-actions">
            <button
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_left
              </span>
            </button>
            {getVisiblePages(totalPages, safeCurrentPage).map((page) => (
              <button
                className={page === safeCurrentPage ? 'is-active' : undefined}
                key={page}
                onClick={() => setCurrentPage(page)}
                type="button"
              >
                {page}
              </button>
            ))}
            <button
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              type="button"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>
        </div>
      </section>
    </section>
  )
}
