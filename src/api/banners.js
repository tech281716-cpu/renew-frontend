import { apiRequest } from './client.js'

export function fetchPublicLandingBanners() {
  return apiRequest('/api/v1/banners/landing', { method: 'GET' })
}

export function fetchAdminBanners({ page = 1, pageSize = 20, status = 'all' } = {}) {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status,
  })
  return apiRequest(`/api/v1/admin/banners?${qs.toString()}`, { method: 'GET' })
}

export function fetchAdminBanner(id) {
  return apiRequest(`/api/v1/admin/banners/${id}`, { method: 'GET' })
}

export function uploadAdminBanners({ files = [], title = '', altText = '', targetUrl = '', isActive = false }) {
  const formData = new FormData()
  for (const file of files) {
    formData.append('files', file)
  }
  if (title.trim()) formData.append('title', title.trim())
  if (altText.trim()) formData.append('altText', altText.trim())
  if (targetUrl.trim()) formData.append('targetUrl', targetUrl.trim())
  formData.append('isActive', isActive ? 'true' : 'false')

  return apiRequest('/api/v1/admin/banners', {
    method: 'POST',
    body: formData,
  })
}

export function updateAdminBanner(id, payload) {
  return apiRequest(`/api/v1/admin/banners/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function replaceAdminBannerImage(id, file) {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest(`/api/v1/admin/banners/${id}/image`, {
    method: 'POST',
    body: formData,
  })
}

export function activateAdminBanner(id) {
  return apiRequest(`/api/v1/admin/banners/${id}/activate`, { method: 'POST' })
}

export function deactivateAdminBanner(id) {
  return apiRequest(`/api/v1/admin/banners/${id}/deactivate`, { method: 'POST' })
}

export function reorderAdminBanners(bannerIds) {
  return apiRequest('/api/v1/admin/banners/reorder', {
    method: 'PATCH',
    body: JSON.stringify({ bannerIds }),
  })
}

export function deleteAdminBanner(id) {
  return apiRequest(`/api/v1/admin/banners/${id}`, { method: 'DELETE' })
}
