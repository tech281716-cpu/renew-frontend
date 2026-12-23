import { useQueries } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useInRouterContext, useLocation } from 'react-router-dom'
import { fetchCatalogProductBySlug } from '@/api/catalog.js'
import { COMPARE_CHANGE_EVENT, COMPARE_FEEDBACK, COMPARE_STORAGE_KEY, MAX_COMPARE_PRODUCTS, MIN_COMPARE_PRODUCTS } from './comparison.constants.js'
import { ComparisonContext } from './comparison.context.js'
import { readStoredCompareRefs, sanitizeStoredCompareRefs, writeStoredCompareRefs } from './comparison.storage.js'
import { evaluateAddProduct, isComparisonFetchRoute } from './comparison.utils.js'

function areRefsEqual(a, b) {
  if (a.length !== b.length) return false
  return a.every((item, idx) => item.id === b[idx].id && item.slug === b[idx].slug && item.categorySlug === b[idx].categorySlug)
}

function useSafePathname() {
  const inRouter = useInRouterContext()
  // Safe conditional hook? No — call useLocation unconditionally or split wrapper!
  return inRouter
}

function ComparisonProviderInner({ children, fetchDetails }) {
  const [selectedRefs, setSelectedRefs] = useState(() => readStoredCompareRefs())
  const [lastFeedback, setLastFeedback] = useState(null)
  const refsRef = useRef(selectedRefs)

  useEffect(() => {
    refsRef.current = selectedRefs
  }, [selectedRefs])

  useEffect(() => {
    const handleCustomSync = () => {
      const stored = readStoredCompareRefs()
      if (!areRefsEqual(refsRef.current, stored)) {
        refsRef.current = stored
        setSelectedRefs(stored)
      }
    }
    const handleStorage = (event) => {
      if (event.key && event.key !== COMPARE_STORAGE_KEY) return
      handleCustomSync()
    }
    window.addEventListener(COMPARE_CHANGE_EVENT, handleCustomSync)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(COMPARE_CHANGE_EVENT, handleCustomSync)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const commitRefs = useCallback((nextRaw, feedback = null) => {
    const next = sanitizeStoredCompareRefs(nextRaw)
    if (!areRefsEqual(refsRef.current, next)) {
      refsRef.current = next
      writeStoredCompareRefs(next)
      setSelectedRefs(next)
    }
    if (feedback) setLastFeedback(feedback)
    return next
  }, [])

  const detailQueries = useQueries({
    queries: fetchDetails
      ? selectedRefs.map((ref) => ({
          queryKey: ['catalog', 'product', ref.slug],
          queryFn: () => fetchCatalogProductBySlug(ref.slug),
          staleTime: 30_000,
          retry: (failureCount, err) => {
            if (err?.status === 404 || err?.status === 410) return false
            return failureCount < 1
          },
        }))
      : [],
  })

  // Reconcile authoritative product state (deleted/unpublished/category changed)
  useEffect(() => {
    if (!fetchDetails || selectedRefs.length === 0 || detailQueries.length !== selectedRefs.length) return

    const invalidIds = new Set()
    const categoryAnchor = selectedRefs[0]?.categorySlug || null

    detailQueries.forEach((q, idx) => {
      const ref = selectedRefs[idx]
      if (!ref) return
      if (q.isError && (q.error?.status === 404 || q.error?.status === 410)) {
        invalidIds.add(ref.id)
      } else if (q.data) {
        if (q.data.isVisible === false) {
          invalidIds.add(ref.id)
        } else if (categoryAnchor && q.data.categorySlug && q.data.categorySlug !== categoryAnchor && idx > 0) {
          invalidIds.add(ref.id)
        }
      }
    })

    if (invalidIds.size > 0) {
      commitRefs(
        refsRef.current.filter((item) => !invalidIds.has(item.id)),
        COMPARE_FEEDBACK.unavailable,
      )
    }
  }, [fetchDetails, detailQueries, selectedRefs, commitRefs])

  const addProduct = useCallback(
    (product) => {
      const check = evaluateAddProduct(refsRef.current, product)
      if (!check.ok || !check.ref) {
        setLastFeedback(check)
        return check
      }
      commitRefs([...refsRef.current, check.ref], check)
      return check
    },
    [commitRefs],
  )

  const removeProduct = useCallback(
    (productId) => {
      const targetId = Number(productId)
      const next = refsRef.current.filter((item) => item.id !== targetId)
      if (next.length === refsRef.current.length) {
        return { ok: false, ...COMPARE_FEEDBACK.invalid_product }
      }
      commitRefs(next, COMPARE_FEEDBACK.removed)
      return { ok: true, ...COMPARE_FEEDBACK.removed }
    },
    [commitRefs],
  )

  const toggleProduct = useCallback(
    (product) => {
      const id = Number(product?.id)
      const exists = Number.isSafeInteger(id) && refsRef.current.some((item) => item.id === id)
      return exists ? removeProduct(id) : addProduct(product)
    },
    [removeProduct, addProduct],
  )

  const clearComparison = useCallback(() => {
    commitRefs([], COMPARE_FEEDBACK.cleared)
    return { ok: true, ...COMPARE_FEEDBACK.cleared }
  }, [commitRefs])

  const isCompared = useCallback(
    (productId) => {
      const targetId = Number(productId)
      return Number.isSafeInteger(targetId) && selectedRefs.some((item) => item.id === targetId)
    },
    [selectedRefs],
  )

  const canAddProduct = useCallback(
    (product) => evaluateAddProduct(selectedRefs, product),
    [selectedRefs],
  )

  const selectedProducts = useMemo(
    () =>
      selectedRefs.map((ref, idx) => {
        const q = detailQueries[idx]
        return {
          ...ref,
          product: q?.data || null,
          isLoading: Boolean(fetchDetails && q?.isLoading),
          isError: Boolean(fetchDetails && q?.isError),
          error: q?.error || null,
        }
      }),
    [selectedRefs, detailQueries, fetchDetails],
  )

  const value = useMemo(
    () => ({
      selectedProducts,
      selectedRefs,
      selectedCount: selectedRefs.length,
      selectedCategory: selectedRefs[0]?.categorySlug || null,
      canCompare: selectedRefs.length >= MIN_COMPARE_PRODUCTS,
      isFull: selectedRefs.length >= MAX_COMPARE_PRODUCTS,
      lastFeedback,
      addProduct,
      removeProduct,
      toggleProduct,
      clearComparison,
      isCompared,
      canAddProduct,
    }),
    [
      selectedProducts,
      selectedRefs,
      lastFeedback,
      addProduct,
      removeProduct,
      toggleProduct,
      clearComparison,
      isCompared,
      canAddProduct,
    ],
  )

  return <ComparisonContext.Provider value={value}>{children}</ComparisonContext.Provider>
}

function RouterAwareComparisonProvider({ children }) {
  const { pathname } = useLocation()
  return <ComparisonProviderInner fetchDetails={isComparisonFetchRoute(pathname)}>{children}</ComparisonProviderInner>
}

export function ComparisonProvider({ children, fetchDetails }) {
  const inRouter = useSafePathname()
  if (fetchDetails === undefined && inRouter) {
    return <RouterAwareComparisonProvider>{children}</RouterAwareComparisonProvider>
  }
  return <ComparisonProviderInner fetchDetails={Boolean(fetchDetails)}>{children}</ComparisonProviderInner>
}
