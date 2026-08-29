import { getAuthHeader, requestJson } from './http'

function buildPendingBookingsQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.date) query.set('date', params.date)
  if (params.roomId) query.set('roomId', String(params.roomId))
  if (params.roomTypeId) query.set('roomTypeId', String(params.roomTypeId))
  if (params.requesterKeyword?.trim()) query.set('requesterKeyword', params.requesterKeyword.trim())
  if (params.bookingFor) query.set('bookingFor', params.bookingFor)
  if (params.hasConflict !== undefined && params.hasConflict !== '') {
    query.set('hasConflict', String(params.hasConflict))
  }

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

function buildBookingHistoryQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.status) query.set('status', params.status)
  if (params.from) query.set('from', params.from)
  if (params.to) query.set('to', params.to)
  if (params.roomId) query.set('roomId', String(params.roomId))
  if (params.requesterKeyword?.trim()) query.set('requesterKeyword', params.requesterKeyword.trim())
  if (params.bookingFor) query.set('bookingFor', params.bookingFor)

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export function getPendingBookings(accessToken, params = {}) {
  return requestJson(`/api/admin/bookings/pending${buildPendingBookingsQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminDashboard(accessToken) {
  return requestJson('/api/admin/dashboard', {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminBookingHistory(accessToken, params = {}) {
  return requestJson(`/api/admin/bookings${buildBookingHistoryQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminBookingDetail(accessToken, bookingId) {
  return requestJson(`/api/admin/bookings/${bookingId}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function approveAdminBooking(accessToken, bookingId) {
  return requestJson(`/api/admin/bookings/${bookingId}/approve`, {
    method: 'POST',
    headers: getAuthHeader(accessToken),
  })
}

export function rejectAdminBooking(accessToken, bookingId, reason) {
  return requestJson(`/api/admin/bookings/${bookingId}/reject`, {
    method: 'POST',
    headers: {
      ...getAuthHeader(accessToken),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason }),
  })
}
