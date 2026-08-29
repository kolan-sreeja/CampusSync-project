const JSON_HEADERS = {
  'Content-Type': 'application/json',
}

export function getAuthHeader(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
  }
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

  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    headers: options.headers || JSON_HEADERS,
    ...options,
  })

  const payload = await readJson(response)

  if (!response.ok) {
    const message = payload?.error?.message || 'Không thể xử lý yêu cầu.'
    throw new ApiError(message, response.status, payload)
  }

  return payload
}
