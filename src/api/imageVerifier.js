import { apiRequest } from './client.js'

function toQueryString(params = {}) {
  const qs = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      qs.set(key, String(val).trim())
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export function fetchImageVerifierDashboard() {
  return apiRequest('/api/v1/image-verifier/dashboard', { method: 'GET' })
}

export function fetchImageVerifierImages(params = {}) {
  return apiRequest(`/api/v1/image-verifier/images${toQueryString(params)}`, { method: 'GET' })
}

export function fetchImageVerifierImageDetail(imageId) {
  return apiRequest(`/api/v1/image-verifier/images/${imageId}`, { method: 'GET' })
}

export function approveImageVerifierImage(imageId, payload = {}) {
  return apiRequest(`/api/v1/image-verifier/images/${imageId}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function rejectImageVerifierImage(imageId, payload) {
  return apiRequest(`/api/v1/image-verifier/images/${imageId}/reject`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchImageVerifierHistory(params = {}) {
  return apiRequest(`/api/v1/image-verifier/history${toQueryString(params)}`, { method: 'GET' })
}
