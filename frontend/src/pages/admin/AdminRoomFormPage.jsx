import { useEffect, useMemo, useState } from 'react'
import {
  createAdminRoom,
  getRoomDetail,
  getRoomTypes,
  updateAdminRoom,
} from '../../api/rooms'
import { useAuth } from '../../auth/useAuth'
import { Button, Select, TextInput, useToast } from '../../components/common'
import '../../styles/admin-room-form.css'

const AMENITIES = [
  { icon: 'videocam', label: 'Máy chiếu' },
  { icon: 'border_color', label: 'Bảng trắng' },
  { icon: 'ac_unit', label: 'Điều hòa' },
  { icon: 'mic', label: 'Micro' },
  { icon: 'computer', label: 'Máy tính' },
  { icon: 'wifi', label: 'Wi-Fi' },
]

const BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C', 'Tòa D']
const FLOORS = ['Tầng trệt', 'Tầng 1', 'Tầng 2', 'Tầng 3']

const STATUS_OPTIONS = [
  { label: 'Có thể đặt', value: 'AVAILABLE' },
  { label: 'Đang bảo trì', value: 'MAINTENANCE' },
  { label: 'Ngưng sử dụng', value: 'INACTIVE' },
]

const DEFAULT_VALUES = {
  areaSquareMeters: '',
  building: 'Tòa nhà A',
  capacity: '40',
  code: '',
  description: '',
  equipment: ['Máy chiếu', 'Bảng trắng', 'Điều hòa', 'Wi-Fi'],
  floor: 'Tầng trệt',
  name: '',
  roomTypeId: '',
  status: 'AVAILABLE',
}

function getRoomTypeName(roomTypes, roomTypeId) {
  return roomTypes.find((roomType) => String(roomType.id) === String(roomTypeId))?.name || 'Loại phòng'
}

function buildValuesFromRoom(room) {
  const equipment = room.equipment
    ? room.equipment
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : DEFAULT_VALUES.equipment

  return {
    areaSquareMeters: room.areaSquareMeters ? String(room.areaSquareMeters) : '',
    building: room.building || DEFAULT_VALUES.building,
    capacity: room.capacity ? String(room.capacity) : '',
    code: room.code || '',
    description: room.description || '',
    equipment,
    floor: room.floor || DEFAULT_VALUES.floor,
    name: room.name || '',
    roomTypeId: room.roomTypeId || room.roomType?.id || '',
    status: room.status || 'AVAILABLE',
  }
}

function validate(values, isEditMode) {
  const errors = {}
  const capacity = Number(values.capacity)

  if (!values.code.trim()) errors.code = 'Vui lòng nhập mã phòng.'
  if (!values.name.trim()) errors.name = 'Vui lòng nhập tên phòng.'
  if (!values.roomTypeId) errors.roomTypeId = 'Vui lòng chọn loại phòng.'
  if (!values.capacity || Number.isNaN(capacity) || capacity <= 0) {
    errors.capacity = 'Sức chứa phòng phải lớn hơn 0.'
  }

  if (!isEditMode) {
    // TODO: check duplicate code
  }

  return errors
}

