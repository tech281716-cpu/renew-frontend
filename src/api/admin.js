import { apiRequest } from './client.js'

export function fetchAdminDashboard() {
  return apiRequest('/api/v1/admin/dashboard', { method: 'GET' })
}

export function fetchAdminUsers({ page = 1, pageSize = 10, q = '', role = 'all', status = 'all' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), q, role, status })
  return apiRequest(`/api/v1/admin/users?${params.toString()}`, { method: 'GET' })
}

export function fetchAdminUserDetail(id) {
  return apiRequest(`/api/v1/admin/users/${id}`, { method: 'GET' })
}

export function updateAdminUserStatus(id, payload) {
  return apiRequest(`/api/v1/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminSellers({ page = 1, pageSize = 10, q = '', kycStatus = 'all' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), q, kycStatus })
  return apiRequest(`/api/v1/admin/sellers?${params.toString()}`, { method: 'GET' })
}

export function fetchAdminSellerDetail(id) {
  return apiRequest(`/api/v1/admin/sellers/${id}`, { method: 'GET' })
}

export function approveAdminSeller(id, payload = {}) {
  return apiRequest(`/api/v1/admin/sellers/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function requestInfoAdminSeller(id, payload) {
  return apiRequest(`/api/v1/admin/sellers/${id}/request-info`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function rejectAdminSeller(id, payload) {
  return apiRequest(`/api/v1/admin/sellers/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminProducts({ page = 1, pageSize = 10, q = '', status = 'all' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), q, status })
  return apiRequest(`/api/v1/admin/products?${params.toString()}`, { method: 'GET' })
}

export function fetchAdminProductDetail(id) {
  return apiRequest(`/api/v1/admin/products/${id}`, { method: 'GET' })
}

export function approveAdminProduct(id, payload = {}) {
  return apiRequest(`/api/v1/admin/products/${id}/approve`, { method: 'POST', body: JSON.stringify(payload) })
}

export function publishAdminProduct(id, payload = {}) {
  return apiRequest(`/api/v1/admin/products/${id}/publish`, { method: 'POST', body: JSON.stringify(payload) })
}

export function rejectAdminProduct(id, payload) {
  return apiRequest(`/api/v1/admin/products/${id}/reject`, { method: 'POST', body: JSON.stringify(payload) })
}

export function unpublishAdminProduct(id, payload) {
  return apiRequest(`/api/v1/admin/products/${id}/unpublish`, { method: 'POST', body: JSON.stringify(payload) })
}

export function archiveAdminProduct(id, payload) {
  return apiRequest(`/api/v1/admin/products/${id}/archive`, { method: 'POST', body: JSON.stringify(payload) })
}

export function reviewAdminProductSubsidy(id, schemeId, payload) {
  return apiRequest(`/api/v1/admin/products/${id}/subsidies/${schemeId}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminCategories() {
  return apiRequest('/api/v1/admin/categories', { method: 'GET' })
}

export function createAdminCategory(payload) {
  return apiRequest('/api/v1/admin/categories', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateAdminCategory(id, payload) {
  return apiRequest(`/api/v1/admin/categories/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function fetchAdminBrands() {
  return apiRequest('/api/v1/admin/brands', { method: 'GET' })
}

export function createAdminBrand(payload) {
  return apiRequest('/api/v1/admin/brands', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateAdminBrand(id, payload) {
  return apiRequest(`/api/v1/admin/brands/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function fetchAdminOrders({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/admin/orders?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function fetchAdminOrderDetail(id) {
  return apiRequest(`/api/v1/admin/orders/${id}`, { method: 'GET' })
}

export function overrideAdminSuborder(suborderId, payload) {
  return apiRequest(`/api/v1/admin/suborders/${suborderId}/override`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminSubsidies() {
  return apiRequest('/api/v1/admin/subsidies', { method: 'GET' })
}

export function createAdminSubsidy(payload) {
  return apiRequest('/api/v1/admin/subsidies', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateAdminSubsidy(id, payload) {
  return apiRequest(`/api/v1/admin/subsidies/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function fetchAdminPayments({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/admin/payments?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function reconcileAdminPayment(id, payload) {
  return apiRequest(`/api/v1/admin/payments/${id}/reconcile`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminPaymentExceptions({ page = 1, pageSize = 20, status = 'all', type = 'all' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), status, type })
  return apiRequest(`/api/v1/admin/payment-exceptions?${params.toString()}`, { method: 'GET' })
}

export function resolveAdminPaymentException(id, payload) {
  return apiRequest(`/api/v1/admin/payment-exceptions/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminAuditLogs({ page = 1, pageSize = 15, action = '' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), action })
  return apiRequest(`/api/v1/admin/audit?${params.toString()}`, { method: 'GET' })
}

export function fetchAdminImageHistory(params = {}) {
  const qs = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      qs.set(key, String(val).trim())
    }
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest(`/api/v1/admin/image-history${suffix}`, { method: 'GET' })
}

export function fetchAdminRefunds({ status = 'all', q = '', page = 1, pageSize = 20 } = {}) {
  const params = new URLSearchParams({ status, q, page: String(page), pageSize: String(pageSize) })
  return apiRequest(`/api/v1/admin/refunds?${params.toString()}`, { method: 'GET' })
}

export function initiateAdminObligationRefund(obligationId) {
  return apiRequest(`/api/v1/admin/refund-obligations/${obligationId}/initiate`, { method: 'POST', body: JSON.stringify({}) })
}

export function initiateAdminExceptionRefund(exceptionId, payload) {
  return apiRequest(`/api/v1/admin/payment-exceptions/${exceptionId}/refund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function reconcileAdminRefund(refundId) {
  return apiRequest(`/api/v1/admin/refunds/${refundId}/reconcile`, { method: 'POST', body: JSON.stringify({}) })
}

export function retryAdminRefund(refundId) {
  return apiRequest(`/api/v1/admin/refunds/${refundId}/retry`, { method: 'POST', body: JSON.stringify({}) })
}

export function fetchAdminSettings() {
  return apiRequest('/api/v1/admin/settings', { method: 'GET' })
}

export function updateAdminSettings(payload) {
  return apiRequest('/api/v1/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) })
}

export function changeAdminPassword(payload) {
  return apiRequest('/api/v1/admin/security/change-password', { method: 'POST', body: JSON.stringify(payload) })
}

export function fetchAdminCategoryRequests({ status = 'all', requestType = 'all', q = '' } = {}) {
  const params = new URLSearchParams({ status, requestType, q })
  return apiRequest(`/api/v1/admin/category-requests?${params.toString()}`, { method: 'GET' })
}

export function fetchAdminCategoryRequestDetail(id) {
  return apiRequest(`/api/v1/admin/category-requests/${id}`, { method: 'GET' })
}

export function approveAdminCategoryRequest(id, payload = {}) {
  return apiRequest(`/api/v1/admin/category-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function rejectAdminCategoryRequest(id, payload) {
  return apiRequest(`/api/v1/admin/category-requests/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminSellerCategories(sellerId) {
  return apiRequest(`/api/v1/admin/sellers/${sellerId}/categories`, { method: 'GET' })
}

export function revokeAdminSellerCategory(sellerId, categoryId, payload) {
  return apiRequest(`/api/v1/admin/sellers/${sellerId}/categories/${categoryId}/revoke`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminDashboardSummary(range = '30d') {
  return apiRequest(`/api/v1/admin/dashboard/summary?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchAdminSalesSeries(range = '30d') {
  return apiRequest(`/api/v1/admin/dashboard/sales-series?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchAdminOrdersByStatus(range = '30d') {
  return apiRequest(`/api/v1/admin/dashboard/orders-by-status?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchAdminTopSellers(range = '30d', limit = 6) {
  return apiRequest(`/api/v1/admin/dashboard/top-sellers?range=${encodeURIComponent(range)}&limit=${limit}`, { method: 'GET' })
}

export function fetchAdminTopCategories(range = '30d', limit = 6) {
  return apiRequest(`/api/v1/admin/dashboard/top-categories?range=${encodeURIComponent(range)}&limit=${limit}`, { method: 'GET' })
}

export function fetchAdminPendingActions() {
  return apiRequest('/api/v1/admin/dashboard/pending-actions', { method: 'GET' })
}

export function fetchAdminRecentActivity(limit = 12) {
  return apiRequest(`/api/v1/admin/dashboard/recent-activity?limit=${limit}`, { method: 'GET' })
}

export function fetchAdminStaff({ page = 1, pageSize = 10, q = '', status = 'all', role = 'all' } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), q, status, role })
  return apiRequest(`/api/v1/admin/staff?${params.toString()}`, { method: 'GET' })
}

export function createAdminStaff(payload) {
  return apiRequest('/api/v1/admin/staff', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminStaffStatus(userId, payload) {
  return apiRequest(`/api/v1/admin/staff/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function resetAdminStaffPassword(userId, payload) {
  return apiRequest(`/api/v1/admin/staff/${userId}/reset-password`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminStaffActivity(userId, { page = 1, pageSize = 20 } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  return apiRequest(`/api/v1/admin/staff/${userId}/activity?${params.toString()}`, { method: 'GET' })
}
