import { useEffect, useMemo, useState } from 'react'
import { createBooking } from '../../api/bookings'
import { getRoomDetail } from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import { Button, Select, TextInput, useToast } from '../../components/common'
import '../../styles/student-create-booking.css'

const BOOKING_FOR_OPTIONS = [
  { value: 'INDIVIDUAL', label: 'Cá nhân' },
  { value: 'STUDY_GROUP', label: 'Nhóm học tập' },
  { value: 'CLUB', label: 'Câu lạc bộ' },
]

function todayIsoDate() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getQueryParams() {
  return new URLSearchParams(window.location.search)
}

function toOffsetDateTime(date, time) {
  return `${date}T${time}:00+07:00`
}

function initialValuesFromQuery() {
  const query = getQueryParams()

  return {
    date: query.get('date') || todayIsoDate(),
    startTime: query.get('startTime') || '08:00',
    endTime: query.get('endTime') || '10:00',
    bookingFor: 'STUDY_GROUP',
    groupName: 'Nhóm OOP 03',
    attendeeCount: '8',
    title: 'Họp nhóm bài tập lớn OOP',
    purpose:
      'Họp nhóm hoàn thiện bài tập lớn môn Lập trình hướng đối tượng và chuẩn bị slide thuyết trình.',
  }
}

function validate(values, room) {
  const errors = {}

  if (!room?.id) errors.room = 'Vui lòng chọn phòng.'
  if (!values.date) errors.date = 'Vui lòng chọn ngày đặt.'
  if (!values.startTime) errors.startTime = 'Vui lòng chọn giờ bắt đầu.'
  if (!values.endTime) errors.endTime = 'Vui lòng chọn giờ kết thúc.'
  if (values.startTime && values.endTime && values.endTime <= values.startTime) {
    errors.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.'
  }

  if (!values.bookingFor) errors.bookingFor = 'Vui lòng chọn loại đặt phòng.'
  if (values.bookingFor !== 'INDIVIDUAL' && !values.groupName.trim()) {
    errors.groupName = 'Vui lòng nhập tên nhóm/CLB.'
  }

  const attendeeCount = Number(values.attendeeCount)
  if (!values.attendeeCount) {
    errors.attendeeCount = 'Vui lòng nhập số người tham gia.'
  } else if (!Number.isInteger(attendeeCount) || attendeeCount <= 0) {
    errors.attendeeCount = 'Số người tham gia phải lớn hơn 0.'
  } else if (room?.capacity && attendeeCount > room.capacity) {
    errors.attendeeCount = `Số người không được vượt quá sức chứa ${room.capacity} người.`
  }

  if (!values.title.trim()) errors.title = 'Vui lòng nhập tiêu đề.'
  if (!values.purpose.trim()) errors.purpose = 'Vui lòng nhập mục đích sử dụng.'

  return errors
}

function roomStatusLabel(room) {
  if (room?.status === 'AVAILABLE') return 'Có thể đặt'
  if (room?.status === 'MAINTENANCE') return 'Đang bảo trì'
  if (room?.status === 'INACTIVE') return 'Ngưng sử dụng'
  return room?.status || 'Không xác định'
}

