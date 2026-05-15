const BASE_URL = 'http://localhost:8080/api'

function buildErrorMessage(data, fallbackMessage) {
  if (!data) return fallbackMessage
  if (typeof data === 'string') return data
  if (data.message) return data.message

  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((error) => {
      if (typeof error === 'string') return error
      return error.defaultMessage || error.message || 'Validation error'
    }).join(', ')
  }

  if (data.error) return data.error

  if (typeof data === 'object') {
    const values = Object.values(data).flat().filter(Boolean)
    if (values.length > 0) return values.join(', ')
  }

  return fallbackMessage
}

export async function api(path, options = {}) {
  const { method = 'GET', body, token } = options

  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const fallbackMessage = res.status >= 500
      ? 'Server error. Please try again in a moment.'
      : 'Request failed'
    throw new Error(buildErrorMessage(data, fallbackMessage))
  }
  return data
}
