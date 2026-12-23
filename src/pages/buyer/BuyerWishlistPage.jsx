import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Heart, Package, ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { addCartItem } from '@/api/cart.js'
import { fetchBuyerWishlist, removeProductFromWishlist } from '@/api/wishlist.js'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { WidgetSkeleton } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusIndicator } from '@/components/shared/StatusIndicator.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'

export function BuyerWishlistPage() {
  const queryClient = useQueryClient()
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  const wishlistQuery = useQuery({
    queryKey: ['buyer-wishlist'],
    queryFn: fetchBuyerWishlist,
  })

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.wsh-entrance', {
        y: 12,
        opacity: 0,
        duration: MOTION_DURATIONS.normal,
        ease: MOTION_EASINGS.smooth,
        stagger: 0.05,
        clearProps: 'transform,opacity',
      })
    },
    { scope: pageRef },
  )

  const removeMutation = useMutation({
    mutationFn: (productId) => removeProductFromWishlist(productId),
    onSuccess: () => {
      setErrorMsg('')
      setFeedback('Removed from wishlist.')
      queryClient.invalidateQueries({ queryKey: ['buyer-wishlist'] })
    },
    onError: (err) => {
      setFeedback('')
      setErrorMsg(err?.message || 'Could not remove item from wishlist.')
    },
  })

  const addToCartMutation = useMutation({
    mutationFn: (productId) => addCartItem({ productId, quantity: 1 }),
    onSuccess: () => {
      setErrorMsg('')
      setFeedback('Added to your shopping cart.')
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
    onError: (err) => {
      setFeedback('')
      setErrorMsg(err?.message || 'Could not add item to cart.')
    },
  })

  const items = wishlistQuery.data?.items || []

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Wishlist' }]}>
      <div className="acc-page" ref={pageRef}>
        <div className="wsh-entrance">
          <DashboardPageHeader
            title="My Wishlist"
            description="Saved solar panels, inverters, batteries, and clean-energy hardware."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <span className="ord-badge is-info">
                  <Heart size={12} aria-hidden="true" />
                  {items.length} saved item{items.length === 1 ? '' : 's'}
                </span>
                <Link className="button button-amber" to="/products">
                  <ShoppingBag size={15} aria-hidden="true" /> Browse Marketplace
                </Link>
              </div>
            }
          />
        </div>

        {feedback && (
          <div className="auth-banner is-success" role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
        {errorMsg && (
          <div className="auth-banner is-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {wishlistQuery.isLoading ? (
          <WidgetSkeleton height={220} label="Loading wishlist" />
        ) : wishlistQuery.isError ? (
          <DashboardState
            state="error"
            title="Could not load wishlist"
            message={wishlistQuery.error?.message || 'Failed to load wishlist.'}
            onRetry={() => wishlistQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <DashboardState
            state="empty"
            title="Your wishlist is empty"
            message="Save solar hardware while browsing the marketplace to compare specifications and pricing later."
            actionLabel="Continue Shopping"
            actionTo="/products"
          />
        ) : (
          <div className="wsh-grid wsh-entrance">
            {items.map((item) => {
              const availKind = item.availability?.kind || 'unavailable'
              const tone = availKind === 'in_stock' ? 'verified' : 'warning'
              return (
                <article key={item.productId} className="wsh-card">
                  <div className="wsh-media">
                    {item.primaryImageUrl ? (
                      <img src={item.primaryImageUrl} alt={item.title} loading="lazy" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-xs text-[var(--aw-grey)]">
                        <Package size={24} aria-hidden="true" />
                        <span>No image</span>
                      </div>
                    )}
                  </div>

                  <div className="wsh-body">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--aw-grey)]">{item.categoryName}</span>
                      <StatusIndicator tone={tone}>{item.availability?.label || 'Unavailable'}</StatusIndicator>
                    </div>

                    <h2 className="wsh-title">
                      {item.isVisible ? (
                        <Link to={`/products/${item.slug}`}>{item.title}</Link>
                      ) : (
                        <span>{item.title}</span>
                      )}
                    </h2>

                    <div className="text-xs text-[var(--aw-slate)]">
                      <span>{item.storeName}</span>
                      {item.brand ? <span> · {item.brand}</span> : null}
                      {item.capacity ? <span> · {item.capacity}</span> : null}
                    </div>

                    <div className="text-base font-extrabold text-[var(--aw-navy)]">
                      {formatINR(item.pricePaise)}
                    </div>

                    {!item.isVisible && (
                      <p className="m-0 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-xs text-amber-900">
                        This product is currently unpublished or unavailable from the seller. You can remove it from
                        your wishlist.
                      </p>
                    )}

                    <div className="wsh-actions">
                      {item.isVisible && (
                        <button
                          type="button"
                          className="button button-amber text-xs"
                          disabled={!item.isPurchasable || addToCartMutation.isPending}
                          onClick={() => addToCartMutation.mutate(item.productId)}
                        >
                          <ShoppingBag size={14} aria-hidden="true" />
                          <span>{item.isPurchasable ? 'Add to Cart' : 'Out of Stock'}</span>
                        </button>
                      )}
                      {item.isVisible && (
                        <Link className="button button-outline text-xs" to={`/products/${item.slug}`}>
                          View Product
                        </Link>
                      )}
                      <button
                        type="button"
                        className="button button-outline text-xs"
                        disabled={removeMutation.isPending}
                        onClick={() => removeMutation.mutate(item.productId)}
                        aria-label={`Remove ${item.title} from wishlist`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </BuyerDashboardLayout>
  )
}