export default function StudentCreateBookingPage({ navigate }) {
  const { accessToken } = useAuth()
  const { showToast } = useToast()
  const [values, setValues] = useState(initialValuesFromQuery)
  const [errors, setErrors] = useState({})
  const [room, setRoom] = useState(null)
  const [loadingRoom, setLoadingRoom] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [formError, setFormError] = useState('')

  const roomId = useMemo(() => getQueryParams().get('roomId'), [])
  const showGroupName = values.bookingFor !== 'INDIVIDUAL'

  useEffect(() => {
    let active = true

    async function loadRoom() {
      if (!accessToken || !roomId) {
        setLoadingRoom(false)
        return
      }

      setLoadingRoom(true)

      try {
        const detail = await getRoomDetail(accessToken, roomId)
        if (active) {
          setRoom(detail)
        }
      } catch {
        if (active) {
          setRoom(null)
        }
      } finally {
        if (active) {
          setLoadingRoom(false)
        }
      }
    }

    loadRoom()

    return () => {
      active = false
    }
  }, [accessToken, roomId])

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setFormError('')
  }

  function goBack() {
    if (room?.id) {
      navigate(`/student/rooms/${room.id}`)
      return
    }

    navigate('/student/rooms')
  }

  function goToBookings() {
    navigate('/student/bookings')
  }

  function checkSchedule() {
    if (room?.id) {
      navigate(`/student/rooms/${room.id}`)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validate(values, room)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setFormError('')

    const payload = {
      roomId: room.id,
      bookingFor: values.bookingFor,
      groupName: showGroupName ? values.groupName.trim() : null,
      attendeeCount: Number(values.attendeeCount),
      title: values.title.trim(),
      purpose: values.purpose.trim(),
      startTime: toOffsetDateTime(values.date, values.startTime),
      endTime: toOffsetDateTime(values.date, values.endTime),
    }

    try {
      await createBooking(accessToken, payload)
      setSubmitSuccess(true)
      showToast({
        message: 'Yêu cầu của bạn đang chờ quản trị viên duyệt.',
        title: 'Đã gửi yêu cầu đặt phòng',
        variant: 'success',
      })
    } catch (error) {
      setFormError(error?.message || 'Không thể gửi yêu cầu đặt phòng.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="u05-page" aria-label="Tạo yêu cầu đặt phòng">
      <nav className="u05-breadcrumb" aria-label="Đường dẫn">
        <button type="button" onClick={() => navigate('/student/rooms')}>
          Tìm phòng
        </button>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <button type="button" onClick={goBack}>
          {room?.name || 'Phòng'}
        </button>
        <span className="material-symbols-outlined" aria-hidden="true">
          chevron_right
        </span>
        <span>Tạo yêu cầu</span>
      </nav>

      {submitSuccess && (
        <div className="u05-success" role="status">
          <span className="material-symbols-outlined" aria-hidden="true">
            check_circle
          </span>
          Đã gửi yêu cầu đặt phòng. Yêu cầu của bạn đang chờ quản trị viên duyệt.
        </div>
      )}

      <div className="u05-layout">
        <div className="u05-main-column">
          <div className="u05-title-row">
            <button className="u05-back-button" onClick={goBack} type="button" aria-label="Quay lại">
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <h1>Tạo yêu cầu đặt phòng</h1>
          </div>

          <form className="u05-form-card" onSubmit={handleSubmit}>
            {formError && <p className="u05-form-error">{formError}</p>}
            {errors.room && <p className="u05-form-error">{errors.room}</p>}

            <div className="u05-form-section u05-time-grid">
              <TextInput
                error={errors.date}
                id="u05-date"
                label="Ngày đặt"
                onChange={(event) => updateField('date', event.target.value)}
                type="date"
                value={values.date}
              />
              <TextInput
                error={errors.startTime}
                id="u05-start-time"
                label="Giờ bắt đầu"
                onChange={(event) => updateField('startTime', event.target.value)}
                type="time"
                value={values.startTime}
              />
              <TextInput
                error={errors.endTime}
                id="u05-end-time"
                label="Giờ kết thúc"
                onChange={(event) => updateField('endTime', event.target.value)}
                type="time"
                value={values.endTime}
              />
              <button className="u05-check-schedule" onClick={checkSchedule} type="button">
                <span className="material-symbols-outlined" aria-hidden="true">
                  calendar_month
                </span>
                Kiểm tra lịch
              </button>
            </div>

            <div className="u05-form-section u05-detail-grid">
              <Select
                error={errors.bookingFor}
                id="u05-booking-for"
                label="Loại đặt phòng"
                onChange={(event) => updateField('bookingFor', event.target.value)}
                value={values.bookingFor}
              >
                {BOOKING_FOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>

              {showGroupName && (
                <TextInput
                  error={errors.groupName}
                  id="u05-group-name"
                  label="Tên nhóm/CLB"
                  onChange={(event) => updateField('groupName', event.target.value)}
                  value={values.groupName}
                />
              )}

              <div className="u05-full-row">
                <TextInput
                  error={errors.title}
                  id="u05-title"
                  label="Tiêu đề"
                  onChange={(event) => updateField('title', event.target.value)}
                  value={values.title}
                />
              </div>

              <div className="u05-full-row">
                <TextInput
                  error={errors.attendeeCount}
                  id="u05-attendee-count"
                  label="Số người"
                  min="1"
                  onChange={(event) => updateField('attendeeCount', event.target.value)}
                  type="number"
                  value={values.attendeeCount}
                />
              </div>

              <label className="common-field u05-full-row" htmlFor="u05-purpose">
                <span className="common-field-label-row">
                  <span>
                    Mục đích sử dụng <span className="u05-required">*</span>
                  </span>
                </span>
                <textarea
                  aria-describedby={errors.purpose ? 'u05-purpose-error' : undefined}
                  aria-invalid={Boolean(errors.purpose)}
                  className={
                    errors.purpose
                      ? 'common-field-control common-field-control-error u05-textarea'
                      : 'common-field-control u05-textarea'
                  }
                  id="u05-purpose"
                  onChange={(event) => updateField('purpose', event.target.value)}
                  rows="4"
                  value={values.purpose}
                />
                {errors.purpose && (
                  <span className="common-field-error" id="u05-purpose-error">
                    {errors.purpose}
                  </span>
                )}
              </label>
            </div>

            <div className="u05-actions">
              <Button onClick={goBack} type="button" variant="outline">
                Hủy
              </Button>
              <Button disabled={submitting || loadingRoom} type="submit">
                {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </Button>
            </div>
          </form>
        </div>

        <aside className="u05-room-panel" aria-label="Thông tin phòng">
          <h2>Thông tin phòng</h2>
          {loadingRoom ? (
            <p className="u05-muted">Đang tải thông tin phòng...</p>
          ) : room ? (
            <>
              <div className="u05-room-summary">
                <div className="u05-room-thumb" aria-hidden="true" />
                <div>
                  <h3>{room.name}</h3>
                  <span className="u05-status-badge">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      check_circle
                    </span>
                    {roomStatusLabel(room)}
                  </span>
                </div>
              </div>

              <dl className="u05-room-meta">
                <div>
                  <dt>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      group
                    </span>
                    Sức chứa
                  </dt>
                  <dd>{room.capacity} người</dd>
                </div>
                <div>
                  <dt>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      domain
                    </span>
                    Vị trí
                  </dt>
                  <dd>{room.building || room.location || 'Chưa cập nhật'}</dd>
                </div>
                <div>
                  <dt>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      desktop_windows
                    </span>
                    Thiết bị
                  </dt>
                  <dd>{room.equipment || 'Chưa cập nhật'}</dd>
                </div>
              </dl>

              <div className="u05-room-note">
                <span className="material-symbols-outlined" aria-hidden="true">
                  info
                </span>
                Vui lòng kiểm tra kỹ thông tin phòng trước khi gửi yêu cầu. Sức chứa của phòng là{' '}
                {room.capacity} người.
              </div>
            </>
          ) : (
            <p className="u05-muted">Không tìm thấy phòng được chọn.</p>
          )}
        </aside>
      </div>

      {submitSuccess && (
        <div className="u05-confirm-card" role="status">
          <h2>Đã gửi yêu cầu đặt phòng</h2>
          <p>Yêu cầu của bạn đang chờ admin duyệt. Bạn có thể theo dõi trong Lịch đặt của tôi.</p>
          <Button onClick={goToBookings}>Xem lịch đặt của tôi</Button>
        </div>
      )}
    </section>
  )
}
