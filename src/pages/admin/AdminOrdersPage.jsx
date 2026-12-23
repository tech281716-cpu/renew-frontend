import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchAdminOrderDetail, fetchAdminOrders, overrideAdminSuborder } from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { OrderTrackingTimeline } from '@/components/orders/OrderTrackingTimeline.jsx'
import { ShipmentInfoCard } from '@/components/orders/ShipmentInfoCard.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

const OVERRIDE_OPTIONS = {
  placed: ['cancelled'],
  accepted: ['cancelled'],
  packed: ['cancelled'],
  shipped: ['delivered'],
  delivered: ['completed'],
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [overrideTarget, setOverrideTarget] = useState(null)
  const [overrideReason, setOverrideReason] = useState('')
  const [actionStatus, setActionStatus] = useState('')
  const [actionError, setActionError] = useState('')

  const query = useQuery({ queryKey: ['admin', 'orders', page], queryFn: () => fetchAdminOrders({ page, pageSize: 10 }) })
  const detailQuery = useQuery({ queryKey: ['admin', 'order', selectedId], queryFn: () => fetchAdminOrderDetail(selectedId), enabled: Boolean(selectedId) })

  const overrideMutation = useMutation({
    mutationFn: ({ suborderId, toStatus, reason }) => overrideAdminSuborder(suborderId, { toStatus, reason }),
    onSuccess: async () => {
      setOverrideTarget(null)
      setOverrideReason('')
      setActionError('')
      setActionStatus('Suborder status overridden and audit-logged.')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'order', selectedId] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
    onError: async (err) => {
      setOverrideTarget(null)
      setActionStatus('')
      setActionError(err.message)
      if (err?.status === 409) {
        await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
        await queryClient.invalidateQueries({ queryKey: ['admin', 'order', selectedId] })
        await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      }
    },
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const order = detailQuery.data?.order

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Orders' }]}>
      <DashboardPageHeader
        title="Marketplace orders"
        description="Monitor multi-seller orders, shipment tracking, refund obligations, payment exceptions, and audited overrides."
        action={
          <Link className="button button-outline" to="/admin/refunds">
            Refund management
          </Link>
        }
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading orders" message="Fetching marketplace orders." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load orders" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState state="empty" title="No marketplace orders yet" message="Customer orders and seller suborders will appear here once checkout is active." />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Marketplace orders"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'orderNo', header: 'Order', render: (r) => r.orderNo },
              { key: 'buyer', header: 'Customer', render: (r) => r.buyerEmail },
              { key: 'suborders', header: 'Sellers', render: (r) => r.sellerOrderCount },
              { key: 'payment', header: 'Payment', render: (r) => <StatusBadge status={r.paymentState} /> },
              { key: 'total', header: 'Total', render: (r) => formatINR(r.grandTotalPaise) },
              {
                key: 'action',
                header: 'Details',
                render: (r) => (
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => {
                      setSelectedId(r.id)
                      setActionStatus('')
                      setActionError('')
                    }}
                  >
                    Inspect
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

      {selectedId && detailQuery.data?.order && (
        <section className="dash-panel" aria-live="polite">
          <div className="dash-panel-header">
            <h2>Order {order.orderNo}</h2>
            <button className="button button-outline" type="button" onClick={() => setSelectedId(null)}>Close</button>
          </div>
          {actionStatus && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{actionStatus}</span></div>}
          {actionError && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{actionError}</span></div>}

          <p style={{ margin: 0, fontSize: 14 }}>
            Customer: {order.buyerName} ({order.buyerEmail}) · Total: {formatINR(order.grandTotalPaise)} · Payment: <StatusBadge status={order.paymentState} /> · Fulfilment: <StatusBadge status={order.fulfilmentStatus} />
          </p>

          {(order.refundObligations || []).length > 0 && (
            <div className="auth-banner is-info" role="note">
              <span>
                <strong>Refund obligations ({order.refundObligations.length}):</strong>{' '}
                {order.refundObligations.map((ro) => `${formatINR(ro.amountPaise)} (${ro.status})`).join(', ')}
              </span>
            </div>
          )}

          {(order.paymentExceptions || []).length > 0 && (
            <div className="auth-banner is-error" role="alert">
              <span>
                <strong>Payment exceptions ({order.paymentExceptions.length}):</strong>{' '}
                {order.paymentExceptions.map((pe) => `${pe.type} (${pe.status})`).join(', ')} ·{' '}
                <Link to="/admin/payments">Review in Payments</Link>
              </span>
            </div>
          )}

          {order.sellerOrders.map((so) => {
            const allowedOverrides = ['paid', 'partially_refunded'].includes(order.paymentState) ? (OVERRIDE_OPTIONS[so.status] || []) : []
            return (
              <div key={so.id} style={{ border: '1px solid var(--aw-border)', borderRadius: 8, padding: 12, display: 'grid', gap: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <strong>{so.storeName}</strong> ({so.suborderNo}) · Status: <StatusBadge status={so.status} /> · {formatINR(so.itemSubtotalPaise)}
                    {so.trackingNumber ? ` · Tracking: ${so.courier} ${so.trackingNumber}` : ''}
                  </div>
                  {allowedOverrides.length > 0 && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      {allowedOverrides.map((toStatus) => (
                        <button
                          key={toStatus}
                          className="button button-outline"
                          type="button"
                          onClick={() => {
                            setOverrideReason('')
                            setOverrideTarget({ suborderId: so.id, suborderNo: so.suborderNo, toStatus })
                          }}
                        >
                          Override → {toStatus}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <OrderTrackingTimeline
                  status={so.status}
                  events={so.events}
                  cancellationReason={so.rejectionReason}
                  cancelledRole={so.cancelledRole}
                />
                <ShipmentInfoCard
                  courier={so.courier}
                  trackingNumber={so.trackingNumber}
                  trackingUrl={so.trackingUrl}
                  shippedAt={so.shippedAt}
                  deliveredAt={so.deliveredAt}
                />
              </div>
            )
          })}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(overrideTarget)}
        title={overrideTarget ? `Override ${overrideTarget.suborderNo} → ${overrideTarget.toStatus}?` : 'Override suborder?'}
        message="Provide an audit reason (min 5 characters). Overrides follow the verified state machine."
        confirmLabel="Confirm override"
        onCancel={() => setOverrideTarget(null)}
        onConfirm={() => {
          if (overrideReason.trim().length < 5) {
            setActionError('Override reason must be at least 5 characters.')
            return
          }
          overrideMutation.mutate({
            suborderId: overrideTarget.suborderId,
            toStatus: overrideTarget.toStatus,
            reason: overrideReason.trim(),
          })
        }}
        busy={overrideMutation.isPending}
      >
        <input
          className="auth-input"
          placeholder="Audit reason (min 5 characters)"
          aria-label="Override reason"
          value={overrideReason}
          onChange={(e) => setOverrideReason(e.target.value)}
        />
      </ConfirmDialog>
    </AdminDashboardLayout>
  )
}
