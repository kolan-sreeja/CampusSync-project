import { useEffect, useMemo, useState } from 'react'
import { getAdminRoomSchedule, getAdminRooms } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import '../../styles/admin-room-calendar.css'

const START_HOUR = 7
const LAST_HOUR = 20
const HOUR_HEIGHT = 60
const MIN_EVENT_HEIGHT = 34
const HOURS = Array.from({ length: LAST_HOUR - START_HOUR + 1 }, (_, index) => START_HOUR + index)
const WEEKDAY_LABELS = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']

const STATUS_META = {
  APPROVED: {
    label: 'Đã duyệt',
    className: 'approved',
    icon: null,
  },
  PENDING: {
    label: 'Chờ duyệt',
    className: 'pending',
    icon: null,
  },
  REJECTED: {
    label: 'Bị từ chối',
    className: 'muted',
    icon: 'cancel',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'muted',
    icon: 'cancel',
  },
  MAINTENANCE: {
    label: 'Bảo trì',
    className: 'maintenance',
    icon: 'build',
  },
}

function normalizeList(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function addDays(date, days) {
  const nextDate = new Date(date)
  nextDate.setDate(nextDate.getDate() + days)
  return nextDate
}

function startOfWeek(date) {
  const nextDate = new Date(date)
  const day = nextDate.getDay()
  const diff = day === 0 ? -6 : 1 - day
  nextDate.setDate(nextDate.getDate() + diff)
  nextDate.setHours(0, 0, 0, 0)
  return nextDate
}

function toOffsetDateTime(date, hour = 0, minute = 0, second = 0) {
  return `${toDateKey(date)}T${pad2(hour)}:${pad2(minute)}:${pad2(second)}+07:00`
}

function getInitialDateKey() {
  const query = new URLSearchParams(window.location.search)
  return query.get('date') || toDateKey(new Date())
}

function getInitialRoomId() {
  return new URLSearchParams(window.location.search).get('roomId') || ''
}

function formatDateVi(date) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function formatMonthYearVi(date) {
  return new Intl.DateTimeFormat('vi-VN', {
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

function minutesFromDayStart(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return START_HOUR * 60
  return date.getHours() * 60 + date.getMinutes()
}

function eventStyle(entry) {
  const startMinutes = minutesFromDayStart(entry.startTime)
  const endMinutes = minutesFromDayStart(entry.endTime)
  const top = Math.max(0, startMinutes - START_HOUR * 60)
  const rawHeight = Math.max(MIN_EVENT_HEIGHT, endMinutes - startMinutes)
  const maxHeight = HOURS.length * HOUR_HEIGHT - top

  return {
    top: `${top}px`,
    height: `${Math.min(rawHeight, maxHeight)}px`,
  }
}

function currentTimeStyle() {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const top = minutes - START_HOUR * 60

  if (top < 0 || top > HOURS.length * HOUR_HEIGHT) {
    return null
  }

  return { top: `${top}px` }
}

function isSameDateKey(isoString, dateKey) {
  if (!isoString) return false
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return false
  return toDateKey(date) === dateKey
}

function overlaps(left, right) {
  if (!left?.startTime || !left?.endTime || !right?.startTime || !right?.endTime) return false
  const leftStart = new Date(left.startTime).getTime()
  const leftEnd = new Date(left.endTime).getTime()
  const rightStart = new Date(right.startTime).getTime()
  const rightEnd = new Date(right.endTime).getTime()
  return leftStart < rightEnd && leftEnd > rightStart
}

function getRangeLabel(viewMode, selectedDate) {
  if (viewMode === 'day') {
    return `${WEEKDAY_LABELS[selectedDate.getDay()]}, ${formatDateVi(selectedDate)}`
  }

  const weekStart = startOfWeek(selectedDate)
  const weekEnd = addDays(weekStart, 6)
  return `${pad2(weekStart.getDate())} - ${pad2(weekEnd.getDate())} Thg ${formatMonthYearVi(weekStart)}`
}

function buildMaintenanceEntries(days, room) {
  if (room?.status !== 'MAINTENANCE') return []

  return days.map((day) => ({
    bookingId: `maintenance-${toDateKey(day)}`,
    title: 'Phòng đang bảo trì',
    status: 'MAINTENANCE',
    startTime: toOffsetDateTime(day, START_HOUR),
    endTime: toOffsetDateTime(day, LAST_HOUR + 1),
    requesterName: room.name || room.code || 'Phòng bảo trì',
    synthetic: true,
  }))
}

export default function AdminRoomCalendarPage({ navigate }) {
  const { accessToken } = useAuth()
  const [rooms, setRooms] = useState([])
  const [selectedRoomId, setSelectedRoomId] = useState(getInitialRoomId)
  const [selectedDateKey, setSelectedDateKey] = useState(getInitialDateKey)
  const [viewMode, setViewMode] = useState('week')
  const [schedule, setSchedule] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [error, setError] = useState('')

  const selectedDate = useMemo(() => dateFromKey(selectedDateKey), [selectedDateKey])
  const selectedRoom = useMemo(
    () => rooms.find((room) => String(room.id) === String(selectedRoomId)) || null,
    [rooms, selectedRoomId],
  )
  const visibleDays = useMemo(() => {
    if (viewMode === 'day') return [selectedDate]
    const weekStart = startOfWeek(selectedDate)
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  }, [selectedDate, viewMode])
  const rangeParams = useMemo(() => {
    const fromDate = viewMode === 'day' ? selectedDate : startOfWeek(selectedDate)
    const toDate = viewMode === 'day' ? addDays(selectedDate, 1) : addDays(startOfWeek(selectedDate), 7)

    return {
      from: toOffsetDateTime(fromDate, 0),
      to: toOffsetDateTime(toDate, 0),
    }
  }, [selectedDate, viewMode])
  const calendarEntries = useMemo(() => {
    return [...schedule, ...buildMaintenanceEntries(visibleDays, selectedRoom)]
  }, [schedule, selectedRoom, visibleDays])
  const nowLineStyle = useMemo(() => currentTimeStyle(), [])

  useEffect(() => {
    let active = true

    async function loadRooms() {
      if (!accessToken) return

      setLoadingRooms(true)
      setError('')

      try {
        const payload = await getAdminRooms(accessToken, { sort: 'code', sortDir: 'asc' })
        if (!active) return

        const nextRooms = normalizeList(payload)
        setRooms(nextRooms)
        setSelectedRoomId((currentRoomId) => {
          const firstRoomId = nextRooms[0]?.id ? String(nextRooms[0].id) : ''
          const roomExists = nextRooms.some((room) => String(room.id) === String(currentRoomId))
          return roomExists ? currentRoomId : firstRoomId
        })
      } catch (loadError) {
        if (!active) return
        setRooms([])
        setError(loadError?.message || 'Không thể tải danh sách phòng.')
      } finally {
        if (active) setLoadingRooms(false)
      }
    }

    loadRooms()

    return () => {
      active = false
    }
  }, [accessToken])

  useEffect(() => {
    let active = true

    async function loadSchedule() {
      if (!accessToken || !selectedRoomId) {
        setSchedule([])
        return
      }

      setLoadingSchedule(true)
      setError('')

      try {
        const payload = await getAdminRoomSchedule(accessToken, selectedRoomId, rangeParams)
        if (!active) return
        setSchedule(normalizeList(payload))
      } catch (loadError) {
        if (!active) return
        setSchedule([])
        setError(loadError?.message || 'Không thể tải lịch phòng.')
      } finally {
        if (active) setLoadingSchedule(false)
      }
    }

    loadSchedule()

    return () => {
      active = false
    }
  }, [accessToken, rangeParams, selectedRoomId])

  function goToApprovals() {
    if (navigate) navigate('/admin/approvals')
  }

  function goToBookingDetail(entry) {
    if (!navigate || !entry.bookingId || entry.synthetic) return
    navigate(`/admin/bookings/${entry.bookingId}?from=calendar&roomId=${selectedRoomId}`)
  }

  function moveRange(direction) {
    const days = viewMode === 'day' ? 1 : 7
    setSelectedDateKey(toDateKey(addDays(selectedDate, direction * days)))
  }

  function getEntriesForDay(day) {
    const dayKey = toDateKey(day)
    return calendarEntries.filter((entry) => isSameDateKey(entry.startTime, dayKey))
  }

  function hasConflict(entry, dayEntries) {
    if (entry.status !== 'PENDING') return false
    return dayEntries.some((otherEntry) => otherEntry.status === 'APPROVED' && overlaps(entry, otherEntry))
  }

  return (
    <section className="a06-page" aria-labelledby="admin-room-calendar-title">
      <div className="a06-page-heading">
        <div>
          <h1 id="admin-room-calendar-title">Lịch phòng</h1>
          <p>Quản lý và theo dõi trạng thái sử dụng của các phòng học, phòng họp.</p>
        </div>

        <div className="a06-heading-actions">
          <button className="a06-primary-button" onClick={goToApprovals} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            Xem hàng đợi duyệt
          </button>
        </div>
      </div>

      <section className="a06-controls" aria-label="Điều khiển lịch phòng">
        <label className="a06-room-field" htmlFor="a06-room-select">
          <span>Chọn phòng / khu vực</span>
          <div className="a06-room-select-wrap">
            <span className="material-symbols-outlined" aria-hidden="true">
              meeting_room
            </span>
            <select
              disabled={loadingRooms || rooms.length === 0}
              id="a06-room-select"
              onChange={(event) => setSelectedRoomId(event.target.value)}
              value={selectedRoomId}
            >
              {loadingRooms && <option value="">Đang tải danh sách phòng...</option>}
              {!loadingRooms && rooms.length === 0 && <option value="">Chưa có phòng</option>}
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.code} - {room.name}
                  {room.building ? ` (${room.building})` : ''}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined a06-select-arrow" aria-hidden="true">
              expand_more
            </span>
          </div>
        </label>

        <div className="a06-date-nav">
          <button onClick={() => moveRange(-1)} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              chevron_left
            </span>
            <span className="sr-only">Khoảng trước</span>
          </button>
          <div className="a06-current-range">
            <span className="material-symbols-outlined" aria-hidden="true">
              calendar_today
            </span>
            <strong>{getRangeLabel(viewMode, selectedDate)}</strong>
          </div>
          <button onClick={() => moveRange(1)} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              chevron_right
            </span>
            <span className="sr-only">Khoảng sau</span>
          </button>
        </div>

        <div className="a06-view-toggle" aria-label="Chế độ xem">
          <button
            className={viewMode === 'day' ? 'is-active' : undefined}
            onClick={() => setViewMode('day')}
            type="button"
          >
            Ngày
          </button>
          <button
            className={viewMode === 'week' ? 'is-active' : undefined}
            onClick={() => setViewMode('week')}
            type="button"
          >
            Tuần
          </button>
        </div>
      </section>

      <div className="a06-legend" aria-label="Chú giải trạng thái lịch phòng">
        <LegendItem className="approved" label="Đã duyệt" />
        <LegendItem className="pending" label="Chờ duyệt" />
        <LegendItem className="muted" label="Bị từ chối / Hủy" />
        <LegendItem className="maintenance" label="Bảo trì" />
      </div>

      {error && <p className="a06-error-message">{error}</p>}

      <section className="a06-calendar-card" aria-label="Timeline sử dụng phòng">
        <div className="a06-calendar-header">
          <div className="a06-time-zone">GMT+7</div>
          <div className={viewMode === 'day' ? 'a06-day-header single-day' : 'a06-day-header'}>
            {visibleDays.map((day) => {
              const isToday = toDateKey(day) === toDateKey(new Date())
              return (
                <div className={isToday ? 'is-today' : undefined} key={toDateKey(day)}>
                  {isToday && <span className="a06-today-line" />}
                  <span>{WEEKDAY_LABELS[day.getDay()]}</span>
                  <strong>{day.getDate()}</strong>
                </div>
              )
            })}
          </div>
        </div>

        <div className="a06-calendar-body" style={{ minHeight: `${HOURS.length * HOUR_HEIGHT}px` }}>
          <div className="a06-grid-lines" aria-hidden="true">
            {HOURS.map((hour) => (
              <span key={hour} />
            ))}
          </div>

          <div className="a06-time-column">
            {HOURS.map((hour) => (
              <div key={hour}>
                <span>{pad2(hour)}:00</span>
              </div>
            ))}
          </div>

          <div className={viewMode === 'day' ? 'a06-day-columns single-day' : 'a06-day-columns'}>
            {visibleDays.map((day) => {
              const dayEntries = getEntriesForDay(day)
              const isToday = toDateKey(day) === toDateKey(new Date())

              return (
                <div className={isToday ? 'is-today' : undefined} key={toDateKey(day)}>
                  {isToday && nowLineStyle && (
                    <span className="a06-now-line" style={nowLineStyle} aria-hidden="true">
                      <i />
                    </span>
                  )}
                  {dayEntries.map((entry) => {
                    const statusMeta = STATUS_META[entry.status] || {
                      label: entry.status || 'Không xác định',
                      className: 'muted',
                      icon: null,
                    }
                    const conflict = hasConflict(entry, dayEntries)

                    return (
                      <button
                        className={`a06-event ${statusMeta.className}${conflict ? ' has-conflict' : ''}`}
                        disabled={!entry.bookingId || entry.synthetic}
                        key={`${entry.bookingId}-${entry.startTime}`}
                        onClick={() => goToBookingDetail(entry)}
                        style={eventStyle(entry)}
                        title={`${statusMeta.label}: ${entry.title || 'Không có tiêu đề'}`}
                        type="button"
                      >
                        <span className="a06-event-time">
                          {statusMeta.icon && (
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {statusMeta.icon}
                            </span>
                          )}
                          {formatTimeRange(entry.startTime, entry.endTime)}
                          {conflict && (
                            <span className="material-symbols-outlined a06-conflict-icon" title="Trùng lịch" aria-hidden="true">
                              warning
                            </span>
                          )}
                        </span>
                        <strong>{entry.title || statusMeta.label}</strong>
                        <small>{entry.requesterName || selectedRoom?.code || '—'}</small>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>

          {loadingSchedule && <div className="a06-state-overlay">Đang tải lịch phòng...</div>}
          {!loadingSchedule && !error && selectedRoomId && calendarEntries.length === 0 && (
            <div className="a06-state-overlay">Không có lịch sử dụng trong khoảng này.</div>
          )}
          {!loadingSchedule && !selectedRoomId && <div className="a06-state-overlay">Chọn một phòng để xem lịch.</div>}
        </div>
      </section>
    </section>
  )
}

function LegendItem({ className, label }) {
  return (
    <span>
      <i className={className} />
      {label}
    </span>
  )
}
