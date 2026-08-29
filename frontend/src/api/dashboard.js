import { getAuthHeader, requestJson } from './http'

export function getMyUpcomingBookings(accessToken) {
  return requestJson('/api/bookings/my?upcoming=true', {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getMyNotifications(accessToken, limit) {
  const query = new URLSearchParams()
  query.set('limit', String(limit))

  return requestJson(`/api/notifications/my?${query.toString()}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}
