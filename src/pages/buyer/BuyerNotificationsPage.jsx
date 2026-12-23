import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, CreditCard, Package, RefreshCw, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchBuyerNotifications, markBuyerNotificationRead } from '@/api/buyer.js'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'

const FILTER_OPTIONS = [
  { key: 'all', label: 'All on page' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
]

function getNotificationIcon(type) {
  const normalized = String(type || '').toLowerCase()
  if (normalized.includes('payment')) return CreditCard
  if (normalized.includes('ship') || normalized.includes('deliver')) return Truck
  if (normalized.includes('refund')) return RefreshCw
  if (normalized.includes('order')) return Package
  return Bell
}

function getSafeEntityDestination(entityType, entityId) {
  const id = Number(entityId)
  if (!Number.isInteger(id) || id <= 0) return null
  if (String(entityType || '').toLowerCase() === 'order') {
    return `/account/orders?orderId=${id}`
  }
  return null
}

export function BuyerNotificationsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('all')
  const [actionError, setActionError] = useState('')

  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  const query = useQuery({
    queryKey: ['buyer', 'notifications', page],
    queryFn: () => fetchBuyerNotifications({ page, pageSize: 20 }),
  })

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.ntf-entrance', {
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

  const markRead = useMutation({
    mutationFn: markBuyerNotificationRead,
    onSuccess: async () => {
      setActionError('')
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'notifications'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'dashboard'] })
      await queryClient.invalidateQueries({ queryKey: ['buyer', 'notifications', 'shell-badge'] })
    },
    onError: (err) => {
      setActionError(err?.message || 'Could not mark notification as read.')
    },
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  const unreadOnPage = useMemo(() => items.filter((n) => !n.readAt).length, [items])

  const filteredItems = useMemo(() => {
    if (filter === 'unread') return items.filter((n) => !n.readAt)
    if (filter === 'read') return items.filter((n) => Boolean(n.readAt))
    return items
  }, [items, filter])

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Notifications' }]}>
      <div className="acc-page" ref={pageRef}>
        <div className="ntf-entrance">
          <DashboardPageHeader
            title="Notifications"
            description="Order, payment, shipment, and account updates from Green Hour Energy."
            action={
              <span className="ord-badge is-info">
                <Bell size={13} aria-hidden="true" />
                {unreadOnPage} unread on page
              </span>
            }
          />
        </div>

        {actionError && (
          <div className="auth-banner is-error" role="alert">
            <span>{actionError}</span>
          </div>
        )}

        {query.isPending ? (
          <DashboardState state="loading" title="Loading notifications" message="Checking your notification feed." />
        ) : query.isError ? (
          <DashboardState
            state="error"
            title="Could not load notifications"
            message={query.error?.message}
            onRetry={() => query.refetch()}
          />
        ) : items.length === 0 ? (
          <DashboardState
            state="empty"
            title="No notifications yet"
            message="You’re all caught up. Updates about orders and account activity will appear here."
          />
        ) : (
          <>
            <section className="acc-glass-card ntf-entrance" aria-label="Filter loaded notifications">
              <div className="ntf-toolbar">
                <div className="ord-filter-pills" role="group" aria-label="Filter notifications on current page">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`ord-filter-pill ${filter === opt.key ? 'is-active' : ''}`}
                      onClick={() => setFilter(opt.key)}
                      aria-pressed={filter === opt.key}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-[var(--aw-slate)]">
                  Showing {filteredItems.length} of {items.length} on page {pagination.page}
                </span>
              </div>
              <p className="m-0 text-xs text-[var(--aw-grey)]">
                Filter applies to the currently loaded page (up to 20 notifications per page). Use pagination below to
                browse older updates.
              </p>
            </section>

            {filteredItems.length === 0 ? (
              <DashboardState
                state="empty"
                title="No matching notifications on this page"
                message="Try switching the filter back to All on page or browse another page."
              />
            ) : (
              <div className="ntf-list ntf-entrance">
                {filteredItems.map((item) => {
                  const unread = !item.readAt
                  const Icon = getNotificationIcon(item.type)
                  const safeDest = getSafeEntityDestination(item.entityType, item.entityId)

                  return (
                    <article key={item.id} className={`ntf-card${unread ? ' is-unread' : ''}`}>
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            unread ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                          aria-hidden="true"
                        >
                          <Icon size={16} />
                        </span>
                        <div className="min-w-0 grid gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm text-[var(--aw-navy)]">{item.title}</strong>
                            <span className={`ord-badge ${unread ? 'is-info' : 'is-neutral'}`}>
                              {unread ? 'Unread' : 'Read'}
                            </span>
                            {item.type && (
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--aw-grey)]">
                                {String(item.type).replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                          <p className="m-0 text-sm text-[var(--aw-slate)] leading-relaxed">{item.body}</p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--aw-grey)]">
                            <span>
                              {item.createdAt
                                ? new Date(item.createdAt).toLocaleString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </span>
                            {safeDest && (
                              <Link className="font-semibold text-teal-700 underline" to={safeDest}>
                                View order
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {unread && (
                        <button
                          className="button button-outline text-xs"
                          type="button"
                          disabled={markRead.isPending}
                          onClick={() => markRead.mutate(item.id)}
                        >
                          <Check size={14} aria-hidden="true" />
                          <span>Mark read</span>
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            )}

            <div className="acc-glass-card">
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
          </>
        )}
      </div>
    </BuyerDashboardLayout>
  )
}
