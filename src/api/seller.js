import { apiRequest } from './client.js'

export function fetchSellerDashboard() {
  return apiRequest('/api/v1/seller/dashboard', { method: 'GET' })
}

export function fetchSellerProfile() {
  return apiRequest('/api/v1/seller/profile', { method: 'GET' })
}

export function updateSellerProfile(payload) {
  return apiRequest('/api/v1/seller/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchSellerVerification() {
  return apiRequest('/api/v1/seller/verification', { method: 'GET' })
}

export function updateSellerVerificationBusiness(payload) {
  return apiRequest('/api/v1/seller/verification/business', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function uploadSellerKycDocument({ docType, file }) {
  const formData = new FormData()
  formData.append('docType', docType)
  formData.append('file', file)
  return apiRequest('/api/v1/seller/verification/documents', {
    method: 'POST',
    body: formData,
  })
}

export function replaceSellerKycDocument(documentId, { docType, file }) {
  const formData = new FormData()
  formData.append('docType', docType)
  formData.append('file', file)
  return apiRequest(`/api/v1/seller/verification/documents/${documentId}`, {
    method: 'PUT',
    body: formData,
  })
}

export function deleteSellerKycDocument(documentId) {
  return apiRequest(`/api/v1/seller/verification/documents/${documentId}`, {
    method: 'DELETE',
  })
}

export function submitSellerVerification(payload) {
  return apiRequest('/api/v1/seller/verification/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchSellerCategories() {
  return apiRequest('/api/v1/seller/categories', { method: 'GET' })
}

export function fetchSellerCategoryRequests() {
  return apiRequest('/api/v1/seller/category-requests', { method: 'GET' })
}

export function createSellerCategoryRequest(payload) {
  return apiRequest('/api/v1/seller/category-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchSellerCatalogOptions() {
  return apiRequest('/api/v1/seller/catalog-options', { method: 'GET' })
}

export function fetchSellerProducts({ page = 1, pageSize = 10, status = 'all', q = '' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), status, q })
  return apiRequest(`/api/v1/seller/products?${params.toString()}`, {
    method: 'GET',
  })
}

export function fetchSellerProductDetail(id) {
  return apiRequest(`/api/v1/seller/products/${id}`, { method: 'GET' })
}

export function createSellerProduct(payload) {
  return apiRequest('/api/v1/seller/products', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateSellerProduct(id, payload) {
  return apiRequest(`/api/v1/seller/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function updateSellerProductStock(id, payload) {
  return apiRequest(`/api/v1/seller/products/${id}/stock`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function upsertSellerProductSpec(id, payload) {
  return apiRequest(`/api/v1/seller/products/${id}/specifications`, { method: 'POST', body: JSON.stringify(payload) })
}

export function deleteSellerProductSpec(id, specId) {
  return apiRequest(`/api/v1/seller/products/${id}/specifications/${specId}`, { method: 'DELETE' })
}

export function uploadSellerProductImage(id, { file, altText = '', isPrimary = false }) {
  const formData = new FormData()
  formData.append('altText', altText)
  formData.append('isPrimary', isPrimary ? 'true' : 'false')
  formData.append('file', file)
  return apiRequest(`/api/v1/seller/products/${id}/images`, { method: 'POST', body: formData })
}

export function replaceSellerProductImage(id, imageId, { file, altText = '' }) {
  const formData = new FormData()
  formData.append('altText', altText)
  formData.append('file', file)
  return apiRequest(`/api/v1/seller/products/${id}/images/${imageId}/replace`, { method: 'POST', body: formData })
}

export function updateSellerProductImage(id, imageId, payload) {
  return apiRequest(`/api/v1/seller/products/${id}/images/${imageId}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function deleteSellerProductImage(id, imageId) {
  return apiRequest(`/api/v1/seller/products/${id}/images/${imageId}`, { method: 'DELETE' })
}

export function proposeSellerProductSubsidy(id, schemeId) {
  return apiRequest(`/api/v1/seller/products/${id}/subsidies`, { method: 'POST', body: JSON.stringify({ schemeId }) })
}

export function removeSellerProductSubsidy(id, schemeId) {
  return apiRequest(`/api/v1/seller/products/${id}/subsidies/${schemeId}`, { method: 'DELETE' })
}

export function submitSellerProduct(id) {
  return apiRequest(`/api/v1/seller/products/${id}/submit`, { method: 'POST' })
}

export function publishSellerProduct(id) {
  return apiRequest(`/api/v1/seller/products/${id}/publish`, { method: 'POST' })
}

export function unpublishSellerProduct(id) {
  return apiRequest(`/api/v1/seller/products/${id}/unpublish`, { method: 'POST' })
}

export function archiveSellerProduct(id) {
  return apiRequest(`/api/v1/seller/products/${id}/archive`, { method: 'POST' })
}

export function fetchSellerInventory({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/seller/inventory?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function fetchSellerOrders({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/seller/orders?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function fetchSellerOrderDetail(id) {
  return apiRequest(`/api/v1/seller/orders/${id}`, { method: 'GET' })
}

export function acceptSellerOrder(id, payload = {}) {
  return apiRequest(`/api/v1/seller/orders/${id}/accept`, { method: 'POST', body: JSON.stringify(payload) })
}

export function rejectSellerOrder(id, payload) {
  return apiRequest(`/api/v1/seller/orders/${id}/reject`, { method: 'POST', body: JSON.stringify(payload) })
}

export function packSellerOrder(id, payload = {}) {
  return apiRequest(`/api/v1/seller/orders/${id}/pack`, { method: 'POST', body: JSON.stringify(payload) })
}

export function shipSellerOrder(id, payload) {
  return apiRequest(`/api/v1/seller/orders/${id}/ship`, { method: 'POST', body: JSON.stringify(payload) })
}

export function deliverSellerOrder(id, payload = {}) {
  return apiRequest(`/api/v1/seller/orders/${id}/deliver`, { method: 'POST', body: JSON.stringify(payload) })
}

export function fetchSellerEarnings({ from = '', to = '', page = 1, pageSize = 15 } = {}) {
  const qs = new URLSearchParams()
  if (from) qs.set('from', from)
  if (to) qs.set('to', to)
  qs.set('page', String(page))
  qs.set('pageSize', String(pageSize))
  return apiRequest(`/api/v1/seller/earnings?${qs.toString()}`, { method: 'GET' })
}

export function fetchSellerNotifications({ page = 1, pageSize = 20 } = {}) {
  return apiRequest(`/api/v1/seller/notifications?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function markSellerNotificationRead(id) {
  return apiRequest(`/api/v1/seller/notifications/${id}/read`, { method: 'PATCH' })
}

export function changeSellerPassword(payload) {
  return apiRequest('/api/v1/seller/security/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchSellerDashboardSummary(range = '30d') {
  return apiRequest(`/api/v1/seller/dashboard/summary?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchSellerSalesSeries(range = '30d') {
  return apiRequest(`/api/v1/seller/dashboard/sales-series?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchSellerBestProducts(range = '30d', limit = 6) {
  return apiRequest(`/api/v1/seller/dashboard/best-products?range=${encodeURIComponent(range)}&limit=${limit}`, { method: 'GET' })
}

export function fetchSellerLowStock(limit = 10) {
  return apiRequest(`/api/v1/seller/dashboard/low-stock?limit=${limit}`, { method: 'GET' })
}

export function fetchSellerRecentOrders(limit = 8) {
  return apiRequest(`/api/v1/seller/dashboard/recent-orders?limit=${limit}`, { method: 'GET' })
}
