import { apiRequest } from './client.js'

function toQueryString(params = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export const publicContentKeys = {
  ticker: () => ['public-content', 'ticker'],
  categories: () => ['public-content', 'categories'],
  newsList: (params = {}) => ['public-content', 'news', params],
  newsFeatured: () => ['public-content', 'news', 'featured'],
  newsTrending: () => ['public-content', 'news', 'trending'],
  newsDetail: (slug) => ['public-content', 'news', 'detail', slug],
  blogList: (params = {}) => ['public-content', 'blog', params],
  blogDetail: (slug) => ['public-content', 'blog', 'detail', slug],
}

export function getPublicArticlePath(item) {
  if (!item?.slug) return '/news'
  return item.contentType === 'blog' ? `/blog/${item.slug}` : `/news/${item.slug}`
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return ''
  const timestamp = new Date(isoDate).getTime()
  if (!Number.isFinite(timestamp)) return ''
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSeconds < 60) return 'Just now'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`
  return new Date(timestamp).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function fetchNewsTicker({ latestLimit = 10, trendingLimit = 5 } = {}) {
  return apiRequest(`/api/v1/news/ticker${toQueryString({ latestLimit, trendingLimit })}`, {
    method: 'GET',
  })
}

export function fetchPublicNews(params = {}) {
  return apiRequest(`/api/v1/news${toQueryString(params)}`, { method: 'GET' })
}

export function fetchPublicFeaturedNews(params = {}) {
  return apiRequest(`/api/v1/news/featured${toQueryString(params)}`, { method: 'GET' })
}

export function fetchPublicTrendingNews(params = {}) {
  return apiRequest(`/api/v1/news/trending${toQueryString(params)}`, { method: 'GET' })
}

export function fetchPublicNewsBySlug(slug) {
  return apiRequest(`/api/v1/news/${encodeURIComponent(slug)}`, { method: 'GET' })
}

export function fetchPublicBlog(params = {}) {
  return apiRequest(`/api/v1/blog${toQueryString(params)}`, { method: 'GET' })
}

export function fetchPublicBlogBySlug(slug) {
  return apiRequest(`/api/v1/blog/${encodeURIComponent(slug)}`, { method: 'GET' })
}

export function fetchPublicCategories() {
  return apiRequest('/api/v1/content/categories', { method: 'GET' })
}
