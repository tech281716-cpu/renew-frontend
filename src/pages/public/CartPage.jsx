import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, ShoppingBag, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { clearCart, fetchCart, removeCartItem, updateCartItem } from '@/api/cart.js'
import { MarketplaceHeader, MarketplaceShell } from '@/components/marketplace/MarketplaceLayout.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { ConfirmDialog } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusIndicator } from '@/components/shared/StatusIndicator.jsx'
import { RecentlyViewedRow } from '@/components/shop/RecentlyViewedRow.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'

export function CartPage() {
  useDocumentTitle('Shopping Cart', 'Review seller-grouped items and quantities before checkout.')
  const { isAuthenticated, isLoading: authLoading, role } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const containerRef = useRef(null)
  const summaryRef = useRef(null)
  const [summaryVisible, setSummaryVisible] = useState(true)
  const [pulsedItemId, setPulsedItemId] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: fetchCart,
    enabled: isAuthenticated && role === 'buyer',
  })

  useEffect(() => {
    const el = summaryRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        setSummaryVisible(entry.isIntersecting)
      },
      { threshold: 0.1 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [cartQuery.data?.sellerGroups?.length])

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }) => updateCartItem(itemId, { quantity }),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['cart'], data)
      setPulsedItemId(variables.itemId)
      window.setTimeout(() => setPulsedItemId((prev) => (prev === variables.itemId ? null : prev)), 500)
      setFeedback({ type: 'success', text: 'Cart quantity updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message || 'Could not update quantity.' }),
  })

  const removeMutation = useMutation({
    mutationFn: (itemId) => removeCartItem(itemId),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data)
      setFeedback({ type: 'success', text: 'Item removed from cart.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message || 'Could not remove item.' }),
  })

  const clearMutation = useMutation({
    mutationFn: clearCart,
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data)
      setConfirmClear(false)
      setFeedback({ type: 'success', text: 'Shopping cart cleared.' })
    },
    onError: (err) => {
      setConfirmClear(false)
      setFeedback({ type: 'error', text: err.message || 'Could not clear cart.' })
    },
  })

  const cart = cartQuery.data
  const sellerGroups = cart?.sellerGroups || []
  const summary = cart?.summary || {
    totalLines: 0,
    totalQuantity: 0,
    validItemCount: 0,
    unavailableItemCount: 0,
    isCartValid: false,
    subtotalPaise: 0,
    shippingPaise: 0,
    indicativeTotalPaise: 0,
  }

  useGSAP(
    () => {
      if (prefersReducedMotion() || !containerRef.current || sellerGroups.length === 0) return
      const cards = containerRef.current.querySelectorAll('.cart-seller-card, .cart-summary-card')
      if (cards.length > 0) {
        gsap.from(cards, {
          opacity: 0,
          y: 10,
          duration: MOTION_DURATIONS.functional,
          stagger: 0.04,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'transform,opacity',
        })
      }
    },
    { scope: containerRef }
  )

  const updatingItemId = updateMutation.isPending ? updateMutation.variables?.itemId : null
  const removingItemId = removeMutation.isPending ? removeMutation.variables : null

  return (
    <MarketplaceShell containerRef={containerRef}>
      <MarketplaceHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Marketplace', to: '/products' },
          { label: 'Shopping Cart' },
        ]}
        title="Your Shopping Cart"
        description={
          sellerGroups.length > 0
            ? `${summary.totalLines} item ${summary.totalLines === 1 ? 'line' : 'lines'} (${summary.totalQuantity} units) across ${sellerGroups.length} ${sellerGroups.length === 1 ? 'seller' : 'sellers'}.`
            : 'Review your selected renewable energy equipment before proceeding to checkout.'
        }
        rightSlot={
          <Link className="button button-outline" to="/products">
            Continue shopping
          </Link>
        }
      />

      {feedback && (
        <div
          className={`auth-alert ${feedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {feedback.text}
        </div>
      )}

      {authLoading ? (
        <CatalogueState state="loading" title="Checking session" message="Verifying your customer session." />
      ) : !isAuthenticated ? (
        <CatalogueState
          state="empty"
          title="Sign in to view your cart"
          message="Customer carts are saved to your account across devices and sessions."
          actionLabel="Customer sign in"
          actionHref="/login?next=%2Fcart"
        />
      ) : role !== 'buyer' ? (
        <CatalogueState
          state="error"
          title="Customer account required"
          message="Shopping cart features are only available for Customer accounts. Seller and Super Admin accounts cannot place orders."
          actionLabel="Browse marketplace"
          actionHref="/products"
        />
      ) : cartQuery.isPending ? (
        <CatalogueState state="loading" title="Loading cart" message="Validating current prices and stock availability." />
      ) : cartQuery.isError ? (
        <CatalogueState
          state="error"
          title="Could not load cart"
          message={cartQuery.error?.message || 'Unable to load your shopping cart.'}
          actionLabel="Retry"
          onAction={() => cartQuery.refetch()}
        />
      ) : sellerGroups.length === 0 ? (
        <CatalogueState
          state="empty"
          title="Your shopping cart is empty"
          message="Browse verified solar panels, inverters, batteries, and accessories to build your order."
          actionLabel="Browse products"
          actionHref="/products"
        />
      ) : (
        <div className="cart-grid">
          <div className="cart-groups-col">
            {sellerGroups.map((group) => (
              <section key={group.sellerId} className="cart-seller-card" aria-label={`Seller group ${group.storeName}`}>
                <div className="cart-seller-head">
                  <div>
                    <h2>Seller: {group.storeName}</h2>
                    <p className="cart-seller-meta">
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'} · State: {group.sellerStateCode}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 12, color: 'var(--aw-grey)', display: 'block' }}>Seller subtotal</span>
                    <strong style={{ fontSize: 16 }}>{formatINR(group.sellerSubtotalPaise)}</strong>
                  </div>
                </div>

                <div>
                  {group.items.map((item) => {
                    const isUpdating = updatingItemId === item.id
                    const isRemoving = removingItemId === item.id
                    return (
                      <div key={item.id} className="cart-item-row">
                        <div className="cart-item-info">
                          {item.primaryImageUrl ? (
                            <img
                              src={item.primaryImageUrl}
                              alt={item.primaryImageAlt || item.title}
                              className="cart-item-thumb"
                              loading="lazy"
                            />
                          ) : (
                            <div className="cart-item-thumb cart-item-thumb--empty">No image</div>
                          )}
                          <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
                            <Link to={`/products/${item.slug}`} className="cart-item-title">
                              {item.title}
                            </Link>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 12.5, color: 'var(--aw-grey)' }}>
                              <span>Unit price: <strong>{formatINR(item.unitPricePaise)}</strong></span>
                              <StatusIndicator tone={item.isAvailable ? 'verified' : 'warning'}>
                                {item.isAvailable ? `${item.availableQty} available` : 'Unavailable'}
                              </StatusIndicator>
                            </div>
                            {!item.isAvailable && item.availabilityReason && (
                              <span style={{ fontSize: 12.5, color: '#b42318', fontWeight: 600 }} role="alert">
                                {item.availabilityReason}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="cart-item-controls">
                          <div className="product-qty-stepper" aria-label={`Quantity for ${item.title}`}>
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${item.title}`}
                              disabled={isUpdating || isRemoving || item.quantity <= 1 || !item.isAvailable}
                              onClick={() => updateMutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })}
                            >
                              −
                            </button>
                            <span style={{ minWidth: 34, textAlign: 'center', fontWeight: 700, fontSize: 13.5 }}>
                              {isUpdating ? <Loader2 size={14} className="auth-spinner" style={{ marginInline: 'auto' }} /> : item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${item.title}`}
                              disabled={isUpdating || isRemoving || !item.isAvailable || item.quantity >= item.availableQty}
                              onClick={() => updateMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                            >
                              +
                            </button>
                          </div>

                          <div className={`cart-line-total${pulsedItemId === item.id ? ' is-pulsing' : ''}`}>
                            {item.isAvailable ? formatINR(item.lineTotalPaise) : 'Excluded'}
                          </div>

                          <button
                            className="button button-outline cart-item-remove"
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            disabled={isRemoving || isUpdating}
                            onClick={() => removeMutation.mutate(item.id)}
                          >
                            {isRemoving ? <Loader2 size={14} className="auth-spinner" /> : <Trash2 size={14} aria-hidden="true" />}
                            <span>{isRemoving ? 'Removing…' : 'Remove'}</span>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>

          <aside className="cart-summary-card" ref={summaryRef} aria-label="Cart summary">
            <div style={{ borderBottom: '1px solid var(--mkt-border)', paddingBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Order Summary</h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--aw-grey)' }}>
                {summary.totalLines} {summary.totalLines === 1 ? 'line' : 'lines'} · {summary.totalQuantity} total units across {sellerGroups.length} {sellerGroups.length === 1 ? 'seller' : 'sellers'}
                {summary.unavailableItemCount > 0 ? ` · ${summary.unavailableItemCount} unavailable excluded` : ''}
              </p>
            </div>

            <div className="cart-summary-rows">
              <div className="cart-summary-line">
                <span>Item subtotal</span>
                <strong>{formatINR(summary.subtotalPaise)}</strong>
              </div>
              <div className="cart-summary-line">
                <span>Shipping</span>
                <span>{summary.shippingPaise ? formatINR(summary.shippingPaise) : 'Calculated at checkout'}</span>
              </div>
              <div className="cart-summary-line">
                <span>Tax &amp; fees</span>
                <span>Included (tax-inclusive)</span>
              </div>
              <div className="cart-summary-line">
                <span>Discount</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="cart-summary-total">
                <span>Total</span>
                <span>{formatINR(summary.indicativeTotalPaise)}</span>
              </div>
            </div>

            {summary.note && <p style={{ margin: 0, fontSize: 12, color: 'var(--aw-grey)' }}>{summary.note}</p>}

            <div style={{ display: 'grid', gap: 10 }}>
              <button
                className="button button-amber w-full"
                type="button"
                disabled={!summary.isCartValid || summary.validItemCount === 0}
                onClick={() => navigate('/checkout')}
              >
                <ShoppingBag size={16} aria-hidden="true" />
                <span>
                  {summary.unavailableItemCount > 0
                    ? 'Remove unavailable items to proceed'
                    : 'Proceed to checkout'}
                </span>
              </button>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Link className="button button-outline" to="/products" style={{ flex: '1 1 130px', textAlign: 'center' }}>
                  Continue shopping
                </Link>
                <button
                  className="button button-outline"
                  type="button"
                  disabled={clearMutation.isPending}
                  onClick={() => setConfirmClear(true)}
                >
                  Clear cart
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Clear shopping cart?"
        tone="danger"
        description="This removes all items from your shopping cart."
        confirmLabel={clearMutation.isPending ? 'Clearing…' : 'Clear cart'}
        busy={clearMutation.isPending}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => clearMutation.mutate()}
      />

      <RecentlyViewedRow />

      {sellerGroups.length > 0 && !summaryVisible && (
        <div className="cart-mobile-sticky-bar" role="region" aria-label="Cart checkout bar">
          <div className="pdp-sticky-meta">
            <span className="pdp-sticky-stock">Total</span>
            <strong className="pdp-sticky-price">{formatINR(summary.indicativeTotalPaise)}</strong>
          </div>
          <button
            className="button button-amber pdp-sticky-cta"
            type="button"
            disabled={!summary.isCartValid || summary.validItemCount === 0}
            onClick={() => navigate('/checkout')}
          >
            {summary.unavailableItemCount > 0 ? 'Remove unavailable items' : 'Proceed to checkout'}
          </button>
        </div>
      )}
    </MarketplaceShell>
  )
}
