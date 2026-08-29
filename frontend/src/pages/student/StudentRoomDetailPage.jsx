import { useEffect, useMemo, useState } from 'react'
import { getRoomDetail, getRoomSchedule } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import '../../styles/student-room-detail.css'

const TIME_SLOTS = [
  { key: 'morning', label: 'Sáng', time: '07:00 - 11:30', start: '07:00', end: '11:30' },
  { key: 'afternoon', label: 'Chiều', time: '13:00 - 17:30', start: '13:00', end: '17:30' },
  { key: 'evening', label: 'Tối', time: '18:00 - 21:00', start: '18:00', end: '21:00' },
]

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const SCHEDULE_STATUS_CLASS = {
  APPROVED: 'booked',
  PENDING: 'pending',
  MAINTENANCE: 'maintenance',
}
const AMENITIES = [
  { icon: 'videocam', label: 'Máy chiếu' },
  { icon: 'border_color', label: 'Bảng trắng' },
  { icon: 'ac_unit', label: 'Điều hòa' },
  { icon: 'mic', label: 'Micro' },
  { icon: 'computer', label: 'Máy tính' },
  { icon: 'wifi', label: 'Wi-Fi' },
]

function statusMeta(status, bookable) {
  if (status === 'AVAILABLE' && bookable !== false) {
    return { label: 'Có thể đặt', className: 'available' }
  }

  if (status === 'MAINTENANCE') {
    return { label: 'Đang bảo trì', className: 'maintenance' }
  }

  if (status === 'INACTIVE') {
    return { label: 'Ngưng sử dụng', className: 'inactive' }
  }

  return { label: status || 'Không xác định', className: 'neutral' }
}

function formatIsoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toScheduleOffset(dateKey, time) {
  return `${dateKey}T${time}+07:00`
}

function getInitialSearchParams() {
  const query = new URLSearchParams(window.location.search)

  return {
    date: query.get('date') || '',
    startTime: query.get('startTime') || '',
    endTime: query.get('endTime') || '',
  }
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  }).format(date)
}

function startOfCurrentWeek(referenceDate = new Date()) {
  const date = new Date(referenceDate)
  date.setHours(0, 0, 0, 0)

  const day = date.getDay()
  const daysFromMonday = day === 0 ? 6 : day - 1
  date.setDate(date.getDate() - daysFromMonday)

  return date
}

function dateFromKey(dateKey) {
  if (!dateKey) return new Date()
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return new Date()
  return new Date(year, month - 1, day)
}

function addDays(date, days) {
  const nextDate = new Date(date)
  nextDate.setDate(nextDate.getDate() + days)
  return nextDate
}

function buildWeekDays(referenceDate = new Date()) {
  const startDate = startOfCurrentWeek(referenceDate)

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(startDate, index)
    return {
      date,
      key: formatIsoDate(date),
      label: `${DAY_LABELS[date.getDay()]} (${formatShortDate(date)})`,
    }
  })
}

function formatDateRange(startDate, endDate) {
  return `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`
}

function toDateKey(isoString) {
  if (!isoString) return ''
  return formatIsoDate(new Date(isoString))
}

function toTimeValue(isoString) {
  if (!isoString) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString))
}

function timeToMinutes(time) {
  if (!time) return null
  const [hour, minute] = time.split(':').map(Number)
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null
  return hour * 60 + minute
}

function rangeOverlaps(leftStart, leftEnd, rightStart, rightEnd) {
  return leftStart < rightEnd && leftEnd > rightStart
}

function bookingOverlapsSlot(entry, dayKey, slot) {
  if (!entry?.startTime || !entry?.endTime) return false
  const entryDay = toDateKey(entry.startTime)
  if (entryDay !== dayKey) return false

  const entryStart = timeToMinutes(toTimeValue(entry.startTime))
  const entryEnd = timeToMinutes(toTimeValue(entry.endTime))
  const slotStart = timeToMinutes(slot.start)
  const slotEnd = timeToMinutes(slot.end)

  if ([entryStart, entryEnd, slotStart, slotEnd].some((value) => value === null)) return false
  return rangeOverlaps(entryStart, entryEnd, slotStart, slotEnd)
}

function getScheduleEntryForSlot(entries, dayKey, slot) {
  return entries.find((entry) => bookingOverlapsSlot(entry, dayKey, slot)) || null
}

