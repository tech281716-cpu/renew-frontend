import { apiRequest } from './client.js'

export function fetchBuyerWishlist() {
  return apiRequest('/api/v1/buyer/wishlist')
}

export function addProductToWishlist(productId) {
  return apiRequest(`/api/v1/buyer/wishlist/${productId}`, {
    method: 'POST',
  })
}

export function removeProductFromWishlist(productId) {
  return apiRequest(`/api/v1/buyer/wishlist/${productId}`, {
    method: 'DELETE',
  })
}
