import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  fetchAdminPaymentExceptions,
  fetchAdminPayments,
  initiateAdminExceptionRefund,
  reconcileAdminPayment,
  resolveAdminPaymentException,
} from '@/api/admin.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

export function AdminPaymentsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [selectedPayment, setSelectedPayment] = useState(null)
  const [note, setNote] = useState('')
  const [excStatus, setExcStatus] = useState('open')
  const [selectedExc, setSelectedExc] = useState(null)
  const [excNote, setExcNote] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const query = useQuery({ queryKey: ['admin', 'payments', page], queryFn: () => fetchAdminPayments({ page, pageSize: 10 }) })
  const excQuery = useQuery({
    queryKey: ['admin', 'payment-exceptions', excStatus],
    queryFn: () => fetchAdminPaymentExceptions({ page: 1, pageSize: 20, status: excStatus }),
  })

  const resolveExcMutation = useMutation({
    mutationFn: ({ id }) => resolveAdminPaymentException(id, { resolutionNote: excNote.trim() }),
    onSuccess: async () => {
      setErrorMsg('')
      setExcNote('')
      setSelectedExc(null)
      setStatusMsg('Payment exception resolved and audit logged.')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payment-exceptions'] })
    },
    onError: (err) => {
      setStatusMsg('')
      setErrorMsg(err.message)
    },
  })

  const refundExcMutation = useMutation({
    mutationFn: ({ id }) => initiateAdminExceptionRefund(id, { reason: excNote.trim() }),
    onSuccess: async (data) => {
      setErrorMsg('')
      setExcNote('')
      setSelectedExc(null)
      setStatusMsg(`Exception refund initiated (${data?.refund?.receipt || data?.refund?.id}, status: ${data?.refund?.status}).`)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payment-exceptions'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] })
    },
    onError: (err) => {
      setStatusMsg('')
      setErrorMsg(err.message)
    },
  })

  const reconcileMutation = useMutation({
    mutationFn: ({ id, action }) => reconcileAdminPayment(id, { action, note: note.trim() }),
    onSuccess: async (res) => {
      setErrorMsg('')
      setNote('')
      setStatusMsg(`Reconciliation complete: ${res.outcome || res.status || 'updated'}.`)
      setSelectedPayment(null)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    },
    onError: (err) => {
      setStatusMsg('')
      setErrorMsg(err.message)
    },
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Payments' }]}>
      <DashboardPageHeader
        title="Payment monitoring & reconciliation"
        description="Test-mode payment records and provider reconciliation. Manual mark-as-paid bypasses are disabled."
      />

      {statusMsg && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{statusMsg}</span></div>}
      {errorMsg && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{errorMsg}</span></div>}

      {query.isPending ? (
        <DashboardState state="loading" title="Loading payments" message="Fetching payment records." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load payments" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState state="empty" title="No payment transactions yet" message="Test-mode payment transactions will appear here once buyers initiate checkout payment." />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Payment transactions"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'orderNo', header: 'Order', render: (r) => r.orderNo },
              { key: 'provider', header: 'Provider', render: (r) => `${r.provider}${r.isTestMode ? ' (test)' : ''}` },
              { key: 'ref', header: 'Provider ref', render: (r) => r.providerPaymentId || r.providerOrderId || '—' },
              { key: 'amount', header: 'Amount', render: (r) => formatINR(r.amountPaise) },
              { key: 'status', header: 'Status', render: (r) => <span className="dash-status-pill">{r.status}</span> },
              { key: 'date', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleString('en-IN') },
              {
                key: 'action',
                header: 'Reconcile',
                render: (r) => (
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => {
                      setSelectedPayment(r)
                      setNote('')
                      setErrorMsg('')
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

      {selectedPayment && (
        <section className="dash-panel" aria-live="polite">
          <div className="dash-panel-header">
            <h2>Reconcile payment for {selectedPayment.orderNo}</h2>
            <button className="button button-outline" type="button" onClick={() => setSelectedPayment(null)}>Close</button>
          </div>
          <p style={{ margin: 0, fontSize: 14 }}>
            Provider Order: <strong>{selectedPayment.providerOrderId || '—'}</strong> · Provider Payment: <strong>{selectedPayment.providerPaymentId || '—'}</strong> · Status: <span className="dash-status-pill">{selectedPayment.status}</span>
          </p>
          <label className="auth-field" style={{ marginTop: 10 }}>
            <span className="auth-label">Audit note (required, min 5 chars)</span>
            <input className="auth-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Enter reconciliation reason or provider reference note" />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            <button
              className="button button-amber"
              type="button"
              disabled={reconcileMutation.isPending || note.trim().length < 5}
              onClick={() => reconcileMutation.mutate({ id: selectedPayment.id, action: 'reconcile' })}
            >
              Verify with Razorpay
            </button>
            <button
              className="button button-outline"
              type="button"
              disabled={reconcileMutation.isPending || note.trim().length < 5}
              onClick={() => reconcileMutation.mutate({ id: selectedPayment.id, action: 'mark_needs_review' })}
            >
              Flag needs review
            </button>
            <button
              className="button button-outline"
              type="button"
              disabled={reconcileMutation.isPending || note.trim().length < 5 || selectedPayment.status === 'paid'}
              onClick={() => reconcileMutation.mutate({ id: selectedPayment.id, action: 'mark_failed' })}
            >
              Mark failed
            </button>
          </div>
        </section>
      )}

      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Payment exceptions</h2>
          <select className="auth-input" style={{ width: 'auto' }} value={excStatus} onChange={(e) => setExcStatus(e.target.value)} aria-label="Filter exceptions">
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
            <option value="all">All</option>
          </select>
        </div>
        {(excQuery.data?.items || []).length === 0 ? (
          <DashboardState state="empty" title="No matching payment exceptions" message="Exceptions such as uncertain initiations, mismatches, or late captures appear here." />
        ) : (
          <DataTable
            caption="Payment exceptions"
            getRowKey={(r) => r.id}
            rows={excQuery.data.items}
            columns={[
              { key: 'type', header: 'Type', render: (r) => r.type },
              { key: 'order', header: 'Order', render: (r) => r.orderNo || '—' },
              { key: 'status', header: 'Status', render: (r) => <span className="dash-status-pill">{r.status}</span> },
              {
                key: 'action',
                header: 'Action',
                render: (r) =>
                  r.status === 'open' ? (
                    <button className="button button-outline" type="button" onClick={() => { setSelectedExc(r); setExcNote('') }}>
                      Resolve
                    </button>
                  ) : (
                    <span>{r.resolutionNote || 'Resolved'}</span>
                  ),
              },
            ]}
          />
        )}
        {selectedExc && (
          <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
            <p style={{ margin: 0, fontSize: 13 }}>
              Resolving <strong>{selectedExc.type}</strong> for {selectedExc.orderNo || `exception #${selectedExc.id}`}
            </p>
            <input className="auth-input" value={excNote} onChange={(e) => setExcNote(e.target.value)} placeholder="Resolution note (min 5 chars)" />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button className="button button-amber" type="button" disabled={resolveExcMutation.isPending || refundExcMutation.isPending || excNote.trim().length < 5} onClick={() => resolveExcMutation.mutate({ id: selectedExc.id })}>
                Confirm resolution
              </button>
              {['paid_after_cancel', 'duplicate_payment'].includes(selectedExc.type) && (
                <button className="button button-outline" type="button" disabled={resolveExcMutation.isPending || refundExcMutation.isPending || excNote.trim().length < 5} onClick={() => refundExcMutation.mutate({ id: selectedExc.id })}>
                  {refundExcMutation.isPending ? 'Refunding…' : 'Initiate Exception Refund'}
                </button>
              )}
              <Link className="button button-outline" to="/admin/refunds">
                Open Refund Management
              </Link>
              <button className="button button-outline" type="button" onClick={() => setSelectedExc(null)}>Cancel</button>
            </div>
          </div>
        )}
      </section>
    </AdminDashboardLayout>
  )
}
