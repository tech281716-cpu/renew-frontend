import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ChevronRight, CreditCard, Lock, MapPin, PackageCheck, Plus, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { createBuyerAddress, fetchBuyerAddresses } from '@/api/buyer.js'
import { confirmCheckout, previewCheckout } from '@/api/checkout.js'
import { fetchPaymentConfig } from '@/api/payments.js'
import { MarketplaceHeader, MarketplaceShell } from '@/components/marketplace/MarketplaceLayout.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'

function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `aw-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function CheckoutPage() {
  useDocumentTitle('Checkout', 'Select delivery address and confirm your multi-vendor renewable energy order.')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const containerRef = useRef(null)
  const summaryRef = useRef(null)
  const [summaryVisible, setSummaryVisible] = useState(true)
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [idempotencyKey, setIdempotencyKey] = useState(() => newIdempotencyKey())
  const [showAddAddress, setShowAddAddress] = useState(false)
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    stateCode: 'MH',
    pincode: '',
    isDefault: true,
  })
  const [actionError, setActionError] = useState('')
  const [conflictOrder, setConflictOrder] = useState(null)

  const addressesQuery = useQuery({
    queryKey: ['buyer', 'addresses'],
    queryFn: fetchBuyerAddresses,
  })

  const paymentConfigQuery = useQuery({
    queryKey: ['payments', 'config'],
    queryFn: fetchPaymentConfig,
    retry: false,
  })

  const addresses = addressesQuery.data?.items || []
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0] || null
  const effectiveAddressId = selectedAddressId ?? defaultAddress?.id ?? null

  const previewQuery = useQuery({
    queryKey: ['checkout', 'preview', effectiveAddressId],
    queryFn: () => previewCheckout({ addressId: effectiveAddressId }),
    enabled: Boolean(effectiveAddressId),
    retry: false,
  })

  const addAddressMutation = useMutation({
    mutationFn: createBuyerAddress,
    onSuccess: async (res) => {
      setActionError('')
      setShowAddAddress(false)
      setSelectedAddressId(res?.address?.id ?? null)
      setNewAddr({
        label: 'Home',
        recipientName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        stateCode: 'MH',
        pincode: '',
        isDefault: false,
      })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'addresses'] })
    },
    onError: (err) => setActionError(err.message),
  })

  const confirmMutation = useMutation({
    mutationFn: () =>
      confirmCheckout({
        addressId: effectiveAddressId,
        idempotencyKey,
        previewToken: previewQuery.data?.previewToken,
      }),
    onSuccess: async (res) => {
      setActionError('')
      setConflictOrder(null)
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'dashboard'] })
      navigate(`/account/orders?orderId=${res.order.id}`, { replace: true })
    },
    onError: async (err) => {
      setActionError(err.message)
      if (err?.code === 'preview_stale') {
        setIdempotencyKey(newIdempotencyKey())
        await previewQuery.refetch()
      } else if (err?.code === 'active_unpaid_order_exists' && err?.details?.orderId) {
        setConflictOrder(err.details)
      }
    },
  })

  const preview = previewQuery.data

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
  }, [effectiveAddressId, Boolean(preview)])

  useGSAP(
    () => {
      if (prefersReducedMotion() || !containerRef.current) return
      const cards = containerRef.current.querySelectorAll('.chk-card, .cart-summary-card')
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

  function handleAddAddressSubmit(e) {
    e.preventDefault()
    setActionError('')
    addAddressMutation.mutate({
      ...newAddr,
      stateCode: newAddr.stateCode.trim().toUpperCase(),
      line2: newAddr.line2.trim() || null,
    })
  }

  return (
    <MarketplaceShell containerRef={containerRef}>
      <MarketplaceHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Marketplace', to: '/products' },
          { label: 'Shopping Cart', to: '/cart' },
          { label: 'Checkout' },
        ]}
        title="Checkout & Delivery"
        description="Confirm your delivery address, review seller-wise suborders, and proceed to secure payment."
        rightSlot={
          <Link className="button button-outline" to="/cart">
            Return to cart
          </Link>
        }
      />

      <nav className="chk-progress" aria-label="Checkout progress">
        <span
          className={`chk-step ${effectiveAddressId ? 'is-done' : 'is-current'}`}
          aria-current={!effectiveAddressId ? 'step' : undefined}
        >
          {effectiveAddressId && <CheckCircle2 size={14} aria-hidden="true" />}
          <span>1. Address</span>
        </span>
        <ChevronRight size={14} aria-hidden="true" />
        <span
          className={`chk-step ${effectiveAddressId && preview ? 'is-done' : effectiveAddressId ? 'is-current' : ''}`}
          aria-current={effectiveAddressId && !preview ? 'step' : undefined}
        >
          {effectiveAddressId && preview && <CheckCircle2 size={14} aria-hidden="true" />}
          <span>2. Review</span>
        </span>
        <ChevronRight size={14} aria-hidden="true" />
        <span
          className={`chk-step ${effectiveAddressId && preview ? 'is-current' : ''}`}
          aria-current={effectiveAddressId && preview ? 'step' : undefined}
        >
          <span>3. Payment</span>
        </span>
      </nav>

      {!effectiveAddressId && !addressesQuery.isPending && (
        <div className="auth-banner is-info" role="status">
          <span>Select or add a delivery address to review your order and continue to payment.</span>
        </div>
      )}

      {actionError && (
        <div className="auth-banner is-error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>
            {actionError}{' '}
            {conflictOrder?.orderId && (
              <Link to={`/account/orders?orderId=${conflictOrder.orderId}`} style={{ fontWeight: 700, color: 'inherit' }}>
                View order {conflictOrder.orderNo}
              </Link>
            )}
          </span>
        </div>
      )}

      <div className="cart-grid">
        <div className="cart-groups-col">
          {/* 1. Delivery Address */}
          <section className="chk-card" aria-labelledby="chk-address-heading">
            <div className="chk-card-head">
              <h2 id="chk-address-heading">
                <MapPin size={18} aria-hidden="true" /> 1. Delivery Address
              </h2>
              <button className="button button-outline" type="button" onClick={() => setShowAddAddress((v) => !v)}>
                <Plus size={15} aria-hidden="true" /> {showAddAddress ? 'Cancel' : 'Add new address'}
              </button>
            </div>

            {addressesQuery.isPending ? (
              <CatalogueState state="loading" title="Loading addresses" message="Fetching your saved delivery addresses." />
            ) : addressesQuery.isError ? (
              <CatalogueState
                state="error"
                title="Could not load addresses"
                message={addressesQuery.error?.message || 'Unable to load saved addresses.'}
                actionLabel="Retry"
                onAction={() => addressesQuery.refetch()}
              />
            ) : addresses.length === 0 ? (
              <CatalogueState
                state="empty"
                title="No saved delivery addresses"
                message="Add an Indian delivery address below to preview shipping and totals."
              />
            ) : (
              <div className="chk-address-list" role="radiogroup" aria-label="Select delivery address">
                {addresses.map((addr) => {
                  const checked = Number(effectiveAddressId) === Number(addr.id)
                  return (
                    <label
                      key={addr.id}
                      className={`chk-address-option${checked ? ' is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={checked}
                        onChange={() => {
                          setSelectedAddressId(addr.id)
                          setIdempotencyKey(newIdempotencyKey())
                        }}
                      />
                      <span style={{ fontSize: 14, minWidth: 0 }}>
                        <strong>{addr.recipientName}</strong> ({addr.label || 'Address'})
                        {addr.isDefault && (
                          <span className="ml-2 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200">
                            Default
                          </span>
                        )}
                        {' · '}{addr.phone}
                        <span style={{ display: 'block', color: 'var(--aw-slate)', marginTop: 2 }}>
                          {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.stateCode} — {addr.pincode}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}

            {showAddAddress && (
              <form className="auth-form" style={{ marginTop: 6 }} onSubmit={handleAddAddressSubmit}>
                <div className="auth-grid-2">
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-recipient">Recipient name</label>
                    <input
                      id="chk-addr-recipient"
                      name="recipientName"
                      type="text"
                      autoComplete="name"
                      placeholder="Aarav Sharma"
                      className="auth-input"
                      value={newAddr.recipientName}
                      onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-phone">Phone number</label>
                    <input
                      id="chk-addr-phone"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="9876543210"
                      className="auth-input"
                      value={newAddr.phone}
                      onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="chk-addr-line1">Address line 1</label>
                  <input
                    id="chk-addr-line1"
                    name="line1"
                    type="text"
                    autoComplete="street-address"
                    placeholder="House / Flat, Street, Area"
                    className="auth-input"
                    value={newAddr.line1}
                    onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                    required
                  />
                </div>
                <div className="auth-grid-2">
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-city">City</label>
                    <input
                      id="chk-addr-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      placeholder="Pune"
                      className="auth-input"
                      value={newAddr.city}
                      onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-state">State code</label>
                    <input
                      id="chk-addr-state"
                      name="stateCode"
                      type="text"
                      autoComplete="address-level1"
                      placeholder="MH"
                      className="auth-input"
                      value={newAddr.stateCode}
                      onChange={(e) => setNewAddr({ ...newAddr, stateCode: e.target.value })}
                      maxLength={10}
                      required
                    />
                  </div>
                </div>
                <div className="auth-grid-2">
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-pincode">PIN code</label>
                    <input
                      id="chk-addr-pincode"
                      name="pincode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="411001"
                      className="auth-input"
                      value={newAddr.pincode}
                      onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                      maxLength={10}
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="chk-addr-label">Label (optional)</label>
                    <input
                      id="chk-addr-label"
                      name="label"
                      type="text"
                      autoComplete="off"
                      placeholder="Home / Office"
                      className="auth-input"
                      value={newAddr.label}
                      onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    />
                  </div>
                </div>
                <button className="button button-amber" type="submit" disabled={addAddressMutation.isPending}>
                  {addAddressMutation.isPending ? 'Saving address…' : 'Save delivery address'}
                </button>
              </form>
            )}
          </section>

          {/* 2. Seller-Wise Order Breakdown */}
          {effectiveAddressId && (
            <section className="chk-card" aria-labelledby="chk-review-heading">
              <div className="chk-card-head">
                <h2 id="chk-review-heading">
                  <PackageCheck size={18} aria-hidden="true" /> 2. Seller-Wise Order Review
                </h2>
                <Link className="button-text-link" to="/cart">Edit in cart</Link>
              </div>

              {previewQuery.isPending ? (
                <CatalogueState state="loading" title="Validating cart & inventory" message="Revalidating prices, stock, and seller permissions." />
              ) : previewQuery.isError ? (
                <CatalogueState
                  state="error"
                  title="Checkout preview unavailable"
                  message={previewQuery.error?.message}
                  actionLabel="Return to cart"
                  actionHref="/cart"
                />
              ) : preview ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  {!preview.valid && preview.unavailableItems?.length > 0 && (
                    <div className="auth-banner is-error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" />
                      <span>
                        Some cart items are unavailable or exceed available stock. Please update or remove them in your{' '}
                        <Link to="/cart" style={{ fontWeight: 700, color: 'inherit' }}>shopping cart</Link> before confirming.
                      </span>
                    </div>
                  )}

                  {preview.sellerGroups.map((group) => (
                    <div key={group.sellerId} className="chk-seller-group">
                      <div className="chk-seller-group-head">
                        <div>
                          <strong>Seller: {group.storeName}</strong>
                          <span style={{ marginLeft: 8, fontSize: 12.5, color: 'var(--aw-grey)' }}>({group.sellerStateCode})</span>
                        </div>
                        <strong>{formatINR(group.itemSubtotalPaise)}</strong>
                      </div>
                      <ul className="chk-item-list">
                        {group.items.map((item) => (
                          <li key={item.productId} className="chk-item-row">
                            <span>
                              {item.title} × <strong>{item.quantity}</strong>{' '}
                              <span style={{ color: 'var(--aw-grey)' }}>({formatINR(item.unitPricePaise)} each)</span>
                            </span>
                            <strong>{formatINR(item.lineTotalPaise)}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          )}

          {/* 3. Payment Method */}
          {effectiveAddressId && preview && (
            <section className="chk-card" aria-labelledby="chk-payment-heading">
              <div className="chk-card-head">
                <h2 id="chk-payment-heading">
                  <CreditCard size={18} aria-hidden="true" /> 3. Payment Method
                </h2>
                {paymentConfigQuery.data?.enabled && (
                  <span className="dash-status-pill">
                    Razorpay ({paymentConfigQuery.data?.mode || 'test'} mode)
                  </span>
                )}
              </div>
              <div className="chk-payment-box">
                <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <div>
                  <strong>
                    {paymentConfigQuery.data?.enabled
                      ? `Unified Razorpay Checkout (${paymentConfigQuery.data?.mode || 'test'} mode)`
                      : 'Awaiting-Payment Order Confirmation'}
                  </strong>
                  <p style={{ margin: '4px 0 0', color: 'var(--aw-slate)' }}>
                    {paymentConfigQuery.data?.enabled
                      ? `Confirming creates your parent order across ${preview.summary.sellerOrderCount} seller suborder(s) and reserves stock for 15 minutes before opening Razorpay payment on your order page.`
                      : `Confirming creates an awaiting-payment parent order across ${preview.summary.sellerOrderCount} seller(s) and reserves stock for 15 minutes.`}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Sticky Order & Payment Summary */}
        {effectiveAddressId && preview && (
          <aside className="cart-summary-card" ref={summaryRef} aria-label="Order payment summary">
            <div style={{ borderBottom: '1px solid var(--mkt-border)', paddingBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Order &amp; Payment Summary</h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--aw-grey)' }}>
                {preview.summary.sellerOrderCount} seller {preview.summary.sellerOrderCount === 1 ? 'suborder' : 'suborders'} · Authoritative backend pricing
              </p>
            </div>

            <div className="cart-summary-rows">
              <div className="cart-summary-line">
                <span>Items subtotal (tax-inclusive)</span>
                <strong>{formatINR(preview.summary.itemSubtotalPaise)}</strong>
              </div>
              <div className="cart-summary-line">
                <span>Shipping</span>
                <span>{preview.summary.shippingPaise ? formatINR(preview.summary.shippingPaise) : 'Free'}</span>
              </div>
              <div className="cart-summary-total">
                <span>Total payable</span>
                <span>{formatINR(preview.summary.grandTotalPaise)}</span>
              </div>
            </div>

            <button
              className="button button-amber w-full"
              type="button"
              disabled={!preview.valid || confirmMutation.isPending}
              onClick={() => {
                if (!confirmMutation.isPending) confirmMutation.mutate()
              }}
            >
              <Lock size={15} aria-hidden="true" />
              <span>
                {confirmMutation.isPending
                  ? 'Creating order & reserving stock…'
                  : `Confirm & Pay ${formatINR(preview.summary.grandTotalPaise)}`}
              </span>
            </button>

            {!preview.valid && (
              <p className="auth-hint" role="status">
                Resolve unavailable cart items in your shopping cart to enable order confirmation.
              </p>
            )}

            <Link className="button button-outline w-full" to="/cart" style={{ textAlign: 'center' }}>
              Return to cart
            </Link>
          </aside>
        )}
      </div>

      {effectiveAddressId && preview && !summaryVisible && (
        <div className="chk-mobile-sticky-bar" role="region" aria-label="Checkout action bar">
          <div className="pdp-sticky-meta">
            <span className="pdp-sticky-stock">Total payable</span>
            <strong className="pdp-sticky-price">{formatINR(preview.summary.grandTotalPaise)}</strong>
          </div>
          <button
            className="button button-amber pdp-sticky-cta"
            type="button"
            disabled={!preview.valid || confirmMutation.isPending}
            onClick={() => {
              if (!confirmMutation.isPending) confirmMutation.mutate()
            }}
          >
            {confirmMutation.isPending
              ? 'Confirming…'
              : !preview.valid
                ? 'Cart needs updates'
                : `Confirm & Pay ${formatINR(preview.summary.grandTotalPaise)}`}
          </button>
        </div>
      )}
    </MarketplaceShell>
  )
}
