import { apiRequest } from './client.js'

export function fetchProductReviews(slug) {
  return apiRequest(`/api/v1/catalog/products/${encodeURIComponent(slug)}/reviews`)
}

export function fetchBuyerReviewEligibility(productId) {
  return apiRequest(`/api/v1/buyer/products/${productId}/review-eligibility`)
}

export function createBuyerReview(productId, payload) {
  return apiRequest(`/api/v1/buyer/products/${productId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBuyerReview(reviewId, payload) {
  return apiRequest(`/api/v1/buyer/reviews/${reviewId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminReviews(params = {}) {
  const qs = new URLSearchParams()
  if (params.status) qs.set('status', params.status)
  if (params.q) qs.set('q', params.q)
  if (params.page) qs.set('page', String(params.page))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest(`/api/v1/admin/reviews${suffix}`)
}

export function moderateAdminReview(reviewId, payload) {
  return apiRequest(`/api/v1/admin/reviews/${reviewId}/moderate`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}
