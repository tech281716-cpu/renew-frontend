import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext.jsx'

export const RECENT_PRODUCTS_STORAGE_KEY = 'aw_recent_products'
const MAX_RECENT_PRODUCTS = 8
const RECENT_CHANGE_EVENT = 'aw-recent-products-change'

function readStoredSlugs() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_PRODUCTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const valid = []
    const seen = new Set()
    for (const item of parsed) {
      if (typeof item !== 'string') continue
      const trimmed = item.trim()
      if (!trimmed || seen.has(trimmed)) continue
      seen.add(trimmed)
      valid.push(trimmed)
      if (valid.length >= MAX_RECENT_PRODUCTS) break
    }
    return valid
  } catch {
    return []
  }
}

function writeStoredSlugs(slugs) {
  if (typeof window === 'undefined') return
  try {
    if (!slugs.length) {
      window.localStorage.removeItem(RECENT_PRODUCTS_STORAGE_KEY)
    } else {
      window.localStorage.setItem(RECENT_PRODUCTS_STORAGE_KEY, JSON.stringify(slugs.slice(0, MAX_RECENT_PRODUCTS)))
    }
  } catch {
    // Ignore storage errors when localStorage is blocked or full
  }
  try {
    window.dispatchEvent(new Event(RECENT_CHANGE_EVENT))
  } catch {
    // Ignore event dispatch issues in restricted environments
  }
}

export function clearRecentlyViewedStorage() {
  writeStoredSlugs([])
}

export function useRecentlyViewed() {
  const { isAuthenticated } = useAuth()
  const wasAuthenticatedRef = useRef(isAuthenticated)
  const [slugs, setSlugs] = useState(() => readStoredSlugs())

  useEffect(() => {
    const sync = () => setSlugs(readStoredSlugs())
    window.addEventListener(RECENT_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(RECENT_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  useEffect(() => {
    if (wasAuthenticatedRef.current && !isAuthenticated) {
      clearRecentlyViewedStorage()
    }
    wasAuthenticatedRef.current = isAuthenticated
  }, [isAuthenticated])

  const recordSlug = useCallback((slug) => {
    if (typeof slug !== 'string') return
    const trimmed = slug.trim()
    if (!trimmed) return
    const current = readStoredSlugs()
    const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, MAX_RECENT_PRODUCTS)
    writeStoredSlugs(next)
  }, [])

  const removeSlug = useCallback((slug) => {
    if (typeof slug !== 'string') return
    const current = readStoredSlugs()
    const next = current.filter((item) => item !== slug)
    if (next.length !== current.length) {
      writeStoredSlugs(next)
    }
  }, [])

  const clearAll = useCallback(() => {
    clearRecentlyViewedStorage()
  }, [])

  return { slugs, recordSlug, removeSlug, clearAll }
}
