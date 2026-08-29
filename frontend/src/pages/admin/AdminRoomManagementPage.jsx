import { useCallback, useEffect, useState } from 'react'
import { getAdminRooms, getRoomTypes, updateAdminRoomStatus } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import { Button, Table } from '../../components/common'
import '../../styles/admin-room-management.css'

const DEFAULT_FILTERS = {
  building: '',
  roomTypeId: '',
  status: '',
}

const STATUS_LABELS = {
  AVAILABLE: 'Có thể đặt',
  INACTIVE: 'Ngưng sử dụng',
  MAINTENANCE: 'Đang bảo trì',
}

const STATUS_OPTIONS = [
  { label: 'Có thể đặt', value: 'AVAILABLE' },
  { label: 'Đang bảo trì', value: 'MAINTENANCE' },
  { label: 'Ngưng sử dụng', value: 'INACTIVE' },
]

const BUILDING_OPTIONS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D']
const PAGE_SIZE = 4

function getStatusClassName(status) {
  if (status === 'AVAILABLE') return 'available'
  if (status === 'MAINTENANCE') return 'maintenance'
  if (status === 'INACTIVE') return 'inactive'
  return 'inactive'
}

function getTodaySlotLabel(slot, index) {
  const shift = ['Ca sáng', 'Ca chiều', 'Ca tối'][index] || 'Ca'
  return `${shift}: ${slot === 'BUSY' ? 'Kín' : 'Có thể đặt'}`
}

function normalizeRoomPage(payload) {
  if (Array.isArray(payload)) {
    return {
      rooms: payload,
      page: 0,
      size: payload.length || PAGE_SIZE,
      totalElements: payload.length,
      totalPages: 1,
    }
  }

  return {
    rooms: Array.isArray(payload?.content) ? payload.content : [],
    page: Number(payload?.number) || 0,
    size: Number(payload?.size) || PAGE_SIZE,
    totalElements: Number(payload?.totalElements) || 0,
    totalPages: Number(payload?.totalPages) || 1,
  }
}

function getVisiblePages(totalPages, currentPage) {
  const safeTotal = Math.max(1, totalPages)
  const start = Math.max(0, Math.min(currentPage - 1, safeTotal - 3))
  const end = Math.min(safeTotal, start + 3)

  return Array.from({ length: end - start }, (_, index) => start + index)
}

