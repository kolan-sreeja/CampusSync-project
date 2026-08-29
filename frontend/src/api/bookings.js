import { getAuthHeader, requestJson } from './http'

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function toStartOfDayParam(value) {
  if (!value) return ''
  const date = String(value).trim()
  if (!date) return ''
  return DATE_ONLY_PATTERN.test(date) ? `${date}T00:00:00+07:00` : date
}

function toEndOfDayParam(value) {
  if (!value) return ''
  const date = String(value).trim()
  if (!date) return ''
  return DATE_ONLY_PATTERN.test(date) ? `${date}T23:59:59+07:00` : date
}

function buildMyBookingsQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.status) query.set('status', params.status)
  if (params.from) query.set('from', toStartOfDayParam(params.from))
  if (params.to) query.set('to', toEndOfDayParam(params.to))
  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.upcoming !== undefined) query.set('upcoming', String(params.upcoming))

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export function createBooking(accessToken, payload) {
  return requestJson('/api/bookings', {
    method: 'POST',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

export function getMyBookings(accessToken, params = {}) {
  return requestJson(`/api/bookings/my${buildMyBookingsQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getBookingDetail(accessToken, bookingId) {
  return requestJson(`/api/bookings/${bookingId}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function cancelBooking(accessToken, bookingId, reason) {
  return requestJson(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason }),
  })
}
