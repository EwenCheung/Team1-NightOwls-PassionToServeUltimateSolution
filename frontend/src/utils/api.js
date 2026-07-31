const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/**
 * Generic API wrapper for all backend calls.
 * - Sends cookies (credentials: 'include')
 * - Redirects to SSO on 401
 * - Throws on non-2xx
 */

const isFormData = (v) => typeof FormData !== 'undefined' && v instanceof FormData

export async function api(path, init = {}) {
  const url = `${API_BASE_URL}${path}`
  const isFD = isFormData(init.body)

  // Build headers: only set JSON content-type when NOT FormData
  const headers = new Headers(init.headers || {})
  if (!isFD && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  // Build body: stringify objects, leave strings/FormData as-is
  let body = init.body
  if (!isFD && body && typeof body !== 'string') {
    body = JSON.stringify(body)
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers,
    body,
  })

  if (res.status === 401) {
    const err = new Error('Unauthorized')
    err.code = 401
    throw err
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API error (${res.status}): ${res.statusText} ${text}`)
  }
  return res
}

export const apiClient = {
  get: (path) => api(path, { method: 'GET' }).then((r) => r.json()),
  getBlob: (path) => api(path, { method: 'GET' }),
  post: (path, body) => api(path, { method: 'POST', body }).then((r) => r.json()),
  put: (path, body) => api(path, { method: 'PUT', body }).then((r) => r.json()),
  patch: (path, body) => api(path, { method: 'PATCH', body }).then((r) => r.json()),
  delete: (path, body) => api(path, { method: 'DELETE', body }).then((r) => r.json()),
}
