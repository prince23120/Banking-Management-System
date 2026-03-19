const BASE_URL = 'http://localhost:8080/api'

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
  if (!res.ok) throw new Error(data?.message || 'Request failed')
  return data
}
