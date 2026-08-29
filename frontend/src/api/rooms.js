import { getAuthHeader, requestJson } from './http'

const TIME_ONLY_PATTERN = /^\d{2}:\d{2}(?::\d{2})?$/
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const OFFSET_DATETIME_PATTERN = /(?:Z|[+-]\d{2}:\d{2})$/

function pad2(value) {
  return String(value).padStart(2, '0')
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function toOffsetDateTimeParam(date, time) {
  if (!time) return ''

  const value = String(time).trim()
  if (!value) return ''

  if (!TIME_ONLY_PATTERN.test(value) || !date) {
    return value
  }

  const normalizedTime = value.length === 5 ? `${value}:00` : value
  return `${date}T${normalizedTime}+07:00`
}

function normalizeOffsetDateTimeParam(value, fallbackTime) {
  if (!value) return ''

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    return `${toDateKey(value)}T${fallbackTime}+07:00`
  }

  const text = String(value).trim()
  if (!text) return ''
  if (DATE_ONLY_PATTERN.test(text)) return `${text}T${fallbackTime}+07:00`
  if (text.includes('T') && !OFFSET_DATETIME_PATTERN.test(text)) return `${text}+07:00`

  return text
}

function buildSearchQuery(params = {}) {
  const query = new URLSearchParams()
  const date = params.date ? String(params.date).trim() : ''

  if (date) query.set('date', date)
  if (params.startTime) query.set('startTime', toOffsetDateTimeParam(date, params.startTime))
  if (params.endTime) query.set('endTime', toOffsetDateTimeParam(date, params.endTime))
  if (params.capacity) query.set('capacity', String(params.capacity))
  if (params.roomTypeId) query.set('roomTypeId', String(params.roomTypeId))
  if (params.status) query.set('status', params.status)
  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.size !== undefined) query.set('size', String(params.size))
  if (params.sort) query.set('sort', params.sort)
  if (params.sortDir) query.set('sortDir', params.sortDir)

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

function buildAdminRoomsQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.roomTypeId) query.set('roomTypeId', String(params.roomTypeId))
  if (params.status) query.set('status', params.status)
  if (params.minCapacity) query.set('minCapacity', String(params.minCapacity))
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.size !== undefined) query.set('size', String(params.size))
  if (params.sort) query.set('sort', params.sort)
  if (params.sortDir) query.set('sortDir', params.sortDir)

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

function buildScheduleQuery(params = {}) {
  const query = new URLSearchParams()
  const from = normalizeOffsetDateTimeParam(params?.from, '00:00:00')
  const to = normalizeOffsetDateTimeParam(params?.to, '23:59:59')

  if (from) query.set('from', from)
  if (to) query.set('to', to)

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export function getRoomTypes(accessToken) {
  return requestJson('/api/room-types', {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function searchRooms(accessToken, params = {}) {
  return requestJson(`/api/rooms${buildSearchQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminRooms(accessToken, params = {}) {
  return requestJson(`/api/admin/rooms${buildAdminRoomsQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function updateAdminRoomStatus(accessToken, roomId, status) {
  return requestJson(`/api/admin/rooms/${roomId}/status`, {
    method: 'PATCH',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  })
}

export function createAdminRoom(accessToken, payload) {
  return requestJson('/api/admin/rooms', {
    method: 'POST',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

export function updateAdminRoom(accessToken, roomId, payload) {
  return requestJson(`/api/admin/rooms/${roomId}`, {
    method: 'PUT',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

export function getRoomDetail(accessToken, roomId) {
  return requestJson(`/api/rooms/${roomId}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getRoomSchedule(accessToken, roomId, params) {
  return requestJson(`/api/rooms/${roomId}/schedule${buildScheduleQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminRoomSchedule(accessToken, roomId, params) {
  return requestJson(`/api/admin/rooms/${roomId}/schedule${buildScheduleQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}
