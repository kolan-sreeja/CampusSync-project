import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { getRoomTypes, searchRooms } from '../../api/rooms'
import '../../styles/student-room-search.css'

function todayIsoDate() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const DEFAULT_FILTERS = {
  date: todayIsoDate(),
  startTime: '08:00',
  endTime: '10:00',
  capacity: '',
  roomTypeId: '',
  status: '',
}

function getStatusBadge(room) {
  if (room.status === 'AVAILABLE' && room.bookable) {
    return { label: 'Có thể đặt', className: 'available' }
  }

  if (room.status === 'MAINTENANCE') {
    return { label: 'Đang bảo trì', className: 'maintenance' }
  }

  if (room.status === 'INACTIVE') {
    return { label: 'Ngưng sử dụng', className: 'inactive' }
  }

  if (room.availabilityCode === 'BOOKED') {
    return { label: 'Đã đặt', className: 'inactive' }
  }
  return { label: room.status || '—', className: 'maintenance' }
}

function canBookRoom(room) {
  return room.status === 'AVAILABLE' && room.bookable
}

function validateFilters(filters) {
  const errors = {}

  if (!filters.date) {
    errors.date = 'Vui lòng chọn ngày đặt.'
  }

  if (!filters.startTime) {
    errors.startTime = 'Vui lòng chọn giờ bắt đầu.'
  }

  if (!filters.endTime) {
    errors.endTime = 'Vui lòng chọn giờ kết thúc.'
  }

  if (filters.startTime && filters.endTime && filters.endTime <= filters.startTime) {
    errors.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.'
  }

  return errors
}

function normalizeRooms(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.content)) return payload.content
  return []
}

