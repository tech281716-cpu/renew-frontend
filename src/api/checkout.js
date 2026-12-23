import { apiRequest } from './client.js'

export function previewCheckout({ addressId }) {
  return apiRequest('/api/v1/checkout/preview', {
    method: 'POST',
    body: JSON.stringify({ addressId }),
  })
}

export function confirmCheckout({ addressId, idempotencyKey, previewToken }) {
  return apiRequest('/api/v1/checkout', {
    method: 'POST',
    body: JSON.stringify({ addressId, idempotencyKey, previewToken }),
  })
}
