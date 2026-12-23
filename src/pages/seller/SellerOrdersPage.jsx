import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import {
  acceptSellerOrder,
  deliverSellerOrder,
  fetchSellerOrderDetail,
  fetchSellerOrders,
  packSellerOrder,
  rejectSellerOrder,
  shipSellerOrder,
} from '@/api/seller.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { OrderTrackingTimeline } from '@/components/orders/OrderTrackingTimeline.jsx'
import { ShipmentInfoCard } from '@/components/orders/ShipmentInfoCard.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

export function SellerOrdersPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [confirmRejectOpen, setConfirmRejectOpen] = useState(false)
  const [courier, setCourier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [trackingUrl, setTrackingUrl] = useState('')
  const [estimatedDeliveryAt, setEstimatedDeliveryAt] = useState('')
  const [actionStatus, setActionStatus] = useState('')
  const [actionError, setActionError] = useState('')

  const query = useQuery({
    queryKey: ['seller', 'orders', page],
    queryFn: () => fetchSellerOrders({ page, pageSize: 10 }),
  })

  const detailQuery = useQuery({
    queryKey: ['seller', 'order', selectedOrderId],
    queryFn: () => fetchSellerOrderDetail(selectedOrderId),
    enabled: Boolean(selectedOrderId),
  })

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['seller', 'orders'] })
    await queryClient.invalidateQueries({ queryKey: ['seller', 'order', selectedOrderId] })
    await queryClient.invalidateQueries({ queryKey: ['seller', 'dashboard'] })
  }

  const transitionMutation = useMutation({
    mutationFn: async ({ action, payload }) => {
      if (action === 'accept') return acceptSellerOrder(selectedOrderId, payload)
      if (action === 'reject') return rejectSellerOrder(selectedOrderId, payload)
      if (action === 'pack') return packSellerOrder(selectedOrderId, payload)
      if (action === 'ship') return shipSellerOrder(selectedOrderId, payload)
      if (action === 'deliver') return deliverSellerOrder(selectedOrderId, payload)
      throw new Error('Unsupported action')
    },
    onSuccess: async (_res, vars) => {
      setConfirmRejectOpen(false)
      setRejectReason('')
      setCourier('')
      setTrackingNumber('')
      setTrackingUrl('')
      setEstimatedDeliveryAt('')
      setActionError('')
      const labels = {
        accept: 'Suborder accepted. Ready for packing.',
        reject: 'Suborder rejected and inventory restored.',
        pack: 'Suborder marked as packed.',
        ship: 'Shipment recorded and suborder marked shipped.',
        deliver: 'Suborder marked delivered. Buyer can now confirm delivery.',
      }
      setActionStatus(labels[vars.action] || 'Order updated.')
      await refreshAll()
    },
    onError: async (err) => {
      setConfirmRejectOpen(false)
      setActionStatus('')
      setActionError(err.message)
      if (err?.status === 409) {
        await refreshAll()
      }
    },
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const order = detailQuery.data?.order

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Orders' }]}>
      <DashboardPageHeader
        title="Seller orders"
        description="Manage incoming paid orders: accept, pack, ship with tracking details, and mark delivered."
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading seller orders" message="Fetching your suborder history." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load seller orders" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState
          state="empty"
          title="No seller orders yet"
          message="Orders placed for your products will appear here once buyers complete checkout and payment."
        />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Seller orders"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'suborderNo', header: 'Suborder', render: (r) => r.suborderNo },
              { key: 'date', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN') },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'items', header: 'Qty', render: (r) => r.totalItems },
              { key: 'subtotal', header: 'Order value', render: (r) => formatINR(r.itemSubtotalPaise) },
              {
                key: 'action',
                header: 'Details',
                render: (r) => (
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => {
                      setSelectedOrderId(r.id)
                      setActionStatus('')
                      setActionError('')
                    }}
                  >
                    Manage
                  </button>
                ),
              },
            ]}
          />
          <div className="dash-pagination">
            <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="button button-outline" type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="button button-outline" type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        </section>
      )}

      {selectedOrderId && (
        <section className="dash-panel" aria-live="polite">
          <div className="dash-panel-header">
            <h2>Suborder details</h2>
            <button className="button button-outline" type="button" onClick={() => setSelectedOrderId(null)}>Close</button>
          </div>
          {actionStatus && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{actionStatus}</span></div>}
          {actionError && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{actionError}</span></div>}

          {detailQuery.isPending ? (
            <DashboardState state="loading" title="Loading suborder" message="Fetching items and status history." />
          ) : detailQuery.isError ? (
            <DashboardState state="error" title="Could not load suborder" message={detailQuery.error?.message} onRetry={() => detailQuery.refetch()} />
          ) : order ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <p style={{ margin: 0 }}>
                <strong>{order.suborderNo}</strong> (Order {order.orderNo}) · Status: <StatusBadge status={order.status} /> · Subtotal: {formatINR(order.itemSubtotalPaise)}
                {order.effectiveEarningPaise !== undefined && (
                  <> · Effective earning: <strong>{formatINR(order.effectiveEarningPaise)}</strong></>
                )}
              </p>
              {order.status === 'cancelled' && (
                <div className="auth-banner is-info" role="status">
                  <span>
                    Cancelled{order.cancelledRole ? ` by ${order.cancelledRole}` : ''}
                    {order.rejectionReason ? ` — ${order.rejectionReason}` : ''}.{' '}
                    {order.stockRestoredAt ? 'Inventory restored. ' : ''}
                    {order.refundObligation
                      ? `Refund obligation: ${formatINR(order.refundObligation.amountPaise)} (${order.refundObligation.status}).`
                      : ''}
                  </span>
                </div>
              )}
              <OrderTrackingTimeline
                status={order.status}
                events={order.events}
                cancellationReason={order.rejectionReason}
                cancelledRole={order.cancelledRole}
              />
              <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>
                Destination: {order.fulfilmentDestination.recipientName || 'Customer'}, {order.fulfilmentDestination.city}, {order.fulfilmentDestination.stateCode} {order.fulfilmentDestination.pincode}
              </p>
              {order.shipment && (
                <ShipmentInfoCard
                  courier={order.shipment.courier}
                  trackingNumber={order.shipment.trackingNumber}
                  trackingUrl={order.shipment.trackingUrl}
                  shippedAt={order.shipment.shippedAt}
                  deliveredAt={order.shipment.deliveredAt}
                  estimatedDeliveryAt={order.shipment.estimatedDeliveryAt}
                />
              )}
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {order.items.map((item) => (
                  <li key={item.id}>{item.titleSnapshot} ({item.skuSnapshot}) × {item.quantity} — {formatINR(item.lineTotalPaise)}</li>
                ))}
              </ul>

              {order.status === 'placed' && (
                <div style={{ display: 'grid', gap: 10, paddingTop: 10, borderTop: '1px solid var(--aw-border)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button
                      className="button button-amber"
                      type="button"
                      disabled={transitionMutation.isPending}
                      onClick={() => transitionMutation.mutate({ action: 'accept', payload: {} })}
                    >
                      Accept order
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <input
                      className="auth-input"
                      style={{ maxWidth: 340 }}
                      placeholder="Rejection reason (min 5 characters)"
                      aria-label="Rejection reason"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <button
                      className="button button-danger-outline"
                      type="button"
                      disabled={transitionMutation.isPending || rejectReason.trim().length < 5}
                      title={rejectReason.trim().length < 5 ? 'Enter at least 5 characters for rejection reason' : undefined}
                      onClick={() => setConfirmRejectOpen(true)}
                    >
                      Reject order
                    </button>
                  </div>
                </div>
              )}

              {order.status === 'accepted' && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--aw-border)' }}>
                  <button
                    className="button button-amber"
                    type="button"
                    disabled={transitionMutation.isPending}
                    onClick={() => transitionMutation.mutate({ action: 'pack', payload: {} })}
                  >
                    Mark packed
                  </button>
                </div>
              )}

              {order.status === 'packed' && (
                <form
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--aw-border)' }}
                  onSubmit={(e) => {
                    e.preventDefault()
                    transitionMutation.mutate({
                      action: 'ship',
                      payload: {
                        courier: courier.trim(),
                        trackingNumber: trackingNumber.trim(),
                        ...(trackingUrl.trim() ? { trackingUrl: trackingUrl.trim() } : {}),
                        ...(estimatedDeliveryAt ? { estimatedDeliveryAt } : {}),
                      },
                    })
                  }}
                >
                  <input
                    className="auth-input"
                    style={{ maxWidth: 180 }}
                    placeholder="Courier (e.g. Delhivery)"
                    aria-label="Courier name"
                    value={courier}
                    onChange={(e) => setCourier(e.target.value)}
                    required
                  />
                  <input
                    className="auth-input"
                    style={{ maxWidth: 200 }}
                    placeholder="Tracking number"
                    aria-label="Tracking number"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    required
                  />
                  <input
                    type="url"
                    className="auth-input"
                    style={{ maxWidth: 240 }}
                    placeholder="Tracking URL (optional, https://...)"
                    aria-label="Tracking URL"
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                  />
                  <input
                    type="date"
                    className="auth-input"
                    style={{ maxWidth: 170 }}
                    aria-label="Estimated delivery date"
                    value={estimatedDeliveryAt}
                    onChange={(e) => setEstimatedDeliveryAt(e.target.value)}
                  />
                  <button
                    className="button button-amber"
                    type="submit"
                    disabled={transitionMutation.isPending || courier.trim().length < 2 || trackingNumber.trim().length < 3}
                  >
                    Ship order
                  </button>
                </form>
              )}

              {order.status === 'shipped' && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--aw-border)' }}>
                  <button
                    className="button button-amber"
                    type="button"
                    disabled={transitionMutation.isPending}
                    onClick={() => transitionMutation.mutate({ action: 'deliver', payload: {} })}
                  >
                    Mark delivered
                  </button>
                </div>
              )}

              {(order.events || []).length > 0 && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--aw-border)' }}>
                  <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>Order status history</h3>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--aw-slate)' }}>
                    {order.events.map((ev) => (
                      <li key={ev.id}>
                        <strong>{ev.fromStatus ? `${ev.fromStatus} → ` : ''}{ev.toStatus}</strong> ({ev.actorRole}) · {new Date(ev.createdAt).toLocaleString('en-IN')}
                        {ev.note ? ` — ${ev.note}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={confirmRejectOpen}
        title="Reject seller suborder?"
        tone="danger"
        message="Rejecting restores reserved inventory and logs a refund obligation for administrator review."
        confirmLabel="Confirm rejection"
        onCancel={() => setConfirmRejectOpen(false)}
        onConfirm={() => transitionMutation.mutate({ action: 'reject', payload: { reason: rejectReason.trim() } })}
        busy={transitionMutation.isPending}
      />
    </SellerDashboardLayout>
  )
}
