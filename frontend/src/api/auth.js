const JSON_HEADERS = {
  'Content-Type': 'application/json',
}

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

async function readJson(response) {
  const text = await response.text()

  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function requestJson(path, options = {}) {
  const response = await fetch(path, options)
  const payload = await readJson(response)

  if (!response.ok) {
    const message = payload?.error?.message || 'Không thể xử lý yêu cầu.'
    throw new ApiError(message, response.status, payload)
  }

  return payload
}

export function login({ email, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: JSON_HEADERS,
    body: JSON.stringify({ email, password }),
  })
}

export function register(payload) {
  return requestJson('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  })
}

export function refreshSession() {
  return requestJson('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
  })
}

export function logout() {
  return requestJson('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  })
}

export function getCurrentUser(accessToken) {
  return requestJson('/api/users/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })
}
