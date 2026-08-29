import { getAuthHeader, requestJson } from './http'

function buildAdminUsersQuery(params = {}) {
  const query = new URLSearchParams()

  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.className?.trim()) query.set('className', params.className.trim())
  if (params.active !== undefined && params.active !== '') query.set('active', String(params.active))
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.size !== undefined) query.set('size', String(params.size))
  if (params.sort) query.set('sort', params.sort)
  if (params.sortDir) query.set('sortDir', params.sortDir)

  const queryString = query.toString()
  return queryString ? `?${queryString}` : ''
}

export function getAdminUsers(accessToken, params = {}) {
  return requestJson(`/api/admin/users${buildAdminUsersQuery(params)}`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}

export function getAdminUserBookings(accessToken, userId) {
  return requestJson(`/api/admin/users/${userId}/bookings`, {
    method: 'GET',
    headers: getAuthHeader(accessToken),
  })
}
