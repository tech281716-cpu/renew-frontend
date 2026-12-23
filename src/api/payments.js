import { apiRequest } from './client.js'

export function fetchPaymentConfig() {
  return apiRequest('/api/v1/payments/config', { method: 'GET' })
}

export function initiateOrderPayment(orderId) {
  return apiRequest(`/api/v1/buyer/orders/${orderId}/payment/initiate`, { method: 'POST' })
}

export function verifyOrderPayment(payload) {
  return apiRequest('/api/v1/payments/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
