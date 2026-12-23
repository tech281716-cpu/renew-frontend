import { createElement, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Bell,
  Heart,
  MapPin,
  Package,
  Shield,
  ShoppingBag,
  Truck,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchBuyerDashboard, fetchBuyerDashboardSummary, fetchBuyerRecentOrders } from '@/api/buyer.js'
import { DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { SummarySkeletonGrid, WidgetSkeleton } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'

function getInitials(name, email) {
  const source = String(name || email || 'C').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function BuyerAccountPage() {
  const { user } = useAuth()
  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  const legacyQ = useQuery({
    queryKey: ['buyer', 'dashboard'],
    queryFn: fetchBuyerDashboard,
  })
  const summaryQ = useQuery({
    queryKey: ['buyer', 'dashboard', 'summary', '30d'],
    queryFn: () => fetchBuyerDashboardSummary('30d'),
  })
  const recentQ = useQuery({
    queryKey: ['buyer', 'dashboard', 'recent-orders'],
    queryFn: () => fetchBuyerRecentOrders(6),
  })

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.acc-entrance', {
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

  const profile = legacyQ.data?.profile || user
  const legacyMetrics = legacyQ.data?.metrics || {
    totalOrders: 0,
    activeOrders: 0,
    savedAddresses: 0,
    unreadNotifications: 0,
  }
  const summary = summaryQ.data || { ordersByPaymentState: [], subordersByStatus: [], activeShipments: 0 }
  const recentOrders = recentQ.data?.orders || []

  const totalOrdersCount =
    summary.ordersByPaymentState.reduce((acc, r) => acc + Number(r.count || 0), 0) || legacyMetrics.totalOrders

  const shortcuts = [
    { to: '/account/orders', label: 'My Orders', desc: 'Track shipments & payments', icon: Package },
    { to: '/account/wishlist', label: 'Wishlist', desc: 'Saved solar & energy gear', icon: Heart },
    { to: '/account/addresses', label: 'Saved Addresses', desc: 'Manage delivery locations', icon: MapPin },
    { to: '/account/profile', label: 'Profile', desc: 'Update name & phone', icon: UserRound },
    { to: '/account/security', label: 'Account Security', desc: 'Password & session safety', icon: Shield },
    { to: '/cart', label: 'Shopping Cart', desc: 'Review items for checkout', icon: ShoppingBag },
  ]

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Overview' }]}>
      <div className="acc-page" ref={pageRef}>
        <section className="acc-hero-card acc-entrance" aria-label="Account overview">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="acc-avatar" aria-hidden="true">
              {getInitials(profile?.fullName, profile?.email)}
            </div>
            <div className="min-w-0">
              <p className="m-0 text-xs font-bold uppercase tracking-wider text-teal-800">
                Green Hour Energy · Customer Account
              </p>
              <h1 className="m-0 text-xl sm:text-2xl font-extrabold text-[var(--aw-navy)] truncate">
                Welcome, {profile?.fullName || 'Customer'}
              </h1>
              <p className="m-0 text-xs sm:text-sm text-[var(--aw-slate)] truncate">
                {profile?.email || '—'}
                {profile?.phone ? ` · ${profile.phone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link className="button button-outline" to="/account/orders">
              My Orders
            </Link>
            <Link className="button button-amber" to="/products">
              <span>Continue shopping</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {summaryQ.isPending && legacyQ.isPending ? (
          <SummarySkeletonGrid count={4} />
        ) : summaryQ.isError && legacyQ.isError ? (
          <DashboardState
            state="error"
            title="Could not load dashboard"
            message={summaryQ.error?.message || legacyQ.error?.message}
            onRetry={() => {
              summaryQ.refetch()
              legacyQ.refetch()
            }}
          />
        ) : (
          <div className="acc-metrics-grid acc-entrance">
            <Link className="acc-metric-card" to="/account/orders">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--aw-grey)]">
                <span>Orders (30d)</span>
                <Package size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <div className="acc-metric-value">{totalOrdersCount}</div>
              <span className="text-xs text-[var(--aw-slate)]">View order history</span>
            </Link>

            <Link className="acc-metric-card" to="/account/orders">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--aw-grey)]">
                <span>Active shipments</span>
                <Truck size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <div className="acc-metric-value">{summary.activeShipments ?? 0}</div>
              <span className="text-xs text-[var(--aw-slate)]">Packed or in transit</span>
            </Link>

            <Link className="acc-metric-card" to="/account/addresses">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--aw-grey)]">
                <span>Saved addresses</span>
                <MapPin size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <div className="acc-metric-value">{legacyMetrics.savedAddresses}</div>
              <span className="text-xs text-[var(--aw-slate)]">Ready for checkout</span>
            </Link>

            <Link className="acc-metric-card" to="/account/notifications">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--aw-grey)]">
                <span>Unread alerts</span>
                <Bell size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <div className="acc-metric-value">{legacyMetrics.unreadNotifications}</div>
              <span className="text-xs text-[var(--aw-slate)]">Account notifications</span>
            </Link>
          </div>
        )}

        <div className="acc-grid-2 acc-entrance">
          <section className="acc-glass-card" aria-labelledby="buyer-status-counts">
            <div className="flex items-center justify-between gap-2">
              <h2 id="buyer-status-counts" className="m-0 text-base font-extrabold text-[var(--aw-navy)]">
                Order counts by payment status (30d)
              </h2>
            </div>
            {summaryQ.isPending ? (
              <WidgetSkeleton height={140} label="Loading order status counts" />
            ) : summaryQ.isError ? (
              <DashboardState
                state="error"
                title="Status counts unavailable"
                message={summaryQ.error?.message}
                onRetry={() => summaryQ.refetch()}
              />
            ) : summary.ordersByPaymentState.length === 0 ? (
              <DashboardState
                state="empty"
                title="No orders in the last 30 days"
                message="Status counts will appear once you place an order."
              />
            ) : (
              <div className="dash-status-chips">
                {summary.ordersByPaymentState.map((item) => (
                  <div key={item.status} className="dash-status-chip-row">
                    <StatusBadge status={item.status} />
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="acc-glass-card" aria-labelledby="buyer-quick-links">
            <div className="flex items-center justify-between gap-2">
              <h2 id="buyer-quick-links" className="m-0 text-base font-extrabold text-[var(--aw-navy)]">
                Account shortcuts
              </h2>
            </div>
            <div className="acc-shortcuts-grid">
              {shortcuts.map(({ to, label, desc, icon }) => (
                <Link key={to} className="acc-shortcut-card" to={to}>
                  {createElement(icon, { size: 17, className: 'text-teal-700 shrink-0 mt-0.5', 'aria-hidden': 'true' })}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--aw-navy)]">{label}</div>
                    <div className="text-xs text-[var(--aw-slate)]">{desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <section className="acc-glass-card acc-entrance" aria-labelledby="recent-orders-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="recent-orders-heading" className="m-0 text-base font-extrabold text-[var(--aw-navy)]">
              Recent orders
            </h2>
            <Link className="button button-outline text-xs" to="/account/orders">
              View all orders
            </Link>
          </div>

          {recentQ.isPending ? (
            <WidgetSkeleton height={180} label="Loading recent orders" />
          ) : recentQ.isError ? (
            <DashboardState
              state="error"
              title="Recent orders unavailable"
              message={recentQ.error?.message}
              onRetry={() => recentQ.refetch()}
            />
          ) : recentOrders.length === 0 ? (
            <DashboardState
              state="empty"
              title="No orders placed yet"
              message="Your orders will appear here once you complete checkout."
              actionLabel="Shop products"
              actionTo="/products"
            />
          ) : (
            <div className="grid gap-2.5">
              {recentOrders.map((r) => (
                <div key={r.id} className="acc-recent-row">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[var(--aw-navy)]">{r.orderNo}</div>
                    <div className="text-xs text-[var(--aw-grey)]">
                      {new Date(r.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.paymentState} />
                    <StatusBadge status={r.fulfilmentStatus} />
                  </div>

                  <div className="flex items-center gap-3">
                    <strong className="text-sm text-[var(--aw-navy)]">{formatINR(r.grandTotalPaise)}</strong>
                    <Link className="button button-outline text-xs" to={`/account/orders?orderId=${r.id}`}>
                      View order
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </BuyerDashboardLayout>
  )
}
