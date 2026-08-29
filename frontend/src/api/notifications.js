import { getAuthHeader, requestJson } from './http'

function buildNotificationsQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.limit !== undefined) query.set('limit', String(params.limit))
  if (params.read !== undefined) query.set('read', String(params.read))

  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export function getMyNotifications(accessToken, params = {}) {
  return requestJson(`/api/notifications/my${buildNotificationsQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function markNotificationAsRead(accessToken, notificationId) {
  return requestJson(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
    headers: getAuthHeader(accessToken),
  })
}

export function markAllNotificationsAsRead(accessToken) {
  return requestJson('/api/notifications/read-all', {
    method: 'PATCH',
    headers: getAuthHeader(accessToken),
  })
}
