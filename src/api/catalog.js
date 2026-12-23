import { apiRequest } from './client.js'

export function fetchCatalogCategories({ limit } = {}) {
  const qs = limit ? `?limit=${encodeURIComponent(String(limit))}` : ''
  return apiRequest(`/api/v1/catalog/categories${qs}`, { method: 'GET' })
}

export function fetchCatalogBrands() {
  return apiRequest('/api/v1/catalog/brands', { method: 'GET' })
}

export function fetchCatalogProducts(params = {}) {
  const qs = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (Array.isArray(val)) {
      if (val.length > 0) qs.set(key, val.join(','))
    } else if (val !== undefined && val !== null && val !== '' && val !== 'all') {
      qs.set(key, String(val))
    }
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest(`/api/v1/catalog/products${suffix}`, { method: 'GET' })
}

export function fetchCatalogProductBySlug(slug) {
  return apiRequest(`/api/v1/catalog/products/${encodeURIComponent(slug)}`, { method: 'GET' })
}

export function fetchCatalogSubsidies() {
  return apiRequest('/api/v1/catalog/subsidies', { method: 'GET' })
}
