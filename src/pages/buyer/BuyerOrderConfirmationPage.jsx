import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ChevronRight, Clock, Lock, Package, Printer, ShoppingBag, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { fetchBuyerOrderDetail } from '@/api/buyer.js'
import { fetchPaymentConfig, initiateOrderPayment, verifyOrderPayment } from '@/api/payments.js'
import { MarketplaceHeader, MarketplaceShell } from '@/components/marketplace/MarketplaceLayout.jsx'
import { OrderTrackingTimeline } from '@/components/orders/OrderTrackingTimeline.jsx'
import { RefundSummaryCard, ShipmentInfoCard } from '@/components/orders/ShipmentInfoCard.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { StatusIndicator } from '@/components/shared/StatusIndicator.jsx'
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

export function BuyerOrderConfirmationPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const queryClient = useQueryClient()
  const confirmBannerRef = useRef(null)
  const [paymentBusy, setPaymentBusy] = useState(false)
  const [paymentNote, setPaymentNote] = useState('')

  const paymentConfigQuery = useQuery({
    queryKey: ['payments', 'config'],
    queryFn: fetchPaymentConfig,
    retry: false,
  })

  const orderQuery = useQuery({
    queryKey: ['buyer', 'order', orderId],
    queryFn: () => fetchBuyerOrderDetail(orderId),
    enabled: Number.isInteger(orderId) && orderId > 0,
  })

  const order = orderQuery.data?.order
  const paymentState = order?.paymentState || 'created'
  const isRefunded = paymentState === 'refunded'
  const isPaid = paymentState === 'paid' || paymentState === 'partially_refunded'
  const isPendingCapture = paymentState === 'pending_capture'
  const isFailed = paymentState === 'failed'
  const needsReview = paymentState === 'needs_review'
  const isCancelled = paymentState === 'cancelled' || paymentState === 'expired'
  const canPay = !isPaid && !isRefunded && !isPendingCapture && !needsReview && !isCancelled

  useGSAP(
    () => {
      if (!isPaid || prefersReducedMotion() || !confirmBannerRef.current) return
      gsap.fromTo(
        confirmBannerRef.current,
        { opacity: 0.72, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: MOTION_DURATIONS.functional,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'transform,opacity',
        }
      )
    },
    { scope: confirmBannerRef, dependencies: [isPaid] }
  )

  async function handlePayOrRetry() {
    if (!order || paymentBusy) return
    setPaymentBusy(true)
    setPaymentNote('Initiating Razorpay test checkout…')
    try {
      const init = await initiateOrderPayment(order.id)
      const RazorpayCtor = await loadRazorpayCheckoutScript()
      if (typeof RazorpayCtor !== 'function') {
        throw new Error('Razorpay Checkout SDK is unavailable.')
      }

      const rzp = new RazorpayCtor({
        key: init.keyId,
        amount: init.amountPaise,
        currency: init.currency,
        name: 'Green Hour Energy',
        description: `Order ${init.orderNo} (${paymentConfigQuery.data?.mode || 'test'} mode)`,
        order_id: init.providerOrderId,
        handler: async (response) => {
          setPaymentNote('Verifying payment capture with server…')
          try {
            const verified = await verifyOrderPayment({
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            const outcome = verified?.verification?.outcome
            if (outcome === 'paid' || outcome === 'already_paid') {
              setPaymentNote('Payment verified and order confirmed.')
            } else if (outcome === 'pending_capture') {
              setPaymentNote('Payment authorized and awaiting capture confirmation.')
            } else if (outcome === 'needs_review') {
              setPaymentNote('Payment requires administrator review.')
            } else {
              setPaymentNote('Payment verification reported failure. You may retry.')
            }
            await queryClient.invalidateQueries({ queryKey: ['buyer', 'orders'] })
            await queryClient.invalidateQueries({ queryKey: ['buyer', 'order', order.id] })
            await queryClient.invalidateQueries({ queryKey: ['cart'] })
          } catch (err) {
            setPaymentNote(err.message || 'Could not verify payment.')
          } finally {
            setPaymentBusy(false)
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentNote('Payment popup closed. You can retry payment anytime while the order is active.')
            setPaymentBusy(false)
          },
        },
      })
      if (typeof rzp.on === 'function') {
        rzp.on('payment.failed', (resp) => {
          setPaymentNote(resp?.error?.description || 'Payment failed. You may retry.')
          setPaymentBusy(false)
        })
      }
      rzp.open()
    } catch (err) {
      setPaymentNote(err.message || 'Could not start Razorpay checkout.')
      setPaymentBusy(false)
    }
  }

  const totalUnits = (order?.sellerOrders || []).reduce(
    (sum, sub) => sum + (sub.items || []).reduce((s, item) => s + Number(item.quantity || 0), 0),
    0,
  )

  return (
    <MarketplaceShell>
      <MarketplaceHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'My Orders', to: '/account/orders' },
          { label: order ? `Confirmation ${order.orderNo}` : 'Order Confirmation' },
        ]}
        title="Order Confirmation"
        description="Backend-verified payment status, parent order summary, and seller-wise fulfilment breakdown."
        rightSlot={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {order && (
              <button
                type="button"
                className="button button-outline inline-flex items-center gap-1.5"
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" />
                <span>Print Order Summary</span>
              </button>
            )}
            {order && (
              <Link className="button button-outline inline-flex items-center gap-1.5" to={`/account/orders?orderId=${order.id}`}>
                <Truck size={15} aria-hidden="true" /> View My Orders
              </Link>
            )}
            <Link className="button button-amber inline-flex items-center gap-1.5" to="/products">
              <ShoppingBag size={15} aria-hidden="true" /> Continue Shopping
            </Link>
          </div>
        }
      />

      <nav className="chk-progress" aria-label="Checkout progress">
        <span className="chk-step is-done">
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>1. Cart</span>
        </span>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="chk-step is-done">
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>2. Checkout</span>
        </span>
        <ChevronRight size={14} aria-hidden="true" />
        <span className={`chk-step${isPaid ? ' is-done' : ' is-current'}`} aria-current="step">
          {isPaid && <CheckCircle2 size={14} aria-hidden="true" />}
          <span>3. Order Confirmation</span>
        </span>
      </nav>

      {orderQuery.isPending && (
        <CatalogueState state="loading" title="Loading order confirmation" message="Fetching verified order and payment details…" />
      )}

      {orderQuery.isError && (
        <CatalogueState
          state="error"
          title="Unable to load order confirmation"
          message={orderQuery.error?.message || 'Order could not be loaded.'}
          actionLabel="Retry"
          onAction={() => orderQuery.refetch()}
        />
      )}

      {order && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div
            ref={confirmBannerRef}
            className={`ocf-status-card ${isPaid ? 'is-paid' : isFailed || needsReview || isCancelled ? 'is-error' : ''}`}
            role="status"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isPaid ? (
                  <CheckCircle2 size={22} style={{ color: '#14532d', flexShrink: 0 }} aria-hidden="true" />
                ) : isFailed || needsReview || isCancelled ? (
                  <AlertCircle size={22} style={{ color: '#b91c1c', flexShrink: 0 }} aria-hidden="true" />
                ) : (
                  <Clock size={22} style={{ color: '#159a92', flexShrink: 0 }} aria-hidden="true" />
                )}
                <div>
                  <strong style={{ display: 'block', fontSize: '1.05rem', color: 'var(--aw-navy)' }}>
                    {isPaid
                      ? `Payment confirmed for order ${order.orderNo}`
                      : isRefunded
                        ? `Order ${order.orderNo} has been fully refunded`
                        : isCancelled
                          ? `Order ${order.orderNo} is ${paymentState}`
                          : isPendingCapture
                            ? `Payment awaiting provider capture for ${order.orderNo}`
                            : needsReview
                              ? `Payment requires administrator review for ${order.orderNo}`
                              : isFailed
                                ? `Payment attempt failed for ${order.orderNo}`
                                : `Order ${order.orderNo} is awaiting payment`}
                  </strong>
                  <span style={{ fontSize: 13.5, color: 'var(--aw-slate)' }}>
                    {isPaid
                      ? 'Your seller suborders are now active for preparation and dispatch.'
                      : isRefunded
                        ? 'All captured funds for this order have been refunded.'
                        : isPendingCapture
                          ? 'Your payment is authorized and awaiting final provider confirmation.'
                          : needsReview
                            ? 'Please wait for administrator reconciliation before retrying.'
                            : isFailed
                              ? 'No funds were captured. You can safely retry payment below.'
                              : isCancelled
                                ? 'This order is closed and cannot be paid.'
                                : 'Complete payment while inventory reservation remains active.'}
                  </span>
                </div>
              </div>

              {canPay && paymentConfigQuery.data?.enabled && (
                <button
                  type="button"
                  className="button button-amber inline-flex items-center gap-1.5"
                  disabled={paymentBusy}
                  onClick={handlePayOrRetry}
                >
                  <Lock size={14} aria-hidden="true" />
                  <span>{paymentBusy ? 'Processing…' : isFailed ? 'Retry Payment' : `Pay ${formatINR(order.grandTotalPaise)}`}</span>
                </button>
              )}
            </div>
          </div>

          {paymentNote && (
            <div className="auth-banner is-info" role="status">
              <span>{paymentNote}</span>
            </div>
          )}

          <div className="ocf-meta-grid">
            <section className="ocf-card">
              <div className="ocf-meta-label">Parent Order</div>
              <div className="ocf-meta-value">{order.orderNo}</div>
              <div style={{ fontSize: 12.5, color: 'var(--aw-grey)' }}>
                Placed {new Date(order.createdAt).toLocaleString('en-IN')} · {totalUnits} units across {order.sellerOrders?.length || 0} sellers
              </div>
            </section>

            <section className="ocf-card">
              <div className="ocf-meta-label">Payment Summary</div>
              <div className="ocf-meta-value">{formatINR(order.grandTotalPaise)}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 12.5 }}>
                <StatusIndicator tone={isPaid ? 'verified' : isFailed || needsReview ? 'warning' : 'neutral'}>
                  {String(paymentState).replace(/_/g, ' ')}
                </StatusIndicator>
                <span style={{ color: 'var(--aw-grey)' }}>Subtotal {formatINR(order.itemSubtotalPaise ?? order.grandTotalPaise)}</span>
              </div>
            </section>

            <section className="ocf-card">
              <div className="ocf-meta-label">Delivery Address Snapshot</div>
              {order.addressSnapshot ? (
                <div style={{ fontSize: 13, color: 'var(--aw-slate)', lineHeight: 1.55 }}>
                  <strong>{order.addressSnapshot.recipientName}</strong> · {order.addressSnapshot.phone}
                  <br />
                  {order.addressSnapshot.line1}
                  {order.addressSnapshot.line2 ? `, ${order.addressSnapshot.line2}` : ''}, {order.addressSnapshot.city},{' '}
                  {order.addressSnapshot.stateCode} — {order.addressSnapshot.pincode}
                </div>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--aw-grey)' }}>Address snapshot unavailable.</div>
              )}
            </section>
          </div>

          <RefundSummaryCard refundSummary={order.refundSummary} refunds={order.refunds} />

          <section className="ocf-card" aria-labelledby="ocf-next-heading">
            <h2 id="ocf-next-heading" style={{ margin: 0, fontSize: '1.05rem' }}>What Happens Next</h2>
            <div className="ocf-steps-grid">
              <div className="ocf-step-tile">
                <strong>1. Payment Verification</strong>
                <span>{isPaid ? 'Completed — payment confirmed.' : 'Awaiting verified payment capture.'}</span>
              </div>
              <div className="ocf-step-tile">
                <strong>2. Seller Preparation</strong>
                <span>Each seller accepts and packs their suborder independently.</span>
              </div>
              <div className="ocf-step-tile">
                <strong>3. Dispatch &amp; Tracking</strong>
                <span>Courier and tracking details appear in My Orders once shipped.</span>
              </div>
              <div className="ocf-step-tile">
                <strong>4. Delivery</strong>
                <span>Follow delivery updates per seller suborder.</span>
              </div>
            </div>
          </section>

          <section className="ocf-card" aria-labelledby="ocf-sellers-heading">
            <h2 id="ocf-sellers-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
              Seller-Wise Order Breakdown ({order.sellerOrders?.length || 0})
            </h2>
            <div style={{ display: 'grid', gap: 14 }}>
              {(order.sellerOrders || []).map((sub) => (
                <div key={sub.id} className="chk-seller-group">
                  <div className="chk-seller-group-head">
                    <div>
                      <strong style={{ fontSize: 14.5 }}>{sub.storeName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>Suborder: {sub.suborderNo}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="dash-status-pill" style={{ textTransform: 'capitalize' }}>
                        {String(sub.status).replace(/_/g, ' ')}
                      </span>
                      <strong>{formatINR(sub.itemSubtotalPaise)}</strong>
                    </div>
                  </div>
                  <OrderTrackingTimeline
                    status={sub.status}
                    events={sub.events}
                    cancellationReason={sub.rejectionReason}
                    cancelledRole={sub.cancelledRole}
                  />
                  <ShipmentInfoCard
                    courier={sub.courier}
                    trackingNumber={sub.trackingNumber}
                    trackingUrl={sub.trackingUrl}
                    shippedAt={sub.shippedAt}
                    deliveredAt={sub.deliveredAt}
                  />
                  <ul className="chk-item-list">
                    {(sub.items || []).map((item) => (
                      <li key={item.id} className="chk-item-row" style={{ paddingTop: 6, borderTop: '1px solid rgba(20, 83, 45, 0.08)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Package size={14} aria-hidden="true" />
                          <span>
                            {item.titleSnapshot} × <strong>{item.quantity}</strong> ({formatINR(item.unitPricePaise)} each)
                          </span>
                        </span>
                        <strong>{formatINR(item.lineTotalPaise)}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </MarketplaceShell>
  )
}
