import { apiRequest } from './client.js'

export function fetchCart() {
  return apiRequest('/api/v1/cart', { method: 'GET' })
}

export function addCartItem({ productId, quantity }) {
  return apiRequest('/api/v1/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  })
}

export function updateCartItem(itemId, { quantity }) {
  return apiRequest(`/api/v1/cart/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  })
}

export function removeCartItem(itemId) {
  return apiRequest(`/api/v1/cart/items/${itemId}`, {
    method: 'DELETE',
  })
}

export function clearCart() {
  return apiRequest('/api/v1/cart', {
    method: 'DELETE',
  })
}