export default function AdminRoomManagementPage({ navigate }) {
  const { accessToken } = useAuth()
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [changingStatusId, setChangingStatusId] = useState(null)
  const [pageMeta, setPageMeta] = useState({
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 1,
  })

  const loadRooms = useCallback(
    async (nextFilters, nextPage = 0) => {
      if (!accessToken) return

      setLoading(true)
      setError('')

      try {
        const results = await getAdminRooms(accessToken, {
          ...nextFilters,
          page: nextPage,
          size: PAGE_SIZE,
          sort: 'name',
          sortDir: 'asc',
        })
        const normalizedPage = normalizeRoomPage(results)
        setRooms(normalizedPage.rooms)
        setPageMeta(normalizedPage)
      } catch (loadError) {
        setRooms([])
        setPageMeta({
          page: 0,
          size: PAGE_SIZE,
          totalElements: 0,
          totalPages: 1,
        })
        setError(loadError?.message || 'Không thể tải danh sách phòng.')
      } finally {
        setLoading(false)
      }
    },
    [accessToken],
  )

  useEffect(() => {
    if (!accessToken) return

    let active = true

    async function loadRoomTypes() {
      try {
        const results = await getRoomTypes(accessToken)
        if (active) {
          setRoomTypes(Array.isArray(results) ? results : [])
        }
      } catch {
        if (active) {
          setRoomTypes([])
        }
      }
    }

    loadRoomTypes()
    loadRooms(DEFAULT_FILTERS)

    return () => {
      active = false
    }
  }, [accessToken, loadRooms])

  function updateFilter(key, value) {
    const nextFilters = { ...filters, [key]: value }
    setFilters(nextFilters)
    loadRooms(nextFilters, 0)
  }

  function goToPage(nextPage) {
    if (nextPage < 0 || nextPage >= pageMeta.totalPages || nextPage === pageMeta.page) return
    loadRooms(filters, nextPage)
  }

  function goToCreateRoom() {
    if (navigate) navigate('/admin/rooms/new')
  }

  function goToEditRoom(room) {
    if (navigate) navigate(`/admin/rooms/${room.id}/edit`)
  }

  function goToRoomCalendar(room) {
    if (navigate) navigate(`/admin/room-calendar?roomId=${room.id}`)
  }

  async function handleStatusChange(room, status) {
    if (!accessToken || !status || status === room.status) return

    setChangingStatusId(room.id)
    setError('')

    try {
      await updateAdminRoomStatus(accessToken, room.id, status)
      setRooms((currentRooms) =>
        currentRooms.map((currentRoom) =>
          currentRoom.id === room.id ? { ...currentRoom, status } : currentRoom,
        ),
      )
    } catch (changeError) {
      setError(changeError?.message || 'Không thể đổi trạng thái phòng.')
    } finally {
      setChangingStatusId(null)
    }
  }

  const columns = [
    {
      header: 'Mã phòng',
      key: 'code',
      render: (room) => <strong className="a04-room-code">{room.code}</strong>,
    },
    {
      header: 'Tên phòng',
      key: 'name',
    },
    {
      header: 'Tòa/Tầng',
      key: 'location',
      render: (room) => `${room.building || '—'} / ${room.floor || '—'}`,
    },
    {
      header: 'Loại phòng',
      key: 'roomType',
      render: (room) => room.roomTypeName || room.roomType?.name || '—',
    },
    {
      header: 'Sức chứa',
      key: 'capacity',
      render: (room) => <span className="a04-number-cell">{room.capacity}</span>,
    },
    {
      header: 'Trạng thái',
      key: 'status',
      render: (room) => (
        <span className={`a04-status-badge ${getStatusClassName(room.status)}`}>
          {STATUS_LABELS[room.status] || room.status || 'Chưa rõ'}
        </span>
      ),
    },
    {
      header: 'Lịch hôm nay',
      key: 'todaySlots',
      render: (room) =>
        room.todaySlots?.length ? (
          <span className="a04-day-slots">
            {room.todaySlots.map((slot, index) => (
              <span
                className={`a04-day-slot ${slot === 'BUSY' ? 'busy' : 'available'}`}
                key={`${room.id}-${index}`}
                title={getTodaySlotLabel(slot, index)}
              />
            ))}
          </span>
        ) : (
          <span className="a04-muted">-</span>
        ),
    },
    {
      header: 'Thao tác',
      key: 'actions',
      render: (room) => (
        <div className="a04-actions">
          <button onClick={() => goToEditRoom(room)} title="Sửa" type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
          </button>
          <label className="a04-status-action" title="Đổi trạng thái">
            <span className="material-symbols-outlined" aria-hidden="true">
              sync_alt
            </span>
            <select
              aria-label={`Đổi trạng thái ${room.code}`}
              disabled={changingStatusId === room.id}
              onChange={(event) => handleStatusChange(room, event.target.value)}
              value={room.status}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => goToRoomCalendar(room)} title="Xem lịch" type="button">
            <span className="material-symbols-outlined" aria-hidden="true">
              calendar_today
            </span>
          </button>
        </div>
      ),
    },
  ]
  const firstItemIndex = pageMeta.totalElements === 0 ? 0 : pageMeta.page * pageMeta.size + 1
  const lastItemIndex = Math.min((pageMeta.page + 1) * pageMeta.size, pageMeta.totalElements)
  const visiblePages = getVisiblePages(pageMeta.totalPages, pageMeta.page)

  return (
    <section className="a04-page" aria-labelledby="admin-room-management-title">
      <div className="a04-heading-row">
        <div>
          <h1 id="admin-room-management-title">Danh sách phòng</h1>
          <p>Quản lý không gian, sức chứa và trạng thái hoạt động của tất cả các phòng.</p>
        </div>
        <Button className="a04-add-button" onClick={goToCreateRoom} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            add
          </span>
          Thêm phòng
        </Button>
      </div>

      <section className="a04-filter-card" aria-label="Bộ lọc phòng">
        <div className="a04-filter-row">
          <div className="a04-filters">
            <label>
              <span>Tòa nhà</span>
              <select onChange={(event) => updateFilter('building', event.target.value)} value={filters.building}>
                <option value="">Tất cả tòa nhà</option>
                {BUILDING_OPTIONS.map((building) => (
                  <option key={building} value={building}>
                    {building}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Loại phòng</span>
              <select
                onChange={(event) => updateFilter('roomTypeId', event.target.value)}
                value={filters.roomTypeId}
              >
                <option value="">Tất cả loại</option>
                {roomTypes.map((roomType) => (
                  <option key={roomType.id} value={roomType.id}>
                    {roomType.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Trạng thái</span>
              <select onChange={(event) => updateFilter('status', event.target.value)} value={filters.status}>
                <option value="">Tất cả trạng thái</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="a04-note">
            <span className="material-symbols-outlined" aria-hidden="true">
              info
            </span>
            <p>
              <strong>Lưu ý:</strong> Các phòng ở trạng thái <span>Đang bảo trì</span> hoặc{' '}
              <strong>Ngưng sử dụng</strong> sẽ bị ẩn trên hệ thống đặt phòng của sinh viên.
            </p>
          </div>
        </div>
      </section>

      <section className="a04-table-card" aria-label="Danh sách phòng">
        {error && (
          <div className="a04-error" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <div className="a04-loading">Đang tải danh sách phòng...</div>
        ) : (
          <>
            <Table columns={columns} emptyText="Không có phòng phù hợp." getRowKey={(room) => room.id} rows={rooms} />
            <div className="a04-pagination">
              <span>
                Hiển thị {firstItemIndex}-{lastItemIndex} của {pageMeta.totalElements} phòng
              </span>
              <div>
                <button
                  disabled={pageMeta.page === 0}
                  onClick={() => goToPage(pageMeta.page - 1)}
                  type="button"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    chevron_left
                  </span>
                </button>
                {visiblePages.map((pageNumber) => (
                  <button
                    className={pageNumber === pageMeta.page ? 'active' : ''}
                    key={pageNumber}
                    onClick={() => goToPage(pageNumber)}
                    type="button"
                  >
                    {pageNumber + 1}
                  </button>
                ))}
                {pageMeta.totalPages > visiblePages.length && <span>...</span>}
                <button
                  disabled={pageMeta.page >= pageMeta.totalPages - 1}
                  onClick={() => goToPage(pageMeta.page + 1)}
                  type="button"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </section>
  )
}
