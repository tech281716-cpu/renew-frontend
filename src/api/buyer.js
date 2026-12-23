import { apiRequest } from './client.js'

export function fetchBuyerDashboard() {
  return apiRequest('/api/v1/buyer/dashboard', { method: 'GET' })
}

export function fetchBuyerProfile() {
  return apiRequest('/api/v1/buyer/profile', { method: 'GET' })
}

export function updateBuyerProfile(payload) {
  return apiRequest('/api/v1/buyer/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchBuyerAddresses() {
  return apiRequest('/api/v1/buyer/addresses', { method: 'GET' })
}

export function createBuyerAddress(payload) {
  return apiRequest('/api/v1/buyer/addresses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBuyerAddress(id, payload) {
  return apiRequest(`/api/v1/buyer/addresses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteBuyerAddress(id) {
  return apiRequest(`/api/v1/buyer/addresses/${id}`, {
    method: 'DELETE',
  })
}

export function fetchBuyerOrders({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/buyer/orders?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function fetchBuyerOrderDetail(id) {
  return apiRequest(`/api/v1/buyer/orders/${id}`, { method: 'GET' })
}

export function cancelBuyerOrder(id, payload = {}) {
  return apiRequest(`/api/v1/buyer/orders/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function cancelBuyerSuborder(suborderId, payload = {}) {
  return apiRequest(`/api/v1/buyer/suborders/${suborderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function confirmBuyerSuborderDelivery(suborderId, payload = {}) {
  return apiRequest(`/api/v1/buyer/suborders/${suborderId}/confirm-delivery`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchBuyerNotifications({ page = 1, pageSize = 10 } = {}) {
  return apiRequest(`/api/v1/buyer/notifications?page=${page}&pageSize=${pageSize}`, { method: 'GET' })
}

export function markBuyerNotificationRead(id) {
  return apiRequest(`/api/v1/buyer/notifications/${id}/read`, {
    method: 'PATCH',
  })
}

export function changeBuyerPassword(payload) {
  return apiRequest('/api/v1/buyer/security/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchBuyerDashboardSummary(range = '30d') {
  return apiRequest(`/api/v1/buyer/dashboard/summary?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

export function fetchBuyerRecentOrders(limit = 8) {
  return apiRequest(`/api/v1/buyer/dashboard/recent-orders?limit=${limit}`, { method: 'GET' })
}
