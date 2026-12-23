import { apiRequest } from './client.js'

function toQueryString(params = {}) {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

function basePrefix(admin = false) {
  return admin ? '/api/v1/admin/blog' : '/api/v1/blog-manager'
}

export const blogKeys = {
  all: ['blog-cms'],
  dashboard: () => ['blog-cms', 'dashboard'],
  posts: (scope = 'blog-manager', filters = {}) => ['blog-cms', scope, 'posts', filters],
  post: (scope = 'blog-manager', id) => ['blog-cms', scope, 'post', String(id)],
  preview: (scope = 'blog-manager', id) => ['blog-cms', scope, 'preview', String(id)],
  history: (scope = 'blog-manager', id) => ['blog-cms', scope, 'history', String(id)],
  categories: (scope = 'blog-manager') => ['blog-cms', scope, 'categories'],
  media: (filters = {}) => ['blog-cms', 'media', filters],
  landingNews: (scope = 'blog-manager') => ['blog-cms', scope, 'landing-news'],
  activity: (scope = 'blog-manager', filters = {}) => ['blog-cms', scope, 'activity', filters],
}

export function getProtectedMediaUrl(mediaId, { admin = false } = {}) {
  if (!mediaId) return null
  return `${basePrefix(admin)}/media/${mediaId}/content`
}

export function fetchBlogManagerDashboard() {
  return apiRequest('/api/v1/blog-manager/dashboard', { method: 'GET' })
}

export function fetchBlogPosts(filters = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts${toQueryString(filters)}`, { method: 'GET' })
}

export function createBlogPost(payload) {
  return apiRequest('/api/v1/blog-manager/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchBlogPost(id, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}`, { method: 'GET' })
}

export function updateBlogPost(id, payload) {
  return apiRequest(`/api/v1/blog-manager/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchBlogPostPreview(id, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/preview`, { method: 'GET' })
}

export function publishBlogPost(id, payload = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/publish`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function unpublishBlogPost(id, payload = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/unpublish`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function archiveBlogPost(id, payload = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/archive`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteBlogPost(id, payload = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}`, {
    method: 'DELETE',
    body: JSON.stringify(payload),
  })
}

export function restoreBlogPost(id, payload = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/restore`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchBlogPostHistory(id, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/history`, { method: 'GET' })
}

export function fetchBlogCategories({ admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/categories`, { method: 'GET' })
}

export function createBlogCategory(payload) {
  return apiRequest('/api/v1/blog-manager/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBlogCategory(id, payload) {
  return apiRequest(`/api/v1/blog-manager/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchBlogMedia(filters = {}) {
  return apiRequest(`/api/v1/blog-manager/media${toQueryString(filters)}`, { method: 'GET' })
}

export function uploadBlogMedia({ file, altText, caption = '', imageCredit = '' }) {
  const form = new FormData()
  form.append('altText', altText)
  if (caption) form.append('caption', caption)
  if (imageCredit) form.append('imageCredit', imageCredit)
  form.append('file', file)
  return apiRequest('/api/v1/blog-manager/media', {
    method: 'POST',
    body: form,
  })
}

export function updateBlogMedia(id, payload) {
  return apiRequest(`/api/v1/blog-manager/media/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteBlogMedia(id) {
  return apiRequest(`/api/v1/blog-manager/media/${id}`, { method: 'DELETE' })
}

export function fetchLandingNews({ admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/landing-news`, { method: 'GET' })
}

export function updatePostPlacement(id, payload, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/posts/${id}/placement`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchBlogActivity(filters = {}, { admin = false } = {}) {
  return apiRequest(`${basePrefix(admin)}/activity${toQueryString(filters)}`, { method: 'GET' })
}
