import { COMPARE_CHANGE_EVENT, COMPARE_STORAGE_KEY, MAX_COMPARE_PRODUCTS } from './comparison.constants.js'

function isValidRef(item) {
  if (!item || typeof item !== 'object') return false
  const id = Number(item.id)
  const slug = typeof item.slug === 'string' ? item.slug.trim() : ''
  const categorySlug = typeof item.categorySlug === 'string' ? item.categorySlug.trim() : ''
  return Number.isSafeInteger(id) && id > 0 && Boolean(slug) && Boolean(categorySlug)
}

export function sanitizeStoredCompareRefs(rawList) {
  if (!Array.isArray(rawList)) return []
  const valid = []
  const seenIds = new Set()
  const seenSlugs = new Set()
  let activeCategory = null

  for (const item of rawList) {
    if (!isValidRef(item)) continue
    const id = Number(item.id)
    const slug = item.slug.trim()
    const categorySlug = item.categorySlug.trim()

    if (seenIds.has(id) || seenSlugs.has(slug)) continue
    if (activeCategory === null) {
      activeCategory = categorySlug
    } else if (categorySlug !== activeCategory) {
      continue
    }

    seenIds.add(id)
    seenSlugs.add(slug)
    valid.push({ id, slug, categorySlug })
    if (valid.length >= MAX_COMPARE_PRODUCTS) break
  }

  return valid
}

export function readStoredCompareRefs() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return sanitizeStoredCompareRefs(parsed)
  } catch {
    return []
  }
}

export function writeStoredCompareRefs(refs) {
  const sanitized = sanitizeStoredCompareRefs(refs)
  if (typeof window === 'undefined') return sanitized
  try {
    if (sanitized.length === 0) {
      window.localStorage.removeItem(COMPARE_STORAGE_KEY)
    } else {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(sanitized))
    }
  } catch {
    // Graceful no-op when localStorage is disabled, private mode, or quota exceeded
  }
  try {
    window.dispatchEvent(new Event(COMPARE_CHANGE_EVENT))
  } catch {
    // Ignore restricted environment event issues
  }
  return sanitized
}
