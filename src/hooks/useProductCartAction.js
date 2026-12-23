import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addCartItem } from '@/api/cart.js'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'

/**
 * Mirrors the cart-add behavior in src/components/shop/ProductCard.jsx
 * (unify with ProductCard.jsx in a future refactor).
 */
export function useProductCartAction({ redirectTo = '/compare' } = {}) {
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'
  const isRestrictedRole = isAuthenticated && role !== 'buyer'
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [pendingIds, setPendingIds] = useState(() => new Set())
  const [feedbackById, setFeedbackById] = useState({})
  const pendingRef = useRef(new Set())
  const latestSeqRef = useRef(0)
  const timersRef = useRef({})

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const mutation = useMutation({
    mutationFn: ({ productId }) => addCartItem({ productId, quantity: 1 }),
    onSuccess: (data, variables) => {
      const id = variables.productId
      if (variables.seq === latestSeqRef.current) {
        queryClient.setQueryData(['cart'], data)
      }
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      setFeedbackById((prev) => ({ ...prev, [id]: { type: 'success', text: 'Added' } }))
      if (timersRef.current[id]) window.clearTimeout(timersRef.current[id])
      timersRef.current[id] = window.setTimeout(() => {
        setFeedbackById((prev) => {
          const next = { ...prev }
          delete next[id]
          return next
        })
      }, 1500)
    },
    onError: (err, variables) => {
      const id = variables.productId
      setFeedbackById((prev) => ({
        ...prev,
        [id]: { type: 'error', text: err?.message || 'Failed' },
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

  function addToCart(product) {
    if (!product?.id) return
    if (!isAuthenticated) {
      navigate(buildBuyerLoginPath(redirectTo), {
        state: { from: redirectTo, notice: 'Sign in to add items to your cart.' },
      })
      return
    }
    if (isRestrictedRole) return
    if (pendingRef.current.has(product.id)) return

    pendingRef.current.add(product.id)
    latestSeqRef.current += 1
    const seq = latestSeqRef.current
    setPendingIds((prev) => new Set(prev).add(product.id))
    setFeedbackById((prev) => {
      const next = { ...prev }
      delete next[product.id]
      return next
    })
    mutation.mutate({ productId: product.id, seq })
  }

  return {
    isBuyer,
    isRestrictedRole,
    isPending: (productId) => pendingIds.has(productId),
    getFeedback: (productId) => feedbackById[productId] || null,
    addToCart,
  }
}
