import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, RotateCcw } from 'lucide-react'
import {
  fetchAdminRefunds,
  initiateAdminObligationRefund,
  reconcileAdminRefund,
  retryAdminRefund,
} from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

const REFUND_STATUS_LABEL = {
  requested: 'Requested',
  dispatching: 'Dispatching',
  pending: 'Awaiting provider confirmation',
  reconciliation_required: 'Reconciliation required',
  processed: 'Processed (Confirmed)',
  failed: 'Definitively failed',
}

export function AdminRefundsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [feedback, setFeedback] = useState(null)
  const [confirmObligation, setConfirmObligation] = useState(null)

  const refundsQ = useQuery({
    queryKey: ['admin', 'refunds', status, q, page],
    queryFn: () => fetchAdminRefunds({ status, q, page, pageSize: 20 }),
  })

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
  }

  const initiateMutation = useMutation({
    mutationFn: (obligationId) => initiateAdminObligationRefund(obligationId),
    onSuccess: (data) => {
      invalidateAll()
      setConfirmObligation(null)
      const ref = data?.refund
      setFeedback({
        type: 'success',
        text: data?.idempotentReplay
          ? `Existing refund attempt returned (${ref?.receipt || ref?.id}, status: ${ref?.status}).`
          : `Refund initiated (${ref?.receipt || ref?.id}, status: ${ref?.status}).`,
      })
    },
    onError: (err) => {
      setConfirmObligation(null)
      setFeedback({ type: 'error', text: err.message || 'Refund initiation failed.' })
    },
  })

  const reconcileMutation = useMutation({
    mutationFn: (refundId) => reconcileAdminRefund(refundId),
    onSuccess: (data) => {
      invalidateAll()
      const ref = data?.refund
      setFeedback({
        type: 'success',
        text: `Refund #${ref?.id} reconciled (status: ${ref?.status}${ref?.providerRefundId ? `, Razorpay ID: ${ref.providerRefundId}` : ''}).`,
      })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message || 'Refund reconciliation failed.' }),
  })

  const retryMutation = useMutation({
    mutationFn: (refundId) => retryAdminRefund(refundId),
    onSuccess: (data) => {
      invalidateAll()
      setFeedback({ type: 'success', text: `Safe retry initiated (status: ${data?.refund?.status}).` })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message || 'Refund retry failed.' }),
  })

  const obligations = refundsQ.data?.obligations || []
  const refunds = refundsQ.data?.refunds || []
  const pagination = refundsQ.data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const busy = initiateMutation.isPending || reconcileMutation.isPending || retryMutation.isPending

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Refunds' }]}>
      <DashboardPageHeader
        title="Refund Management"
        description="Execute idempotent Razorpay refunds for cancelled suborders, reconcile uncertain timeouts, and audit confirmed settlements."
      />

      {feedback && (
        <div className={`auth-alert ${feedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`} role="status">
          {feedback.text}
        </div>
      )}

      <section className="dash-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <label style={{ display: 'grid', gap: 4, minWidth: 220 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Search order / suborder / refund ref</span>
            <input
              className="auth-input"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Order no, suborder no, Razorpay ID..."
            />
          </label>
          <label style={{ display: 'grid', gap: 4, minWidth: 200 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Filter status</span>
            <select
              className="auth-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All obligations & refunds</option>
              <option value="pending">Pending obligations</option>
              <option value="initiated">Initiated obligations</option>
              <option value="reconciliation_required">Reconciliation required</option>
              <option value="processed">Processed refunds</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>
      </section>

      <section className="dash-panel">
        <h2>Cancellation refund obligations ({pagination.total})</h2>
        {refundsQ.isPending ? (
          <DashboardState state="loading" title="Loading refund obligations" message="Fetching seller-order cancellation obligations." />
        ) : refundsQ.isError ? (
          <DashboardState state="error" title="Could not load refunds" message={refundsQ.error?.message} onRetry={() => refundsQ.refetch()} />
        ) : obligations.length === 0 ? (
          <DashboardState state="empty" title="No refund obligations" message="Cancelled paid seller orders create refund obligations here." />
        ) : (
          <DataTable
            caption="Refund obligations"
            getRowKey={(r) => r.id}
            rows={obligations}
            columns={[
              {
                key: 'order',
                header: 'Order / Suborder',
                render: (r) => (
                  <div>
                    <strong>{r.orderNo}</strong>
                    <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                      {r.suborderNo} · {r.storeName}
                    </div>
                    {r.cancelledRole && (
                      <div style={{ fontSize: 11, color: 'var(--aw-grey)' }}>Cancelled by {r.cancelledRole}</div>
                    )}
                  </div>
                ),
              },
              {
                key: 'amount',
                header: 'Obligation & Payment',
                render: (r) => (
                  <div style={{ fontSize: 12 }}>
                    <strong>{formatINR(r.amountPaise)}</strong>
                    <div style={{ color: 'var(--aw-grey)' }}>
                      Captured: {r.paymentAmountPaise ? formatINR(r.paymentAmountPaise) : '—'} · Refunded:{' '}
                      {formatINR(r.paymentRefundedPaise || 0)}
                    </div>
                  </div>
                ),
              },
              { key: 'reason', header: 'Reason', render: (r) => r.reason },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <StatusBadge status={r.status === 'refunded' ? 'approved' : r.status} label={r.status} />,
              },
              {
                key: 'action',
                header: 'Action',
                render: (r) =>
                  r.status === 'pending' || r.status === 'failed' ? (
                    <button
                      type="button"
                      className="button button-amber"
                      disabled={busy || !r.providerPaymentId}
                      onClick={() => setConfirmObligation(r)}
                    >
                      Initiate Refund
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                      {r.status === 'refunded' ? 'Settled' : 'In progress'}
                    </span>
                  ),
              },
            ]}
          />
        )}
      </section>

      <section className="dash-panel">
        <h2>Refund ledger & provider attempts ({refunds.length})</h2>
        {refunds.length === 0 ? (
          <DashboardState state="empty" title="No refund attempts recorded" message="Initiated Razorpay refunds and webhook settlements appear here." />
        ) : (
          <DataTable
            caption="Refund ledger"
            getRowKey={(r) => r.id}
            rows={refunds}
            columns={[
              {
                key: 'ref',
                header: 'Receipt & Provider ID',
                render: (r) => (
                  <div style={{ fontSize: 12 }}>
                    <strong>{r.receipt}</strong>
                    <div style={{ color: 'var(--aw-grey)' }}>{r.orderNo}{r.suborderNo ? ` · ${r.suborderNo}` : ''}</div>
                    <div style={{ color: 'var(--aw-grey)' }}>Razorpay: {r.providerRefundId || 'Pending ID'}</div>
                  </div>
                ),
              },
              {
                key: 'amt',
                header: 'Amount & Type',
                render: (r) => (
                  <div style={{ fontSize: 12 }}>
                    <strong>{formatINR(r.amountPaise)}</strong> ({r.refundType})
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Provider State',
                render: (r) => (
                  <div>
                    <StatusBadge status={r.status === 'processed' ? 'approved' : r.status} label={REFUND_STATUS_LABEL[r.status] || r.status} />
                    {r.failureReason && <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 4 }}>{r.failureReason}</div>}
                  </div>
                ),
              },
              {
                key: 'actions',
                header: 'Recovery',
                render: (r) => (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {['pending', 'reconciliation_required', 'dispatching'].includes(r.status) && (
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={busy}
                        onClick={() => reconcileMutation.mutate(r.id)}
                      >
                        <RefreshCw size={13} aria-hidden="true" /> Reconcile
                      </button>
                    )}
                    {r.status === 'failed' && (
                      <button
                        type="button"
                        className="button button-amber"
                        disabled={busy}
                        onClick={() => retryMutation.mutate(r.id)}
                      >
                        <RotateCcw size={13} aria-hidden="true" /> Safe Retry
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmObligation)}
        title="Initiate Razorpay refund?"
        description={
          confirmObligation
            ? `Order ${confirmObligation.orderNo} (${confirmObligation.suborderNo}) · Payment ${confirmObligation.providerPaymentId || '—'} · Captured: ${formatINR(confirmObligation.paymentAmountPaise || 0)} · Already refunded: ${formatINR(confirmObligation.paymentRefundedPaise || 0)} · Refunding now: ${formatINR(confirmObligation.amountPaise)} · Remaining refundable after: ${formatINR(Math.max(0, (confirmObligation.paymentAmountPaise || 0) - (confirmObligation.paymentRefundedPaise || 0) - confirmObligation.amountPaise))}. Reason: ${confirmObligation.reason}`
            : ''
        }
        confirmLabel={initiateMutation.isPending ? 'Initiating…' : 'Confirm refund initiation'}
        onCancel={() => setConfirmObligation(null)}
        onConfirm={() => confirmObligation && initiateMutation.mutate(confirmObligation.id)}
      />
    </AdminDashboardLayout>
  )
}
