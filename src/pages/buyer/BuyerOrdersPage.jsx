import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Star,
  Store,
  Truck,
  X,
  XCircle,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  cancelBuyerOrder,
  cancelBuyerSuborder,
  confirmBuyerSuborderDelivery,
  fetchBuyerOrderDetail,
  fetchBuyerOrders,
} from '@/api/buyer.js'
import { fetchPaymentConfig, initiateOrderPayment, verifyOrderPayment } from '@/api/payments.js'
import { createBuyerReview, fetchBuyerReviewEligibility, updateBuyerReview } from '@/api/reviews.js'
import { OrderTrackingTimeline } from '@/components/orders/OrderTrackingTimeline.jsx'
import { RefundSummaryCard, ShipmentInfoCard } from '@/components/orders/ShipmentInfoCard.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'

function loadRazorpayCheckoutScript() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(window.Razorpay)
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay))
      existing.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout.')))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(window.Razorpay)
    script.onerror = () => reject(new Error('Could not load Razorpay Checkout.'))
    document.body.appendChild(script)
  })
}

const PAYMENT_STATUS_META = {
  created: { label: 'Awaiting payment', tone: 'is-warn', Icon: Clock },
  pending: { label: 'Payment pending', tone: 'is-warn', Icon: Clock },
  pending_capture: { label: 'Pending capture', tone: 'is-info', Icon: Clock },
  paid: { label: 'Paid', tone: 'is-success', Icon: CheckCircle2 },
  failed: { label: 'Payment failed', tone: 'is-danger', Icon: XCircle },
  needs_review: { label: 'Needs review', tone: 'is-danger', Icon: AlertCircle },
  partially_refunded: { label: 'Partially refunded', tone: 'is-info', Icon: CreditCard },
  refunded: { label: 'Refunded', tone: 'is-neutral', Icon: CreditCard },
  cancelled: { label: 'Cancelled', tone: 'is-neutral', Icon: XCircle },
  expired: { label: 'Expired', tone: 'is-neutral', Icon: XCircle },
}

const FULFILMENT_STATUS_META = {
  awaiting_payment: { label: 'Awaiting payment', tone: 'is-warn' },
  placed: { label: 'Order placed', tone: 'is-info' },
  accepted: { label: 'Accepted', tone: 'is-info' },
  packed: { label: 'Packed', tone: 'is-info' },
  shipped: { label: 'Shipped', tone: 'is-info' },
  partially_shipped: { label: 'Partially shipped', tone: 'is-info' },
  delivered: { label: 'Delivered', tone: 'is-success' },
  partially_delivered: { label: 'Partially delivered', tone: 'is-success' },
  completed: { label: 'Completed', tone: 'is-success' },
  cancelled: { label: 'Cancelled', tone: 'is-danger' },
  partially_cancelled: { label: 'Partially cancelled', tone: 'is-warn' },
  rejected: { label: 'Rejected', tone: 'is-danger' },
}

const PAYMENT_FILTERS = [
  { key: 'all', label: 'All on page' },
  { key: 'awaiting_payment', label: 'Awaiting payment' },
  { key: 'paid', label: 'Paid' },
  { key: 'partially_refunded', label: 'Partially refunded' },
  { key: 'refunded', label: 'Refunded' },
  { key: 'failed', label: 'Failed' },
  { key: 'needs_review', label: 'Needs review' },
  { key: 'cancelled', label: 'Cancelled / Expired' },
]

function getPaymentStatusMeta(state) {
  const key = String(state || '').toLowerCase()
  return (
    PAYMENT_STATUS_META[key] || {
      label: state ? String(state).replace(/_/g, ' ') : 'Unknown',
      tone: 'is-neutral',
      Icon: CreditCard,
    }
  )
}

