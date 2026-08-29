import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAdminUserBookings, getAdminUsers } from '../../api/adminUsers'
import { useAuth } from '../../auth/useAuth'
import { Badge, Button, Table } from '../../components/common'
import '../../styles/admin-users.css'

const PAGE_SIZE = 5

const DEFAULT_FILTERS = {
  active: '',
  className: '',
  keyword: '',
}

const BOOKING_FOR_LABELS = {
  CLUB: 'CLB',
  INDIVIDUAL: 'Cá nhân',
  STUDY_GROUP: 'Nhóm',
}

const STATUS_LABELS = {
  APPROVED: { label: 'Đã duyệt', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'neutral' },
  COMPLETED: { label: 'Hoàn thành', variant: 'neutral' },
  PENDING: { label: 'Đang chờ', variant: 'warning' },
  REJECTED: { label: 'Từ chối', variant: 'danger' },
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value) || 0)
}

function formatDate(value) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()

  return `${day}/${month}/${year}`
}

function formatDateTimeRange(startTime, endTime) {
  if (!startTime) return 'Chưa có thời gian'

  const startDate = new Date(startTime)
  const endDate = endTime ? new Date(endTime) : null

  if (Number.isNaN(startDate.getTime())) {
    return startTime
  }

  const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const endLabel = endDate && !Number.isNaN(endDate.getTime()) ? ` - ${timeFormatter.format(endDate)}` : ''

  return `${timeFormatter.format(startDate)}${endLabel}, ${formatDate(startDate)}`
}

function getInitials(name) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) || []
  if (parts.length === 0) return 'U'

  const first = parts[0]?.charAt(0) || ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.charAt(0) || '' : ''
  return `${first}${last}`.toUpperCase()
}

function getUserKindLabel(user) {
  if (user?.userKind === 'GROUP_CLUB' || user?.bookingFor === 'CLUB') return 'Nhóm/CLB'
  return 'Cá nhân'
}

function getStatusMeta(status) {
  return STATUS_LABELS[status] || { label: status || 'Chưa rõ', variant: 'neutral' }
}

function getBookingForLabel(booking) {
  if (booking?.groupName) return booking.groupName
  if (booking?.bookingFor) return BOOKING_FOR_LABELS[booking.bookingFor] || booking.bookingFor
  return 'Booking'
}

function getLatestBookingText(user) {
  const latestDate =
    user.lastBookingAt ||
    user.latestBookingAt ||
    user.lastBookingTime ||
    user.recentBookingAt ||
    user.recentBooking?.startTime
  const formattedDate = formatDate(latestDate)

  if (formattedDate) return formattedDate
  if (user.recentBookingCount) return `${formatNumber(user.recentBookingCount)} gần đây`
  return 'Chưa có'
}