function scheduleCellClass(entry) {
  if (!entry) return 'available'
  return SCHEDULE_STATUS_CLASS[entry.status] || 'booked'
}

function selectedRangeOverlapsBooking(entry, selectedRange) {
  if (!selectedRange || entry?.status !== 'APPROVED') return false
  if (toDateKey(entry.startTime) !== selectedRange.date) return false

  const entryStart = timeToMinutes(toTimeValue(entry.startTime))
  const entryEnd = timeToMinutes(toTimeValue(entry.endTime))

  if ([entryStart, entryEnd, selectedRange.start, selectedRange.end].some((value) => value === null)) return false
  return rangeOverlaps(entryStart, entryEnd, selectedRange.start, selectedRange.end)
}

function equipmentItems(equipment) {
  if (!equipment) return []
  return equipment
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function normalizeAmenityText(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/-/g, ' ')
}

function equipmentIcon(label) {
  const normalizedLabel = normalizeAmenityText(label)
  const amenity = AMENITIES.find((item) => normalizedLabel.includes(normalizeAmenityText(item.label)))
  return amenity?.icon || 'inventory_2'
}

export default function StudentRoomDetailPage({ navigate, routeParams }) {
  const { accessToken } = useAuth()
  const roomId = routeParams.roomId

  const [room, setRoom] = useState(null)
  const [schedule, setSchedule] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const searchParams = useMemo(() => getInitialSearchParams(), [])
  const selectedRange = useMemo(() => {
    const start = timeToMinutes(searchParams.startTime)
    const end = timeToMinutes(searchParams.endTime)

    if (!searchParams.date || start === null || end === null || start >= end) return null
    return {
      date: searchParams.date,
      start,
      end,
    }
  }, [searchParams])
  const weekDays = useMemo(() => buildWeekDays(dateFromKey(searchParams.date)), [searchParams.date])
  const weekStart = weekDays[0]
  const weekEnd = weekDays[weekDays.length - 1]

  useEffect(() => {
    let active = true

    async function loadRoom() {
      if (!accessToken || !roomId) return

      setLoading(true)
      setError('')

      try {
        const [roomDetail, roomSchedule] = await Promise.all([
          getRoomDetail(accessToken, roomId),
          getRoomSchedule(accessToken, roomId, {
            from: toScheduleOffset(weekStart.key, '00:00:00'),
            to: toScheduleOffset(weekEnd.key, '23:59:59'),
          }),
        ])

        if (!active) return
        setRoom(roomDetail)
        setSchedule(Array.isArray(roomSchedule) ? roomSchedule : [])
      } catch (loadError) {
        if (!active) return
        setError(loadError?.message || 'Không thể tải thông tin phòng.')
        setRoom(null)
        setSchedule([])
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadRoom()

    return () => {
      active = false
    }
  }, [accessToken, roomId, weekEnd.key, weekStart.key])

  const badge = useMemo(() => statusMeta(room?.status, room?.bookable), [room])
  const canCreateBooking = room?.status === 'AVAILABLE' && room?.bookable !== false
  const equipments = useMemo(() => equipmentItems(room?.equipment), [room?.equipment])
  const selectedConflict = useMemo(
    () => schedule.find((item) => selectedRangeOverlapsBooking(item, selectedRange)) || null,
    [schedule, selectedRange],
  )

  function goBackToRooms() {
    if (!navigate) return
    navigate('/student/rooms')
  }

  function goToCreateBooking() {
    if (!navigate || !room?.id || !canCreateBooking) return
    navigate(`/student/bookings/new?roomId=${room.id}`)
  }

  if (loading) {
    return (
      <section className="u04-page" aria-label="Chi tiết phòng">
        <p className="u04-muted">Đang tải thông tin phòng...</p>
      </section>
    )
  }

  if (error || !room) {
    return (
      <section className="u04-page" aria-label="Chi tiết phòng">
        <p className="u04-alert">{error || 'Không tìm thấy phòng.'}</p>
        <button className="u04-outline-button" onClick={goBackToRooms} type="button">
          Quay lại danh sách
        </button>
      </section>
    )
  }

  return (
    <section className="u04-page" aria-label="Chi tiết phòng">
      <nav className="u04-breadcrumb" aria-label="Đường dẫn">
        <span className="material-symbols-outlined" aria-hidden="true">
          home
        </span>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <button type="button" onClick={goBackToRooms}>
          Tìm phòng
        </button>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <span>Chi tiết phòng</span>
      </nav>

      <header className="u04-header">
        <div className="u04-title-row">
          <h1>{room.name}</h1>
          <span className={`u04-status-badge ${badge.className}`}>{badge.label}</span>
        </div>

        <div className="u04-actions">
          <button className="u04-outline-button" onClick={goBackToRooms} type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            Quay lại danh sách
          </button>
          <button
            className="u04-primary-button"
            disabled={!canCreateBooking}
            onClick={goToCreateBooking}
            type="button"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
            Tạo yêu cầu đặt phòng
          </button>
        </div>
      </header>

      {room.status === 'MAINTENANCE' && (
        <div className="u04-alert" role="alert">
          <span className="material-symbols-outlined" aria-hidden="true">
            error
          </span>
          Phòng đang bảo trì, không thể tạo yêu cầu đặt.
        </div>
      )}

      {selectedConflict && (
        <div className="u04-alert" role="alert">
          <span className="material-symbols-outlined" aria-hidden="true">
            error
          </span>
          Khung giờ này đã có booking được duyệt. Vui lòng chọn khung giờ khác.
        </div>
      )}

      <section className="u04-info-grid" aria-label="Thông tin phòng">
        <div className="u04-room-image" aria-label="Ảnh minh họa phòng học" />

        <article className="u04-card">
          <h2>Thông tin cơ bản</h2>
          <div className="u04-info-list">
            <InfoItem icon="domain" label="Tòa nhà" value={room.building || 'Chưa cập nhật'} />
            <InfoItem icon="layers" label="Tầng" value={room.floor || 'Chưa cập nhật'} />
            <InfoItem
              icon="category"
              label="Loại phòng"
              value={room.roomType?.name || 'Chưa cập nhật'}
            />
            <InfoItem icon="group" label="Sức chứa" value={`${room.capacity || 0} người`} />
          </div>
        </article>

        <article className="u04-card">
          <h2>Trang thiết bị</h2>
          {equipments.length > 0 ? (
            <ul className="u04-equipment-list">
              {equipments.map((item) => (
                <li key={item}>
                  <span className="u04-equipment-icon" aria-hidden="true">
                    <span className="material-symbols-outlined">{equipmentIcon(item)}</span>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="u04-muted">Chưa cập nhật trang thiết bị.</p>
          )}
        </article>
      </section>

      <section className="u04-schedule-section" aria-labelledby="u04-schedule-title">
        <div className="u04-schedule-header">
          <h2 id="u04-schedule-title">
            Lịch sử dụng ({formatDateRange(weekStart.date, weekEnd.date)})
          </h2>
          <div className="u04-legend" aria-label="Chú thích lịch phòng">
            <LegendItem className="available" label="Có thể đặt" />
            <LegendItem className="booked" label="Đã kín" />
            <LegendItem className="pending" label="Chờ duyệt" />
            <LegendItem className="maintenance" label="Đang bảo trì" />
          </div>
        </div>

        <div className="u04-schedule-table-wrap">
          <table className="u04-schedule-table">
            <thead>
              <tr>
                <th>Ca học</th>
                {weekDays.map((day) => (
                  <th key={day.key}>{day.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIME_SLOTS.map((slot) => (
                <tr key={slot.key}>
                  <th scope="row">
                    {slot.label}
                    <span>{slot.time}</span>
                  </th>
                  {weekDays.map((day) => {
                    const entry = getScheduleEntryForSlot(schedule, day.key, slot)
                    return (
                      <td key={`${slot.key}-${day.key}`}>
                        <ScheduleCell entry={entry} />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  )
}

function InfoItem({ icon, label, value }) {
  return (
    <div className="u04-info-item">
      <span className="u04-info-label">
        <span className="material-symbols-outlined" aria-hidden="true">
          {icon}
        </span>
        {label}
      </span>
      <span className="u04-info-value">{value}</span>
    </div>
  )
}

function LegendItem({ className, label }) {
  return (
    <span className="u04-legend-item">
      <span className={`u04-legend-dot ${className}`} aria-hidden="true" />
      {label}
    </span>
  )
}

function ScheduleCell({ entry }) {
  const className = scheduleCellClass(entry)

  return (
    <span className={`u04-schedule-cell ${className}`} />
  )
}