export default function StudentRoomSearchPage({ navigate }) {
  const { accessToken } = useAuth()

  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [fieldErrors, setFieldErrors] = useState({})
  const [roomTypes, setRoomTypes] = useState([])

  const [loadingTypes, setLoadingTypes] = useState(true)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [rooms, setRooms] = useState([])

  useEffect(() => {
    let active = true

    async function loadRoomTypes() {
      if (!accessToken) return

      setLoadingTypes(true)

      try {
        const types = await getRoomTypes(accessToken)
        if (active) {
          setRoomTypes(Array.isArray(types) ? types : [])
        }
      } catch {
        if (active) {
          setRoomTypes([])
        }
      } finally {
        if (active) {
          setLoadingTypes(false)
        }
      }
    }

    loadRoomTypes()

    return () => {
      active = false
    }
  }, [accessToken])

  const runSearch = useCallback(
    async (nextFilters) => {
      if (!accessToken) return

      const errors = validateFilters(nextFilters)
      setFieldErrors(errors)

      if (Object.keys(errors).length > 0) {
        return
      }

      setSearching(true)
      setSearchError(null)

      try {
        const params = {
          date: nextFilters.date,
          startTime: nextFilters.startTime,
          endTime: nextFilters.endTime,
        }

        if (nextFilters.capacity) {
          params.capacity = nextFilters.capacity
        }

        if (nextFilters.roomTypeId) {
          params.roomTypeId = nextFilters.roomTypeId
        }

        if (nextFilters.status) {
          params.status = nextFilters.status
        }

        const results = await searchRooms(accessToken, params)
        setRooms(normalizeRooms(results))
        setHasSearched(true)
      } catch (error) {
        setRooms([])
        setHasSearched(true)
        setSearchError(error?.message || 'Không thể tải danh sách phòng. Vui lòng thử lại.')
      } finally {
        setSearching(false)
      }
    },
    [accessToken],
  )

  useEffect(() => {
    if (!accessToken || loadingTypes) {
      return
    }

    runSearch(DEFAULT_FILTERS)
  }, [accessToken, loadingTypes, runSearch])

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((current) => {
        const next = { ...current }
        delete next[key]
        return next
      })
    }
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS)
    setFieldErrors({})
    setSearchError(null)
    runSearch(DEFAULT_FILTERS)
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    runSearch(filters)
  }

  function goToRoomDetail(roomId) {
    if (!navigate) return

    const query = new URLSearchParams({
      date: filters.date,
      startTime: filters.startTime,
      endTime: filters.endTime,
    })

    navigate(`/student/rooms/${roomId}?${query.toString()}`)
  }

  function goToCreateBooking(room) {
    if (!navigate || !canBookRoom(room)) return

    const query = new URLSearchParams({
      roomId: String(room.id),
      date: filters.date,
      startTime: filters.startTime,
      endTime: filters.endTime,
    })

    navigate(`/student/bookings/new?${query.toString()}`)
  }

  const resultsTitle = useMemo(() => {
    if (!hasSearched) {
      return 'Danh sách phòng'
    }

    if (rooms.length === 0) {
      return 'Không tìm thấy phòng phù hợp'
    }

    return `Tìm thấy ${rooms.length} phòng phù hợp`
  }, [hasSearched, rooms.length])

  return (
    <section className="u03-page" aria-label="Tìm phòng trống">
      <form className="u03-filter-card" onSubmit={handleSearchSubmit} aria-label="Bộ lọc tìm phòng">
        <div className="u03-filter-grid">
          <div className="u03-field">
            <label htmlFor="u03-date">Ngày đặt</label>
            <input
              id="u03-date"
              className={fieldErrors.date ? 'u03-field-input u03-field-input-error' : 'u03-field-input'}
              type="date"
              value={filters.date}
              onChange={(event) => updateFilter('date', event.target.value)}
            />
            {fieldErrors.date && <span className="u03-field-error">{fieldErrors.date}</span>}
          </div>

          <div className="u03-field">
            <label htmlFor="u03-start-time">Giờ bắt đầu</label>
            <input
              id="u03-start-time"
              className={
                fieldErrors.startTime ? 'u03-field-input u03-field-input-error' : 'u03-field-input'
              }
              type="time"
              value={filters.startTime}
              onChange={(event) => updateFilter('startTime', event.target.value)}
            />
            {fieldErrors.startTime && (
              <span className="u03-field-error">{fieldErrors.startTime}</span>
            )}
          </div>

          <div className="u03-field">
            <label htmlFor="u03-end-time">Giờ kết thúc</label>
            <input
              id="u03-end-time"
              className={fieldErrors.endTime ? 'u03-field-input u03-field-input-error' : 'u03-field-input'}
              type="time"
              value={filters.endTime}
              onChange={(event) => updateFilter('endTime', event.target.value)}
            />
            {fieldErrors.endTime && <span className="u03-field-error">{fieldErrors.endTime}</span>}
          </div>

          <div className="u03-field">
            <label htmlFor="u03-capacity">Số người</label>
            <input
              id="u03-capacity"
              className="u03-field-input"
              type="number"
              min="1"
              value={filters.capacity}
              onChange={(event) => updateFilter('capacity', event.target.value)}
            />
          </div>

          <div className="u03-field">
            <label htmlFor="u03-room-type">Loại phòng</label>
            <select
              id="u03-room-type"
              className="u03-field-select"
              value={filters.roomTypeId}
              onChange={(event) => updateFilter('roomTypeId', event.target.value)}
              disabled={loadingTypes}
            >
              <option value="">Tất cả</option>
              {roomTypes.map((type) => (
                <option key={type.id} value={String(type.id)}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          <div className="u03-field">
            <label htmlFor="u03-status">Trạng thái</label>
            <select
              id="u03-status"
              className="u03-field-select"
              value={filters.status}
              onChange={(event) => updateFilter('status', event.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="AVAILABLE">Có thể đặt</option>
            </select>
          </div>
        </div>

        <div className="u03-filter-actions">
          <button
            type="button"
            className="u03-outline-button"
            onClick={handleResetFilters}
            disabled={searching}
          >
            Xóa bộ lọc
          </button>
          <button type="submit" className="u03-primary-button" disabled={searching}>
            {searching ? 'Đang tìm...' : 'Tìm phòng'}
          </button>
        </div>
      </form>

      <div className="u03-results">
        <h2 className="u03-results-title">{resultsTitle}</h2>

        {searchError && <p className="u03-error-banner">{searchError}</p>}

        {hasSearched && !searching && rooms.length === 0 && !searchError && (
          <p className="u03-empty-text">Không tìm thấy phòng phù hợp với bộ lọc hiện tại.</p>
        )}

        {searching && <p className="u03-empty-text">Đang tải danh sách phòng...</p>}

        {!searching && rooms.length > 0 && (
          <div className="u03-results-grid" aria-label="Kết quả tìm phòng">
          {rooms.map((room) => {
            const badge = getStatusBadge(room)
            const bookable = canBookRoom(room)

            return (
              <article
                key={room.id}
                className={bookable ? 'u03-room-card is-bookable' : 'u03-room-card is-disabled'}
              >
                <div className="u03-room-card-top">
                  <div>
                    <h3 className="u03-room-code">{room.code}</h3>
                    <p className="u03-room-name">{room.name}</p>
                  </div>
                  <span className={`u03-status-badge ${badge.className}`}>{badge.label}</span>
                </div>

                <p className="u03-room-capacity">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    group
                  </span>
                  {room.capacity} người
                </p>

                <div className="u03-room-actions">
                  {bookable ? (
                    <>
                      <button
                        type="button"
                        className="u03-outline-button"
                        onClick={() => goToRoomDetail(room.id)}
                      >
                        Xem chi tiết
                      </button>
                      <button
                        type="button"
                        className="u03-primary-button"
                        onClick={() => goToCreateBooking(room)}
                      >
                        Tạo yêu cầu
                      </button>
                    </>
                  ) : (
                    <button type="button" className="u03-disabled-action" disabled>
                      Không thể đặt
                    </button>
                  )}
                </div>
              </article>
            )
          })}
          </div>
        )}
      </div>
    </section>
  )
}