function getPageNumbers(pageCount, currentPage) {
  if (pageCount <= 3) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const end = Math.min(pageCount, Math.max(3, currentPage + 1))
  const start = Math.max(1, end - 2)

  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

function UserAvatar({ className = 'a08-avatar', user }) {
  if (user.avatarUrl || user.detailAvatarUrl) {
    return (
      <img
        alt={user.fullName || 'Người dùng'}
        className={className}
        src={className === 'a08-profile-avatar' ? user.detailAvatarUrl || user.avatarUrl : user.avatarUrl}
      />
    )
  }

  if (user.avatarIcon) {
    return (
      <span className={`${className} a08-avatar-icon`} aria-hidden="true">
        <span className="material-symbols-outlined">{user.avatarIcon}</span>
      </span>
    )
  }

  return (
    <span className={className} aria-hidden="true">
      {getInitials(user.fullName)}
    </span>
  )
}

export default function AdminUsersPage({ navigate }) {
  const { accessToken } = useAuth()
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [users, setUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [bookings, setBookings] = useState([])
  const [page, setPage] = useState(1)
  const [pageInfo, setPageInfo] = useState({
    number: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 1,
  })
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingBookings, setLoadingBookings] = useState(false)
  const [usersError, setUsersError] = useState('')
  const [bookingsError, setBookingsError] = useState('')

  const loadUsers = useCallback(
    async (nextFilters, nextPage = 1) => {
      if (!accessToken) return

      setLoadingUsers(true)
      setUsersError('')

      try {
        const results = await getAdminUsers(accessToken, {
          ...nextFilters,
          page: Math.max(nextPage - 1, 0),
          size: PAGE_SIZE,
          sort: 'fullName',
          sortDir: 'asc',
        })
        const safeUsers = Array.isArray(results?.content) ? results.content : []
        const nextPageInfo = {
          number: Number.isInteger(results?.number) ? results.number : 0,
          size: Number.isInteger(results?.size) ? results.size : PAGE_SIZE,
          totalElements: Number.isFinite(results?.totalElements) ? results.totalElements : safeUsers.length,
          totalPages: Number.isInteger(results?.totalPages) && results.totalPages > 0 ? results.totalPages : 1,
        }

        setUsers(safeUsers)
        setPageInfo(nextPageInfo)
        setPage(nextPageInfo.number + 1)
        setSelectedUserId((currentId) => {
          if (safeUsers.some((user) => String(user.id) === String(currentId))) {
            return currentId
          }

          return safeUsers[0]?.id || null
        })
      } catch (error) {
        setUsers([])
        setPageInfo({
          number: 0,
          size: PAGE_SIZE,
          totalElements: 0,
          totalPages: 1,
        })
        setPage(1)
        setSelectedUserId(null)
        setUsersError(error?.message || 'Không thể tải danh sách người dùng.')
      } finally {
        setLoadingUsers(false)
      }
    },
    [accessToken],
  )

  useEffect(() => {
    loadUsers(DEFAULT_FILTERS, 1)
  }, [loadUsers])

  const classOptions = useMemo(() => {
    const values = new Set(users.map((user) => user.className).filter(Boolean))
    if (filters.className) values.add(filters.className)

    return Array.from(values).sort((first, second) => first.localeCompare(second, 'vi'))
  }, [filters.className, users])

  const pageCount = Math.max(1, pageInfo.totalPages)
  const currentPage = Math.min(page, pageCount)
  const visiblePageNumbers = useMemo(
    () => getPageNumbers(pageCount, currentPage),
    [currentPage, pageCount],
  )

  const selectedUser = useMemo(() => {
    return users.find((user) => String(user.id) === String(selectedUserId)) || users[0] || null
  }, [selectedUserId, users])

  useEffect(() => {
    if (!accessToken || !selectedUser?.id) {
      setBookings([])
      return
    }

    let active = true

    async function loadBookings() {
      setLoadingBookings(true)
      setBookingsError('')

      try {
        const results = await getAdminUserBookings(accessToken, selectedUser.id)
        if (active) {
          setBookings(Array.isArray(results) ? results : [])
        }
      } catch (error) {
        if (active) {
          setBookings([])
          setBookingsError(error?.message || 'Không thể tải lịch sử đặt phòng.')
        }
      } finally {
        if (active) {
          setLoadingBookings(false)
        }
      }
    }

    loadBookings()

    return () => {
      active = false
    }
  }, [accessToken, selectedUser?.id])

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    loadUsers(filters, 1)
  }

  function goToPage(nextPage) {
    loadUsers(filters, nextPage)
  }

  function goToHistory(user = null) {
    if (!navigate) return

    if (!user) {
      navigate('/admin/history')
      return
    }

    const requesterKeyword = user.studentCode || user.email || user.fullName
    const query = requesterKeyword
      ? `?${new URLSearchParams({ requesterKeyword }).toString()}`
      : ''

    navigate(`/admin/history${query}`)
  }

  const columns = [
    {
      header: 'Họ tên / Đơn vị',
      key: 'fullName',
      render: (user) => (
        <div className="a08-user-cell">
          <UserAvatar user={user} />
          <span>
            <strong>{user.fullName || 'Chưa cập nhật'}</strong>
            <small>{user.email || 'Chưa có email'}</small>
          </span>
        </div>
      ),
      width: '30%',
    },
    {
      header: 'Mã sinh viên',
      key: 'studentCode',
      render: (user) => user.studentCode || '—',
      width: '16%',
    },
    {
      header: 'Lớp / Nhóm',
      key: 'className',
      render: (user) =>
        user.userKind === 'GROUP_CLUB' ? <Badge variant="neutral">{user.className}</Badge> : user.className || '—',
      width: '18%',
    },
    {
      header: 'Booking (Chờ / Duyệt)',
      key: 'bookings',
      render: (user) => (
        <span className="a08-booking-counts">
          <Badge variant="neutral">{formatNumber(user.pendingBookingCount)}</Badge>
          <span>/</span>
          <Badge variant="success">{formatNumber(user.approvedBookingCount)}</Badge>
        </span>
      ),
      width: '20%',
    },
    {
      header: 'Lần đặt gần nhất',
      key: 'recentBooking',
      render: getLatestBookingText,
      width: '16%',
    },
  ]

  const recentBookings = bookings.slice(0, 3)
  const totalElements = pageInfo.totalElements
  const firstRowIndex = totalElements === 0 ? 0 : pageInfo.number * pageInfo.size + 1
  const lastRowIndex = Math.min(pageInfo.number * pageInfo.size + users.length, totalElements)

  return (
    <section className="a08-page" aria-labelledby="admin-users-title">
      <div className="a08-heading-row">
        <div>
          <h1 id="admin-users-title">Người dùng / Nhóm / CLB</h1>
          <p>Quản lý thông tin và lịch sử đặt phòng của tài khoản</p>
        </div>
        <Button className="a08-history-top-button" onClick={() => goToHistory()} type="button">
          <span className="material-symbols-outlined" aria-hidden="true">
            add
          </span>
          Xem lịch sử đặt phòng
        </Button>
      </div>

      <div className="a08-layout">
        <section className="a08-list-card" aria-label="Danh sách người dùng">
          <form className="a08-toolbar" onSubmit={handleFilterSubmit}>
            <label className="a08-search">
              <span className="material-symbols-outlined" aria-hidden="true">
                search
              </span>
              <input
                aria-label="Tìm theo họ tên, mã sinh viên hoặc email"
                onChange={(event) => updateFilter('keyword', event.target.value)}
                placeholder="Tìm theo tên, mã SV, email"
                type="search"
                value={filters.keyword}
              />
            </label>

            <label className="a08-filter">
              <span className="material-symbols-outlined" aria-hidden="true">
                school
              </span>
              <select
                aria-label="Lọc theo lớp hoặc khoa"
                onChange={(event) => {
                  const nextFilters = { ...filters, className: event.target.value }
                  setFilters(nextFilters)
                  loadUsers(nextFilters, 1)
                }}
                value={filters.className}
              >
                <option value="">Tất cả Lớp/Khoa</option>
                {classOptions.map((className) => (
                  <option key={className} value={className}>
                    {className}
                  </option>
                ))}
              </select>
            </label>

            <label className="a08-filter a08-active-filter">
              <span className="material-symbols-outlined" aria-hidden="true">
                verified_user
              </span>
              <select
                aria-label="Lọc theo trạng thái tài khoản"
                onChange={(event) => {
                  const nextFilters = { ...filters, active: event.target.value }
                  setFilters(nextFilters)
                  loadUsers(nextFilters, 1)
                }}
                value={filters.active}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Ngưng hoạt động</option>
              </select>
            </label>

            {/* <Button className="a08-filter-button" type="submit" variant="outline">
              Lọc
            </Button> */}

            <p className="a08-total">Tổng: {formatNumber(totalElements)} </p>
          </form>

          {usersError && (
            <div className="a08-error" role="alert">
              {usersError}
            </div>
          )}

          {loadingUsers ? (
            <div className="a08-loading">Đang tải danh sách người dùng...</div>
          ) : (
            <>
              <Table
                aria-label="Bảng người dùng"
                columns={columns}
                emptyText="Không có người dùng phù hợp."
                getRowClassName={(user) =>
                  String(user.id) === String(selectedUser?.id) ? 'a08-user-row a08-user-row-selected' : 'a08-user-row'
                }
                getRowKey={(user) => user.id}
                onRowClick={(user) => setSelectedUserId(user.id)}
                rows={users}
              />

              <div className="a08-pagination">
                <span>
                  Hiển thị {firstRowIndex}-{lastRowIndex} trên {formatNumber(totalElements)}
                </span>
                <div>
                  <button
                    aria-label="Trang trước"
                    disabled={currentPage === 1}
                    onClick={() => goToPage(Math.max(1, currentPage - 1))}
                    type="button"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      chevron_left
                    </span>
                  </button>
                  {visiblePageNumbers.map((pageNumber) => (
                    <button
                      aria-current={pageNumber === currentPage ? 'page' : undefined}
                      className={pageNumber === currentPage ? 'active' : ''}
                      key={pageNumber}
                      onClick={() => goToPage(pageNumber)}
                      type="button"
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    aria-label="Trang sau"
                    disabled={currentPage === pageCount}
                    onClick={() => goToPage(Math.min(pageCount, currentPage + 1))}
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

        <aside className="a08-detail" aria-label="Chi tiết người dùng">
          {selectedUser ? (
            <>
              <section className="a08-profile-card">
                <UserAvatar className="a08-profile-avatar" user={selectedUser} />
                <h2>{selectedUser.fullName || 'Chưa cập nhật'}</h2>
                <div className="a08-profile-badges">
                  <Badge variant="neutral">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      person
                    </span>
                    {getUserKindLabel(selectedUser)}
                  </Badge>
                  {selectedUser.studentCode && <Badge variant="success">{selectedUser.studentCode}</Badge>}
                </div>

                <dl className="a08-profile-info">
                  <div>
                    <dt>Lớp / Khoa</dt>
                    <dd>{selectedUser.className || 'Chưa cập nhật'}</dd>
                  </div>
                  <div>
                    <dt>Số điện thoại</dt>
                    <dd>{selectedUser.phone || 'Chưa cập nhật'}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{selectedUser.email || 'Chưa cập nhật'}</dd>
                  </div>
                </dl>
              </section>

              <section className="a08-stat-grid" aria-label="Thống kê booking">
                <div className="a08-total-stat">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    fact_check
                  </span>
                  <strong>{formatNumber(selectedUser.totalBookingCount)}</strong>
                  <span>Tổng lượt đặt</span>
                </div>
                <div className="a08-side-stats">
                  <div>
                    <span>Đang chờ</span>
                    <Badge variant="neutral">{formatNumber(selectedUser.pendingBookingCount)}</Badge>
                  </div>
                  <div>
                    <span>Đã duyệt</span>
                    <Badge variant="success">{formatNumber(selectedUser.approvedBookingCount)}</Badge>
                  </div>
                </div>
              </section>

              <section className="a08-history-card">
                <header>
                  <h2>Lịch sử đặt gần đây</h2>
                </header>

                {bookingsError && (
                  <div className="a08-error" role="alert">
                    {bookingsError}
                  </div>
                )}

                {loadingBookings ? (
                  <div className="a08-loading">Đang tải lịch sử đặt phòng...</div>
                ) : recentBookings.length > 0 ? (
                  <div className="a08-history-list">
                    {recentBookings.map((booking) => {
                      const statusMeta = getStatusMeta(booking.status)
                      const primaryText = booking.roomName || booking.roomCode || booking.title || booking.bookingCode

                      return (
                        <article className="a08-history-item" key={booking.id || booking.bookingCode}>
                          <span className="a08-history-icon material-symbols-outlined" aria-hidden="true">
                            meeting_room
                          </span>
                          <div>
                            <h3>{primaryText || 'Booking'}</h3>
                            {booking.title && primaryText !== booking.title && <p>{booking.title}</p>}
                            <small>{formatDateTimeRange(booking.startTime, booking.endTime)}</small>
                            <span className="a08-history-badges">
                              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                              <Badge variant="neutral">{getBookingForLabel(booking)}</Badge>
                            </span>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <p className="a08-empty-history">Chưa có lịch sử đặt phòng.</p>
                )}

                <div className="a08-history-footer">
                  <Button fullWidth onClick={() => goToHistory(selectedUser)} type="button" variant="outline">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      history
                    </span>
                    Xem lịch sử đặt phòng
                  </Button>
                </div>
              </section>
            </>
          ) : (
            <section className="a08-profile-card">
              <p className="a08-empty-history">Chọn một người dùng để xem chi tiết.</p>
            </section>
          )}
        </aside>
      </div>
    </section>
  )
}