function getFulfilmentStatusMeta(state) {
  const key = String(state || '').toLowerCase()
  return (
    FULFILMENT_STATUS_META[key] || {
      label: state ? String(state).replace(/_/g, ' ') : 'Unknown',
      tone: 'is-neutral',
    }
  )
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCountdown(expiresAt, nowMs) {
  if (!expiresAt) return null
  const target = new Date(expiresAt).getTime()
  if (Number.isNaN(target)) return null
  const diffSec = Math.floor((target - nowMs) / 1000)
  if (diffSec <= 0) return { expired: true, text: 'Reservation window expired' }
  const mins = Math.floor(diffSec / 60)
  const secs = diffSec % 60
  return {
    expired: false,
    text: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} remaining`,
  }
}

function OrderItemReviewPanel({ productId, titleSnapshot, onClose }) {
  const queryClient = useQueryClient()
  const [draftRating, setDraftRating] = useState(null)
  const [draftTitle, setDraftTitle] = useState(null)
  const [draftBody, setDraftBody] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const eligibilityQuery = useQuery({
    queryKey: ['buyer-review-eligibility', productId],
    queryFn: () => fetchBuyerReviewEligibility(productId),
    enabled: Boolean(productId),
  })

  const myReview = eligibilityQuery.data?.myReview
  const rating = draftRating ?? Number(myReview?.rating || 5)
  const title = draftTitle ?? (myReview?.title || '')
  const body = draftBody ?? (myReview?.body || '')

  const submitMutation = useMutation({
    mutationFn: () => {
      const existing = eligibilityQuery.data?.myReview
      const payload = {
        rating: Number(rating),
        title: title.trim() || undefined,
        body: body.trim(),
      }
      return existing?.id ? updateBuyerReview(existing.id, payload) : createBuyerReview(productId, payload)
    },
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Your review has been saved.' })
      queryClient.invalidateQueries({ queryKey: ['buyer-review-eligibility', productId] })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err?.message || 'Could not save review.' })
    },
  })

  const canReview = Boolean(eligibilityQuery.data?.canReview || myReview)

  return (
    <div className="ord-review-box" role="region" aria-label={`Review ${titleSnapshot}`}>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs text-[var(--aw-navy)]">
          {myReview ? 'Edit your verified review' : 'Write a verified review'}
        </strong>
        <button type="button" className="button button-outline text-xs" onClick={onClose}>
          Close
        </button>
      </div>

      {eligibilityQuery.isPending ? (
        <p className="m-0 text-xs text-[var(--aw-grey)]">Checking review eligibility…</p>
      ) : eligibilityQuery.isError ? (
        <p className="m-0 text-xs text-red-700">{eligibilityQuery.error?.message || 'Could not verify review eligibility.'}</p>
      ) : !canReview ? (
        <p className="m-0 text-xs text-[var(--aw-slate)]">
          {eligibilityQuery.data?.reason || 'Verified purchase delivery is required before reviewing this item.'}
        </p>
      ) : (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setFeedback(null)
            submitMutation.mutate()
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-[var(--aw-navy)]" htmlFor={`rev-rating-${productId}`}>
              Rating:
            </label>
            <select
              id={`rev-rating-${productId}`}
              className="auth-input"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
              value={rating}
              onChange={(e) => setDraftRating(Number(e.target.value))}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            className="auth-input"
            value={title}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Review headline (optional)"
            maxLength={120}
          />
          <textarea
            className="auth-input"
            rows={3}
            required
            value={body}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Share your experience with build quality, output, and delivery…"
            maxLength={1500}
          />
          {feedback && (
            <p className={`m-0 text-xs ${feedback.type === 'error' ? 'text-red-700' : 'text-emerald-800'}`} role="status">
              {feedback.text}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="button button-amber text-xs" disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Saving…' : myReview ? 'Update review' : 'Submit review'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export function BuyerOrdersPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlOrderId = Number(searchParams.get('orderId')) || null

  const [page, setPage] = useState(1)
  const [selectedOrderId, setSelectedOrderId] = useState(urlOrderId)
  const [searchTerm, setSearchTerm] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [cancelNotice, setCancelNotice] = useState('')
  const [paymentStatusNote, setPaymentStatusNote] = useState('')
  const [paymentBannerTone, setPaymentBannerTone] = useState('is-info')
  const [paymentBusy, setPaymentBusy] = useState(false)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [openReviewProductId, setOpenReviewProductId] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const pageRef = useRef(null)
  const detailRef = useRef(null)
  const hasAnimatedEntrance = useRef(false)

  useEffect(() => {
    setSelectedOrderId(urlOrderId)
    setOpenReviewProductId(null)
  }, [urlOrderId])

  const selectOrder = (orderId) => {
    setSelectedOrderId(orderId)
    setOpenReviewProductId(null)
    setCancelNotice('')
    setPaymentStatusNote('')
    const next = new URLSearchParams(searchParams)
    if (orderId) {
      next.set('orderId', String(orderId))
    } else {
      next.delete('orderId')
    }
    setSearchParams(next, { replace: true })
  }

  const paymentConfigQuery = useQuery({
    queryKey: ['payments', 'config'],
    queryFn: fetchPaymentConfig,
  })

  const ordersQuery = useQuery({
    queryKey: ['buyer', 'orders', page],
    queryFn: () => fetchBuyerOrders({ page, pageSize: 10 }),
  })

  const detailQuery = useQuery({
    queryKey: ['buyer', 'order', selectedOrderId],
    queryFn: () => fetchBuyerOrderDetail(selectedOrderId),
    enabled: Boolean(selectedOrderId),
  })

  const activeOrder = detailQuery.data?.order || null
  const reservationExpiresAt = activeOrder?.reservations?.[0]?.expiresAt || null
  const showReservationTimer = Boolean(
    activeOrder &&
      ['created', 'pending', 'failed'].includes(activeOrder.paymentState) &&
      reservationExpiresAt,
  )

  useEffect(() => {
    if (!showReservationTimer) return undefined
    setNowMs(Date.now())
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [showReservationTimer, reservationExpiresAt])

  useGSAP(
    () => {
      if (hasAnimatedEntrance.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimatedEntrance.current = true
      gsap.from('.ord-entrance', {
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

  useGSAP(
    () => {
      if (!activeOrder?.id || prefersReducedMotion() || !detailRef.current) return
      gsap.fromTo(
        detailRef.current,
        { opacity: 0.65, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: MOTION_DURATIONS.fast,
          ease: MOTION_EASINGS.smooth,
          clearProps: 'transform,opacity',
        },
      )
    },
    { dependencies: [activeOrder?.id], scope: detailRef },
  )

  const cancelMutation = useMutation({
    mutationFn: ({ note } = {}) => cancelBuyerOrder(selectedOrderId, note ? { note } : {}),
    onSuccess: async (res) => {
      setCancelTarget(null)
      setCancelReason('')
      setCancelNotice(
        res?.cancelledSuborders
          ? `Order cancelled (${res.cancelledSuborders} seller order(s)). Refund obligation of ${formatINR(res.totalObligationPaise || 0)} recorded.`
          : 'Unpaid order cancelled and inventory reservation released.',
      )
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
    },
    onError: async (err) => {
      setCancelTarget(null)
      setCancelNotice(err.message)
      if (err?.status === 409) {
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
      }
    },
  })

  const cancelSuborderMutation = useMutation({
    mutationFn: ({ suborderId, note }) => cancelBuyerSuborder(suborderId, note ? { note } : {}),
    onSuccess: async (res) => {
      setCancelTarget(null)
      setCancelReason('')
      setCancelNotice(
        `Seller order ${res?.suborderNo || ''} cancelled. Refund obligation of ${formatINR(res?.restoration?.refundAmountPaise || 0)} recorded for processing.`,
      )
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
    },
    onError: async (err) => {
      setCancelTarget(null)
      setCancelNotice(err.message)
      if (err?.status === 409) {
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
      }
    },
  })

  const confirmDeliveryMutation = useMutation({
    mutationFn: (suborderId) => confirmBuyerSuborderDelivery(suborderId, {}),
    onSuccess: async () => {
      setCancelNotice('Delivery confirmed. Thank you for verifying receipt.')
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'dashboard'] })
    },
    onError: async (err) => {
      setCancelNotice(err.message)
      if (err?.status === 409) {
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
        await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', selectedOrderId] })
      }
    },
  })

  async function handlePayNow(order) {
    if (paymentBusy) return
    setPaymentBusy(true)
    setPaymentBannerTone('is-info')
    setPaymentStatusNote('Initializing Razorpay payment session…')
    try {
      const init = await initiateOrderPayment(order.id)
      setPaymentStatusNote('Loading Razorpay Checkout…')
      const RazorpayCtor = await loadRazorpayCheckoutScript()
      if (typeof RazorpayCtor !== 'function') {
        throw new Error('Razorpay Checkout SDK is unavailable.')
      }

      setPaymentStatusNote('Opening Razorpay payment popup…')
      const rzp = new RazorpayCtor({
        key: init.keyId,
        amount: init.amountPaise,
        currency: init.currency,
        name: 'Green Hour Energy',
        description: `Order ${init.orderNo} (Test Mode)`,
        order_id: init.providerOrderId,
        handler: async (response) => {
          setPaymentBannerTone('is-info')
          setPaymentStatusNote('Verifying payment capture with server…')
          try {
            const verified = await verifyOrderPayment({
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            const outcome = verified?.verification?.outcome
            if (outcome === 'paid' || outcome === 'already_paid') {
              setPaymentBannerTone('is-success')
              setPaymentStatusNote('Payment verified and order confirmed.')
            } else if (outcome === 'pending_capture') {
              setPaymentBannerTone('is-info')
              setPaymentStatusNote('Payment authorized and awaiting capture confirmation.')
            } else if (outcome === 'needs_review') {
              setPaymentBannerTone('is-error')
              setPaymentStatusNote('Payment requires administrator review. Do not retry blindly.')
            } else {
              setPaymentBannerTone('is-error')
              setPaymentStatusNote('Payment verification reported failure. You may retry.')
            }
            await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
            await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', order.id] })
            await queryClient.invalidateQueries({ queryKey: ['cart'] })
          } catch (err) {
            setPaymentBannerTone('is-error')
            setPaymentStatusNote(err.message || 'Payment verification failed.')
          } finally {
            setPaymentBusy(false)
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentBannerTone('is-info')
            setPaymentStatusNote('Checkout dismissed before completion. You can safely retry payment.')
            setPaymentBusy(false)
          },
        },
      })
      if (typeof rzp.on === 'function') {
        rzp.on('payment.failed', (resp) => {
          setPaymentBannerTone('is-error')
          setPaymentStatusNote(resp?.error?.description || 'Payment failed in test checkout. You may retry.')
          setPaymentBusy(false)
        })
      }
      rzp.open()
    } catch (err) {
      setPaymentBannerTone('is-error')
      setPaymentStatusNote(err.message || 'Could not start Razorpay checkout.')
      setPaymentBusy(false)
    }
  }

  const items = ordersQuery.data?.items || []
  const pagination = ordersQuery.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return items.filter((row) => {
      if (q && !String(row.orderNo || '').toLowerCase().includes(q)) {
        return false
      }
      if (paymentFilter === 'all') return true
      if (paymentFilter === 'awaiting_payment') {
        return ['created', 'pending', 'pending_capture'].includes(row.paymentState)
      }
      if (paymentFilter === 'cancelled') {
        return ['cancelled', 'expired'].includes(row.paymentState)
      }
      return row.paymentState === paymentFilter
    })
  }, [items, searchTerm, paymentFilter])

  const reservationCountdown = showReservationTimer
    ? formatCountdown(reservationExpiresAt, nowMs)
    : null

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Orders' }]}>
      <div className="ord-page" ref={pageRef}>
        <div className="ord-entrance">
          <DashboardPageHeader
            title="My Orders"
            description="Track multi-vendor shipments, complete pending payments, and manage cancellations or refunds."
            action={
              <span className="ord-badge is-info">
                <Package size={13} aria-hidden="true" />
                {pagination.total} total order{pagination.total === 1 ? '' : 's'}
              </span>
            }
          />
        </div>

        {ordersQuery.isPending ? (
          <DashboardState state="loading" title="Loading orders" message="Fetching your order history." />
        ) : ordersQuery.isError ? (
          <DashboardState
            state="error"
            title="Could not load orders"
            message={ordersQuery.error?.message}
            onRetry={() => ordersQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <DashboardState
            state="empty"
            title="You have no orders yet"
            message="Your confirmed orders, payment receipts, and seller tracking details will appear here."
            actionLabel="Explore marketplace"
            actionTo="/products"
          />
        ) : (
          <>
            <section className="ord-glass-card ord-toolbar ord-entrance" aria-label="Filter loaded orders">
              <div className="ord-toolbar-top">
                <div className="ord-search-wrap">
                  <Search
                    size={15}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--aw-grey)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    type="search"
                    className="ord-search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter by order reference on this page…"
                    aria-label="Filter orders by order reference on this page"
                  />
                </div>
                <span className="text-xs font-semibold text-[var(--aw-slate)]">
                  Showing {filteredItems.length} of {items.length} on page {pagination.page}
                </span>
              </div>

              <div className="ord-filter-pills" role="group" aria-label="Filter by payment status on current page">
                {PAYMENT_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`ord-filter-pill ${paymentFilter === f.key ? 'is-active' : ''}`}
                    onClick={() => setPaymentFilter(f.key)}
                    aria-pressed={paymentFilter === f.key}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <p className="ord-filter-note">
                Search and payment filters apply to the currently loaded page (up to 10 orders per page). Use pagination
                below to browse older orders.
              </p>
            </section>

            <div className={`ord-layout ${selectedOrderId ? 'has-selection' : ''}`}>
              <div className="ord-list-col ord-entrance">
                {filteredItems.length === 0 ? (
                  <div className="ord-glass-card">
                    <p className="m-0 font-bold text-[var(--aw-navy)]">No matching orders on this page</p>
                    <p className="m-0 text-sm text-[var(--aw-slate)]">
                      No orders on page {pagination.page} match your current search or payment filter.
                    </p>
                    <div>
                      <button
                        type="button"
                        className="button button-outline text-xs"
                        onClick={() => {
                          setSearchTerm('')
                          setPaymentFilter('all')
                        }}
                      >
                        Reset page filters
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredItems.map((row) => {
                    const payMeta = getPaymentStatusMeta(row.paymentState)
                    const PayIcon = payMeta.Icon
                    const isSelected = Number(selectedOrderId) === Number(row.id)
                    return (
                      <article
                        key={row.id}
                        className={`ord-order-card ${isSelected ? 'is-selected' : ''}`}
                      >
                        <div className="ord-order-head">
                          <div>
                            <div className="ord-order-ref">{row.orderNo}</div>
                            <div className="text-xs text-[var(--aw-grey)]">
                              Placed {formatDateTime(row.createdAt)}
                            </div>
                          </div>
                          <span className={`ord-badge ${payMeta.tone}`}>
                            <PayIcon size={12} aria-hidden="true" />
                            {payMeta.label}
                          </span>
                        </div>

                        <div className="ord-order-meta">
                          <div className="ord-meta-cell">
                            <span className="ord-meta-k">Seller shipments</span>
                            <span className="ord-meta-v">
                              {row.sellerOrderCount} {row.sellerOrderCount === 1 ? 'seller' : 'sellers'}
                            </span>
                          </div>
                          <div className="ord-meta-cell">
                            <span className="ord-meta-k">Subtotal</span>
                            <span className="ord-meta-v">{formatINR(row.itemSubtotalPaise)}</span>
                          </div>
                          <div className="ord-meta-cell">
                            <span className="ord-meta-k">Order total</span>
                            <span className="ord-meta-v">{formatINR(row.grandTotalPaise)}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            className={`button text-xs ${isSelected ? 'button-amber' : 'button-outline'}`}
                            onClick={() => selectOrder(row.id)}
                          >
                            {isSelected ? 'Viewing details' : 'View order details'}
                          </button>
                          <Link
                            className="button button-outline text-xs"
                            to={`/account/orders/${row.id}/confirmation`}
                          >
                            Order summary
                          </Link>
                        </div>
                      </article>
                    )
                  })
                )}

                <div className="ord-glass-card">
                  <div className="dash-pagination" style={{ marginTop: 0 }}>
                    <span>
                      Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        Previous
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {selectedOrderId && (
                <section
                  ref={detailRef}
                  className="ord-detail-col ord-glass-card"
                  aria-live="polite"
                  aria-label="Selected order details"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="m-0 text-lg font-extrabold text-[var(--aw-navy)]">
                        Order Details
                      </h2>
                      <p className="m-0 text-xs text-[var(--aw-grey)]">
                        Authoritative payment, seller fulfilment, and shipment tracking
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeOrder?.id && (
                        <Link
                          className="button button-outline text-xs"
                          to={`/account/orders/${activeOrder.id}/confirmation`}
                        >
                          Confirmation summary
                        </Link>
                      )}
                      <button
                        className="button button-outline text-xs"
                        type="button"
                        onClick={() => selectOrder(null)}
                        aria-label="Close order details"
                      >
                        <X size={14} aria-hidden="true" /> Close
                      </button>
                    </div>
                  </div>

                  {detailQuery.isPending ? (
                    <DashboardState
                      state="loading"
                      title="Loading order details"
                      message="Retrieving seller shipments, payment state, and tracking history."
                    />
                  ) : detailQuery.isError ? (
                    <DashboardState
                      state="error"
                      title="Order unavailable"
                      message={
                        detailQuery.error?.message ||
                        'This order could not be loaded or is not accessible to your account.'
                      }
                      onRetry={() => detailQuery.refetch()}
                    />
                  ) : activeOrder ? (
                    (() => {
                      const payMeta = getPaymentStatusMeta(activeOrder.paymentState)
                      const fulMeta = getFulfilmentStatusMeta(activeOrder.fulfilmentStatus)
                      const PayIcon = payMeta.Icon
                      const confirmedRefunded = Number(activeOrder.refundSummary?.confirmedRefundedPaise || 0)
                      const netPaidPaise = Math.max(
                        0,
                        Number(activeOrder.grandTotalPaise || 0) - confirmedRefunded,
                      )
                      const awaitingPayment = ['created', 'pending', 'failed'].includes(activeOrder.paymentState)

                      return (
                        <div className="grid gap-4">
                          {cancelNotice && (
                            <div className="auth-banner is-info" role="status">
                              <span>{cancelNotice}</span>
                            </div>
                          )}
                          {paymentStatusNote && (
                            <div
                              className={`auth-banner ${paymentBannerTone}`}
                              role={paymentBannerTone === 'is-error' ? 'alert' : 'status'}
                            >
                              <span>{paymentStatusNote}</span>
                            </div>
                          )}

                          <div className="ord-summary-grid">
                            <div className="ord-summary-box">
                              <span className="ord-meta-k">Parent order</span>
                              <strong className="text-base text-[var(--aw-navy)]">
                                {activeOrder.orderNo}
                              </strong>
                              <span className="text-xs text-[var(--aw-slate)]">
                                Placed {formatDateTime(activeOrder.createdAt)} · {activeOrder.currency || 'INR'}
                              </span>
                              <div className="flex flex-wrap gap-2 pt-1">
                                <span className={`ord-badge ${payMeta.tone}`}>
                                  <PayIcon size={12} aria-hidden="true" />
                                  Payment: {payMeta.label}
                                </span>
                                <span className={`ord-badge ${fulMeta.tone}`}>
                                  <Truck size={12} aria-hidden="true" />
                                  Fulfilment: {fulMeta.label}
                                </span>
                              </div>
                            </div>

                            <div className="ord-summary-box">
                              <span className="ord-meta-k">Financial summary</span>
                              <div className="grid gap-1 text-xs text-[var(--aw-slate)]">
                                <div className="flex justify-between gap-2">
                                  <span>Product subtotal</span>
                                  <strong className="text-[var(--aw-navy)]">
                                    {formatINR(activeOrder.itemSubtotalPaise)}
                                  </strong>
                                </div>
                                <div className="flex justify-between gap-2">
                                  <span>Shipping charges</span>
                                  <strong className="text-[var(--aw-navy)]">
                                    {formatINR(activeOrder.shippingTotalPaise)}
                                  </strong>
                                </div>
                                <div className="flex justify-between gap-2 border-t border-[var(--mkt-border)] pt-1 text-sm">
                                  <strong className="text-[var(--aw-navy)]">
                                    Order total {activeOrder.taxInclusive ? '(incl. taxes)' : ''}
                                  </strong>
                                  <strong className="text-[var(--aw-navy)]">
                                    {formatINR(activeOrder.grandTotalPaise)}
                                  </strong>
                                </div>
                                {confirmedRefunded > 0 && (
                                  <>
                                    <div className="flex justify-between gap-2 text-emerald-800">
                                      <span>Confirmed refunded</span>
                                      <strong>-{formatINR(confirmedRefunded)}</strong>
                                    </div>
                                    <div className="flex justify-between gap-2 font-bold text-[var(--aw-navy)]">
                                      <span>Remaining net payment</span>
                                      <span>{formatINR(netPaidPaise)}</span>
                                    </div>
                                  </>
                                )}
                                {activeOrder.payment?.providerPaymentId && (
                                  <div className="text-[11px] text-[var(--aw-grey)] pt-0.5">
                                    Payment ID: <span className="font-mono">{activeOrder.payment.providerPaymentId}</span>
                                    {activeOrder.payment.capturedAt
                                      ? ` · Captured ${formatDateTime(activeOrder.payment.capturedAt)}`
                                      : ''}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {awaitingPayment && (
                            <div className="auth-banner is-info" role="note">
                              <span>
                                {paymentConfigQuery.data?.configured ? (
                                  <>
                                    Razorpay Test Mode ready.{' '}
                                    {reservationExpiresAt ? (
                                      <>
                                        Inventory reservation held until {formatDateTime(reservationExpiresAt)}
                                        {reservationCountdown ? ` (${reservationCountdown.text})` : ''}.
                                      </>
                                    ) : (
                                      'Complete payment to confirm seller fulfilment.'
                                    )}
                                  </>
                                ) : (
                                  'Online payment gateway is currently disabled (Razorpay test credentials are not configured on the server).'
                                )}
                              </span>
                            </div>
                          )}

                          {activeOrder.payment?.status === 'pending' && !activeOrder.payment?.providerOrderId && (
                            <div className="auth-banner is-info" role="status">
                              <span>
                                Payment is being verified with Razorpay. Please check back shortly before retrying.
                              </span>
                            </div>
                          )}

                          {activeOrder.paymentState === 'pending_capture' && (
                            <div className="auth-banner is-info" role="status">
                              <span>
                                Your payment has been authorized and is awaiting capture confirmation from Razorpay.
                              </span>
                            </div>
                          )}

                          {activeOrder.paymentState === 'needs_review' && (
                            <div className="auth-banner is-error" role="alert">
                              <span>
                                Payment is under administrator review. Please contact support before attempting repayment.
                              </span>
                            </div>
                          )}

                          {activeOrder.addressSnapshot && (
                            <div className="ord-summary-box">
                              <span className="ord-meta-k flex items-center gap-1.5">
                                <MapPin size={12} aria-hidden="true" />
                                Historical delivery address
                              </span>
                              <p className="m-0 text-xs text-[var(--aw-navy)] leading-relaxed">
                                <strong>{activeOrder.addressSnapshot.recipientName}</strong>
                                {activeOrder.addressSnapshot.phone ? ` (${activeOrder.addressSnapshot.phone})` : ''}
                                <br />
                                {activeOrder.addressSnapshot.line1}
                                {activeOrder.addressSnapshot.line2 ? `, ${activeOrder.addressSnapshot.line2}` : ''},{' '}
                                {activeOrder.addressSnapshot.city}, {activeOrder.addressSnapshot.stateCode}{' '}
                                {activeOrder.addressSnapshot.pincode}
                              </p>
                            </div>
                          )}

                          {(awaitingPayment || activeOrder.canCancel) && (
                            <div className="flex flex-wrap gap-2.5">
                              {awaitingPayment && (
                                <button
                                  className="button button-amber"
                                  type="button"
                                  disabled={paymentBusy || !paymentConfigQuery.data?.configured}
                                  onClick={() => handlePayNow(activeOrder)}
                                >
                                  {paymentBusy
                                    ? 'Processing payment…'
                                    : activeOrder.paymentState === 'failed'
                                      ? 'Retry payment (Razorpay Test)'
                                      : 'Pay Now (Razorpay Test)'}
                                </button>
                              )}
                              {activeOrder.canCancel && (
                                <button
                                  className="button button-outline"
                                  type="button"
                                  disabled={
                                    cancelMutation.isPending || cancelSuborderMutation.isPending || paymentBusy
                                  }
                                  onClick={() => {
                                    if (activeOrder.paymentState === 'created') {
                                      cancelMutation.mutate({})
                                    } else {
                                      setCancelReason('')
                                      setCancelTarget({ type: 'order', order: activeOrder })
                                    }
                                  }}
                                >
                                  {cancelMutation.isPending
                                    ? 'Cancelling…'
                                    : activeOrder.paymentState === 'created'
                                      ? 'Cancel unpaid order'
                                      : 'Cancel order'}
                                </button>
                              )}
                            </div>
                          )}

                          <RefundSummaryCard
                            refundSummary={activeOrder.refundSummary}
                            refunds={activeOrder.refunds}
                          />

                          <div className="grid gap-3">
                            <h3 className="m-0 text-sm font-extrabold text-[var(--aw-navy)]">
                              Seller-Wise Shipments ({activeOrder.sellerOrders.length})
                            </h3>
                            {activeOrder.sellerOrders.map((so) => {
                              const soMeta = getFulfilmentStatusMeta(so.status)
                              const isDelivered = ['delivered', 'completed'].includes(so.status)
                              const hasShipment = Boolean(so.courier || so.trackingNumber)

                              return (
                                <article key={so.id} className="ord-suborder-card">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <Store size={14} className="text-teal-700" aria-hidden="true" />
                                        <strong className="text-sm text-[var(--aw-navy)]">{so.storeName}</strong>
                                        <span className="text-xs font-mono text-[var(--aw-grey)]">
                                          {so.suborderNo}
                                        </span>
                                      </div>
                                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--aw-slate)]">
                                        <span className={`ord-badge ${soMeta.tone}`}>{soMeta.label}</span>
                                        <span>
                                          Subtotal: <strong className="text-[var(--aw-navy)]">{formatINR(so.itemSubtotalPaise)}</strong>
                                        </span>
                                        {Number(so.shippingTotalPaise || 0) > 0 && (
                                          <span>· Shipping: {formatINR(so.shippingTotalPaise)}</span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                      {so.canCancel && (
                                        <button
                                          className="button button-outline text-xs"
                                          type="button"
                                          disabled={cancelSuborderMutation.isPending || cancelMutation.isPending}
                                          onClick={() => {
                                            setCancelReason('')
                                            setCancelTarget({ type: 'suborder', suborder: so })
                                          }}
                                        >
                                          Cancel seller order
                                        </button>
                                      )}
                                      {so.status === 'delivered' && (
                                        <button
                                          className="button button-amber text-xs"
                                          type="button"
                                          disabled={confirmDeliveryMutation.isPending}
                                          onClick={() => confirmDeliveryMutation.mutate(so.id)}
                                        >
                                          <ShieldCheck size={13} aria-hidden="true" /> Confirm delivery
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  <OrderTrackingTimeline
                                    status={so.status}
                                    events={so.events}
                                    cancellationReason={so.rejectionReason}
                                    cancelledRole={so.cancelledRole}
                                  />

                                  {hasShipment ? (
                                    <ShipmentInfoCard
                                      courier={so.courier}
                                      trackingNumber={so.trackingNumber}
                                      trackingUrl={so.trackingUrl}
                                      shippedAt={so.shippedAt}
                                      deliveredAt={so.deliveredAt}
                                      estimatedDeliveryAt={so.estimatedDeliveryAt}
                                    />
                                  ) : (
                                    <p className="m-0 rounded-lg border border-slate-200/80 bg-white/60 px-3 py-2 text-xs text-[var(--aw-slate)]">
                                      {['cancelled', 'rejected'].includes(so.status)
                                        ? 'No shipment was dispatched because this seller order was cancelled.'
                                        : so.status === 'awaiting_payment'
                                          ? 'Shipment tracking will begin after payment confirmation.'
                                          : 'Tracking details will become available after the seller dispatches the order.'}
                                    </p>
                                  )}

                                  <div className="grid gap-2">
                                    {so.items.map((item) => (
                                      <div key={item.id}>
                                        <div className="ord-item-row">
                                          <div className="min-w-0">
                                            <div className="text-sm font-bold text-[var(--aw-navy)]">
                                              {item.titleSnapshot}
                                            </div>
                                            <div className="text-xs text-[var(--aw-grey)]">
                                              Qty: {item.quantity} × {formatINR(item.unitPricePaise)}
                                              {item.skuSnapshot ? ` · SKU: ${item.skuSnapshot}` : ''}
                                            </div>
                                          </div>
                                          <div className="flex flex-wrap items-center gap-2">
                                            <strong className="text-sm text-[var(--aw-navy)]">
                                              {formatINR(item.lineTotalPaise)}
                                            </strong>
                                            {isDelivered && item.productId && (
                                              <button
                                                type="button"
                                                className="button button-outline text-xs"
                                                onClick={() =>
                                                  setOpenReviewProductId((prev) =>
                                                    prev === item.productId ? null : item.productId,
                                                  )
                                                }
                                              >
                                                <Star size={12} aria-hidden="true" />{' '}
                                                {openReviewProductId === item.productId ? 'Hide review' : 'Review item'}
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        {isDelivered && openReviewProductId === item.productId && (
                                          <OrderItemReviewPanel
                                            productId={item.productId}
                                            titleSnapshot={item.titleSnapshot}
                                            onClose={() => setOpenReviewProductId(null)}
                                          />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </article>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()
                  ) : null}
                </section>
              )}
            </div>
          </>
        )}

        <ConfirmDialog
          open={Boolean(cancelTarget)}
          tone="danger"
          title={cancelTarget?.type === 'order' ? 'Cancel entire paid order?' : 'Cancel this seller order?'}
          description={
            cancelTarget?.type === 'order'
              ? `Cancelling all remaining items in ${cancelTarget.order.orderNo} will restore seller stock and create a refund obligation for ${formatINR(
                  cancelTarget.order.sellerOrders
                    .filter((s) => s.status !== 'cancelled')
                    .reduce((sum, s) => sum + Number(s.itemSubtotalPaise || 0) + Number(s.shippingTotalPaise || 0), 0),
                )}.`
              : cancelTarget?.suborder
                ? `Cancelling ${cancelTarget.suborder.suborderNo} (${cancelTarget.suborder.storeName}) restores stock and creates a refund obligation of ${formatINR(
                    Number(cancelTarget.suborder.itemSubtotalPaise || 0) + Number(cancelTarget.suborder.shippingTotalPaise || 0),
                  )}. Other seller orders in this order continue normal fulfilment.`
                : ''
          }
          confirmLabel={
            cancelMutation.isPending || cancelSuborderMutation.isPending ? 'Cancelling…' : 'Confirm cancellation'
          }
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => {
            if (cancelTarget?.type === 'order') {
              cancelMutation.mutate({ note: cancelReason.trim() || 'Cancelled by buyer' })
            } else if (cancelTarget?.type === 'suborder') {
              cancelSuborderMutation.mutate({
                suborderId: cancelTarget.suborder.id,
                note: cancelReason.trim() || 'Cancelled by buyer',
              })
            }
          }}
        >
          <input
            className="auth-input"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Optional cancellation reason"
          />
        </ConfirmDialog>
      </div>
    </BuyerDashboardLayout>
  )
}
