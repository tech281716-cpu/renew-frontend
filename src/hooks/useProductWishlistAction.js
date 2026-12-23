import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addProductToWishlist, fetchBuyerWishlist, removeProductFromWishlist } from '@/api/wishlist.js'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'

/**
 * Mirrors the wishlist-toggle behavior in src/components/shop/ProductCard.jsx
 * (unify with ProductCard.jsx in a future refactor).
 */
export function useProductWishlistAction({ redirectTo = '/compare' } = {}) {
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'
  const isRestrictedRole = isAuthenticated && role !== 'buyer'
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [pendingIds, setPendingIds] = useState(() => new Set())
  const [confirmedIds, setConfirmedIds] = useState(() => new Set())
  const [errorById, setErrorById] = useState({})
  const pendingRef = useRef(new Set())
  const timersRef = useRef({})

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const wishlistQuery = useQuery({
    queryKey: ['buyer-wishlist'],
    queryFn: fetchBuyerWishlist,
    enabled: isBuyer,
    staleTime: 30_000,
  })
  const wishlistedIds = wishlistQuery.data?.productIds || []

  const mutation = useMutation({
    mutationFn: ({ productId, currentlyWishlisted }) =>
      currentlyWishlisted ? removeProductFromWishlist(productId) : addProductToWishlist(productId),
    onSuccess: (_data, variables) => {
      const id = variables.productId
      queryClient.invalidateQueries({ queryKey: ['buyer-wishlist'] })
      if (!variables.currentlyWishlisted) {
        setConfirmedIds((prev) => new Set(prev).add(id))
        if (timersRef.current[id]) window.clearTimeout(timersRef.current[id])
        timersRef.current[id] = window.setTimeout(() => {
          setConfirmedIds((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        }, 1500)
      }
    },
    onError: (err, variables) => {
      setErrorById((prev) => ({
        ...prev,
        [variables.productId]: err?.message || 'Wishlist update failed.',
      }))
    },
    onSettled: (_data, _err, variables) => {
      const id = variables.productId
      pendingRef.current.delete(id)
      setPendingIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    },
  })

  function toggleWishlist(product) {
    if (!product?.id) return
    if (!isAuthenticated) {
      navigate(buildBuyerLoginPath(redirectTo), {
        state: { from: redirectTo, notice: 'Sign in to save items to your wishlist.' },
      })
      return
    }
    if (isRestrictedRole) return
    if (pendingRef.current.has(product.id)) return

    const currentlyWishlisted = isBuyer && wishlistedIds.includes(product.id)
    pendingRef.current.add(product.id)
    setPendingIds((prev) => new Set(prev).add(product.id))
    setErrorById((prev) => {
      const next = { ...prev }
      delete next[product.id]
      return next
    })
    mutation.mutate({ productId: product.id, currentlyWishlisted })
  }

  return {
    isBuyer,
    isRestrictedRole,
    isWishlisted: (productId) => isBuyer && Boolean(productId && wishlistedIds.includes(productId)),
    isPending: (productId) => pendingIds.has(productId),
    isConfirmed: (productId) => confirmedIds.has(productId),
    getError: (productId) => errorById[productId] || null,
    toggleWishlist,
  }
}