export default function AdminRoomFormPage({ navigate, routeParams = {} }) {
  const { accessToken } = useAuth()
  const { showToast } = useToast()
  const isEditMode = Boolean(routeParams.roomId)
  const [values, setValues] = useState(DEFAULT_VALUES)
  const [roomTypes, setRoomTypes] = useState([])
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(isEditMode)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!accessToken) return

    async function loadInitialData() {
      setLoading(isEditMode)

      try {
        const types = await getRoomTypes(accessToken)
        setRoomTypes(Array.isArray(types) ? types : [])

        if (isEditMode) {
          const room = await getRoomDetail(accessToken, routeParams.roomId)
          if (room) setValues(buildValuesFromRoom(room))
        }
      } catch (error) {
        setFormError(error?.message || 'Không thể tải thông tin phòng.')
      } finally {
        setLoading(false)
      }
    }

    loadInitialData()
  }, [accessToken, isEditMode, routeParams.roomId])

  useEffect(() => {
    if (!values.roomTypeId && roomTypes[0]?.id) {
      setValues((current) => ({ ...current, roomTypeId: roomTypes[0].id }))
    }
  }, [roomTypes, values.roomTypeId])

  const preview = useMemo(
    () => ({
      area: values.areaSquareMeters || '45',
      building: values.building || 'Tòa nhà A',
      capacity: values.capacity || '40',
      description:
        values.description ||
        'Phòng học đa năng, phù hợp cho các lớp học lý thuyết và thảo luận nhóm nhỏ.',
      floor: values.floor || 'Tầng trệt',
      name: values.name || 'Phòng học A101',
      roomType: getRoomTypeName(roomTypes, values.roomTypeId),
      status: STATUS_OPTIONS.find((option) => option.value === values.status)?.label || 'Có thể đặt',
    }),
    [roomTypes, values],
  )

  function updateValue(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function toggleAmenity(label) {
    setValues((current) => {
      const hasAmenity = current.equipment.includes(label)
      const equipment = hasAmenity
        ? current.equipment.filter((item) => item !== label)
        : [...current.equipment, label]
      return { ...current, equipment }
    })
  }

  function goBackToRooms() {
    if (navigate) navigate('/admin/rooms')
  }

  function goToCalendar() {
    if (navigate && routeParams.roomId) {
      navigate(`/admin/room-calendar?roomId=${routeParams.roomId}`)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validate(values, isEditMode)
    setErrors(nextErrors)
    setFormError('')

    if (Object.keys(nextErrors).length > 0) return

    const payload = {
      areaSquareMeters: values.areaSquareMeters ? Number(values.areaSquareMeters) : null,
      building: values.building,
      capacity: Number(values.capacity),
      code: values.code.trim().toUpperCase(),
      description: values.description.trim(),
      equipment: values.equipment.join(', '),
      floor: values.floor,
      location: `${values.building}, ${values.floor}`,
      name: values.name.trim(),
      roomTypeId: Number(values.roomTypeId),
      status: values.status,
    }

    setSubmitting(true)

    try {
      if (isEditMode) {
        await updateAdminRoom(accessToken, routeParams.roomId, payload)
        showToast({
          message: `${payload.code} đã được cập nhật thông tin.`,
          title: 'Đã cập nhật phòng',
          variant: 'success',
        })
      } else {
        await createAdminRoom(accessToken, payload)
        showToast({
          message: `${payload.code} đã được thêm vào danh sách phòng.`,
          title: 'Đã thêm phòng',
          variant: 'success',
        })
      }
      goBackToRooms()
    } catch (error) {
      const message = error?.message || 'Không thể lưu phòng.'
      setFormError(message)
      showToast({
        message,
        title: isEditMode ? 'Cập nhật phòng thất bại' : 'Thêm phòng thất bại',
        variant: 'danger',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <section className="a05-page" aria-label="Thêm / Sửa phòng">
        <p className="a05-loading">Đang tải thông tin phòng...</p>
      </section>
    )
  }

  return (
    <section className="a05-page" aria-labelledby="admin-room-form-title">
      <div className="a05-heading-row">
        <div>
          <h1 id="admin-room-form-title">{isEditMode ? 'Sửa thông tin phòng' : 'Thêm phòng mới'}</h1>
          <p>Thiết lập thông tin cơ bản, trạng thái và trang thiết bị của phòng.</p>
        </div>
        {isEditMode && (
          <Button onClick={goToCalendar} type="button" variant="outline">
            Xem lịch phòng
          </Button>
        )}
      </div>

      <div className="a05-layout">
        <form className="a05-form-card" onSubmit={handleSubmit}>
          {formError && <p className="a05-error">{formError}</p>}

          <div className="a05-grid two-columns">
            <TextInput
              error={errors.code}
              helperText={isEditMode ? 'Mã phòng không thể thay đổi.' : undefined}
              id="a05-code"
              label="Mã phòng"
              onChange={(event) => updateValue('code', event.target.value)}
              readOnly={isEditMode}
              required
              value={values.code}
            />
            <TextInput
              error={errors.name}
              id="a05-name"
              label="Tên phòng"
              onChange={(event) => updateValue('name', event.target.value)}
              required
              value={values.name}
            />
          </div>

          <div className="a05-grid two-columns">
            <Select
              id="a05-building"
              label="Tòa nhà"
              onChange={(event) => updateValue('building', event.target.value)}
              value={values.building}
            >
              {BUILDINGS.map((building) => (
                <option key={building} value={building}>
                  {building}
                </option>
              ))}
            </Select>

            <Select
              id="a05-floor"
              label="Tầng"
              onChange={(event) => updateValue('floor', event.target.value)}
              value={values.floor}
            >
              {FLOORS.map((floor) => (
                <option key={floor} value={floor}>
                  {floor}
                </option>
              ))}
            </Select>
          </div>

          <div className="a05-grid two-columns">
            <Select
              error={errors.roomTypeId}
              id="a05-room-type"
              label="Loại phòng"
              onChange={(event) => updateValue('roomTypeId', event.target.value)}
              value={values.roomTypeId}
            >
              <option value="">Chọn loại phòng</option>
              {roomTypes.map((roomType) => (
                <option key={roomType.id} value={roomType.id}>
                  {roomType.name}
                </option>
              ))}
            </Select>

            <TextInput
              error={errors.capacity}
              id="a05-capacity"
              label="Sức chứa (người)"
              min="1"
              onChange={(event) => updateValue('capacity', event.target.value)}
              required
              type="number"
              value={values.capacity}
            />
          </div>

          <div className="a05-grid two-columns">
            <TextInput
              id="a05-area"
              label="Diện tích (m²)"
              min="0"
              onChange={(event) => updateValue('areaSquareMeters', event.target.value)}
              optional
              type="number"
              value={values.areaSquareMeters}
            />
          </div>

          <fieldset className="a05-status-group">
            <legend>Trạng thái</legend>
            <div>
              {STATUS_OPTIONS.map((status) => (
                <label key={status.value}>
                  <input
                    checked={values.status === status.value}
                    name="a05-status"
                    onChange={() => updateValue('status', status.value)}
                    type="radio"
                  />
                  <span>{status.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <hr />

          <fieldset className="a05-amenities">
            <legend>Trang thiết bị</legend>
            <div>
              {AMENITIES.map((amenity) => (
                <label key={amenity.label}>
                  <input
                    checked={values.equipment.includes(amenity.label)}
                    onChange={() => toggleAmenity(amenity.label)}
                    type="checkbox"
                  />
                  <span>{amenity.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="a05-textarea-field" htmlFor="a05-description">
            <span>Mô tả thêm</span>
            <textarea
              id="a05-description"
              onChange={(event) => updateValue('description', event.target.value)}
              placeholder="Nhập thông tin chi tiết về phòng..."
              rows="4"
              value={values.description}
            />
          </label>

          <div className="a05-form-actions">
            <Button onClick={goBackToRooms} type="button" variant="outline">
              Hủy
            </Button>
            <Button disabled={submitting} type="submit">
              {submitting ? 'Đang lưu...' : isEditMode ? 'Lưu thay đổi' : 'Lưu phòng'}
            </Button>
          </div>
        </form>

        <aside className="a05-preview-panel" aria-label="Xem trước hiển thị phía sinh viên">
          <div className="a05-preview-heading">
            <span className="material-symbols-outlined" aria-hidden="true">
              visibility
            </span>
            <h2>Xem trước hiển thị phía sinh viên</h2>
          </div>

          <article className="a05-preview-card">
            <div className="a05-preview-image">
              <img
                alt="Hình ảnh phòng học"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuB9MCT5qpTpR5hSkQFDPbtD-xMo2RsB4GbmJwDTzDadpIJK_nx8cfP4qsYAM20WPIK_5xY16322u2IMWCIGSsZdk_iZEFhPj0ePtX_diqPDGvJFFvzPJ8MN4oc10fsps35bF2mWQxNAAai-uG9zInCMosxUHDDuPst-gZChiZlJ0HOuyAGJ6Ej0HtO9yGSFamaqthODJy5gr_GZlPFNJdtJlgeFst4tnuJzf2dfZ4bRWgul8UbMcQZap1oNZvb8Ff8isvbX6Tz0nwo"
              />
              <span>{preview.status}</span>
            </div>
            <div className="a05-preview-content">
              <p>
                {preview.building} • {preview.floor}
              </p>
              <h3>{preview.name}</h3>
              <p>{preview.description}</p>

              <div className="a05-preview-meta">
                <span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    group
                  </span>
                  {preview.capacity} người
                </span>
                <span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    square_foot
                  </span>
                  {preview.area} m²
                </span>
              </div>

              <div className="a05-preview-chips">
                {values.equipment.slice(0, 6).map((item) => {
                  const amenity = AMENITIES.find((option) => option.label === item)
                  return (
                    <span key={item}>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {amenity?.icon || 'check'}
                      </span>
                      {item}
                    </span>
                  )
                })}
              </div>
            </div>
          </article>

          <p>Giao diện hiển thị trên ứng dụng của sinh viên.</p>
        </aside>
      </div>
    </section>
  )
}
