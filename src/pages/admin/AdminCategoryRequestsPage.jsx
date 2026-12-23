import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import {
  approveAdminCategoryRequest,
  fetchAdminCategoryRequestDetail,
  fetchAdminCategoryRequests,
  rejectAdminCategoryRequest,
  revokeAdminSellerCategory,
} from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminCategoryRequestsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('all')
  const [requestType, setRequestType] = useState('all')
  const [q, setQ] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [noteOrReason, setNoteOrReason] = useState('')
  const [revokeReason, setRevokeReason] = useState('')
  const [actionStatus, setActionStatus] = useState('')
  const [actionError, setActionError] = useState('')
  const [confirmDestructive, setConfirmDestructive] = useState(null)

  const query = useQuery({
    queryKey: ['admin', 'category-requests', status, requestType, q],
    queryFn: () => fetchAdminCategoryRequests({ status, requestType, q }),
  })

  const detailQuery = useQuery({
    queryKey: ['admin', 'category-request', selectedId],
    queryFn: () => fetchAdminCategoryRequestDetail(selectedId),
    enabled: Boolean(selectedId),
  })

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'category-requests'] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'category-request', selectedId] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'sellers'] })
  }

  const approveMutation = useMutation({
    mutationFn: () => approveAdminCategoryRequest(selectedId, { note: noteOrReason.trim() || null }),
    onSuccess: async () => {
      setNoteOrReason('')
      setActionError('')
      setActionStatus('Category request approved and selling permission granted.')
      await refreshAll()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const rejectMutation = useMutation({
    mutationFn: () => rejectAdminCategoryRequest(selectedId, { reason: noteOrReason.trim() }),
    onSuccess: async () => {
      setNoteOrReason('')
      setActionError('')
      setActionStatus('Category request rejected.')
      await refreshAll()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const revokeMutation = useMutation({
    mutationFn: ({ sellerId, categoryId }) => revokeAdminSellerCategory(sellerId, categoryId, { reason: revokeReason.trim() }),
    onSuccess: async () => {
      setRevokeReason('')
      setActionError('')
      setActionStatus('Category permission revoked and affected products unpublished.')
      await refreshAll()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const items = query.data?.items || []
  const detail = detailQuery.data

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Category requests' }]}>
      <DashboardPageHeader
        title="Seller category requests"
        description="Review additional seller category requests, inspect existing permissions, and approve, reject, or revoke category access."
      />

      <section className="dash-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            className="auth-input"
            style={{ maxWidth: 260 }}
            type="search"
            placeholder="Search store, category, email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select className="auth-input" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="superseded">Superseded</option>
          </select>
          <select className="auth-input" style={{ width: 'auto' }} value={requestType} onChange={(e) => setRequestType(e.target.value)} aria-label="Filter by type">
            <option value="all">All types</option>
            <option value="additional">Additional</option>
            <option value="initial">Initial (KYC)</option>
          </select>
        </div>

        {query.isPending ? (
          <DashboardState state="loading" title="Loading category requests" message="Fetching seller category requests." />
        ) : query.isError ? (
          <DashboardState state="error" title="Could not load category requests" message={query.error?.message} onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No category requests found" message="Seller category requests matching your filters will appear here." />
        ) : (
          <DataTable
            caption="Seller category requests"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'store', header: 'Store', render: (r) => r.storeName },
              { key: 'category', header: 'Category', render: (r) => r.categoryName },
              { key: 'type', header: 'Type', render: (r) => r.requestType },
              { key: 'status', header: 'Status', render: (r) => <span className="dash-status-pill">{r.status}</span> },
              {
                key: 'action',
                header: 'Review',
                render: (r) => (
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => {
                      setSelectedId(r.id)
                      setActionStatus('')
                      setActionError('')
                      setNoteOrReason('')
                      setRevokeReason('')
                    }}
                  >
                    Inspect
                  </button>
                ),
              },
            ]}
          />
        )}
      </section>

      {selectedId && (
        <section className="dash-panel" aria-live="polite">
          <div className="dash-panel-header">
            <h2>Category request review</h2>
            <button className="button button-outline" type="button" onClick={() => setSelectedId(null)}>Close</button>
          </div>
          {actionStatus && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{actionStatus}</span></div>}
          {actionError && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{actionError}</span></div>}

          {detailQuery.isPending ? (
            <p>Loading request detail…</p>
          ) : detailQuery.isError ? (
            <p>{detailQuery.error?.message}</p>
          ) : detail ? (
            <div style={{ display: 'grid', gap: 14, fontSize: 14 }}>
              <p style={{ margin: 0 }}>
                <strong>{detail.storeName}</strong> ({detail.sellerEmail}) · Requested: <strong>{detail.categoryName}</strong> ({detail.requestType}) · Status: <span className="dash-status-pill">{detail.status}</span>
              </p>
              {detail.requestReason && (
                <p style={{ margin: 0, color: 'var(--aw-slate)' }}>
                  <strong>Seller justification:</strong> {detail.requestReason}
                </p>
              )}
              {detail.reviewNote && (
                <p style={{ margin: 0, color: 'var(--aw-slate)' }}>
                  <strong>Review note:</strong> {detail.reviewNote}
                </p>
              )}

              {detail.status === 'pending' && (
                <div style={{ display: 'grid', gap: 10, paddingTop: 8, borderTop: '1px solid var(--aw-border)' }}>
                  <label className="auth-field">
                    <span className="auth-label">Decision note / rejection reason (required for reject, min 5 chars)</span>
                    <input
                      className="auth-input"
                      value={noteOrReason}
                      onChange={(e) => setNoteOrReason(e.target.value)}
                      placeholder="Enter approval note or rejection reason"
                    />
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button
                      className="button button-amber"
                      type="button"
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate()}
                    >
                      {approveMutation.isPending ? 'Approving…' : 'Approve category'}
                    </button>
                    <button
                      className="button button-danger-outline"
                      type="button"
                      disabled={rejectMutation.isPending || noteOrReason.trim().length < 5}
                      title={noteOrReason.trim().length < 5 ? 'Enter at least 5 characters for rejection reason' : undefined}
                      onClick={() => setConfirmDestructive({ type: 'reject' })}
                    >
                      {rejectMutation.isPending ? 'Rejecting…' : 'Reject category'}
                    </button>
                  </div>
                </div>
              )}

              {(detail.sellerPermissions || []).length > 0 && (
                <div style={{ display: 'grid', gap: 8, paddingTop: 8, borderTop: '1px solid var(--aw-border)' }}>
                  <h3 style={{ margin: 0, fontSize: 14 }}>Seller category permissions</h3>
                  <label className="auth-field">
                    <span className="auth-label">Revocation reason (required to revoke an approved category, min 5 chars)</span>
                    <input
                      className="auth-input"
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="Enter reason for revoking category access"
                    />
                  </label>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {detail.sellerPermissions.map((p) => (
                      <div key={p.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 10, border: '1px solid var(--aw-border)', borderRadius: 10 }}>
                        <span>
                          <strong>{p.categoryName}</strong> · <StatusBadge status={p.status} />
                        </span>
                        {p.status === 'approved' && (
                          <button
                            className="button button-danger-outline"
                            type="button"
                            disabled={revokeMutation.isPending || revokeReason.trim().length < 5}
                            title={revokeReason.trim().length < 5 ? 'Enter at least 5 characters for revocation reason' : undefined}
                            onClick={() => setConfirmDestructive({ type: 'revoke', sellerId: detail.sellerId, categoryId: p.categoryId, categoryName: p.categoryName })}
                          >
                            Revoke access
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmDestructive)}
        title={confirmDestructive?.type === 'reject' ? 'Reject category request?' : 'Revoke category access?'}
        tone="danger"
        description={
          confirmDestructive?.type === 'reject'
            ? 'Rejecting notifies the seller with your decision note.'
            : `Revoking "${confirmDestructive?.categoryName || ''}" access immediately unpublishes affected seller products in this category.`
        }
        confirmLabel={confirmDestructive?.type === 'reject' ? 'Reject request' : 'Revoke access'}
        busy={rejectMutation.isPending || revokeMutation.isPending}
        onCancel={() => setConfirmDestructive(null)}
        onConfirm={() => {
          if (confirmDestructive?.type === 'reject') {
            rejectMutation.mutate()
          } else if (confirmDestructive?.type === 'revoke') {
            revokeMutation.mutate({ sellerId: confirmDestructive.sellerId, categoryId: confirmDestructive.categoryId })
          }
          setConfirmDestructive(null)
        }}
      />
    </AdminDashboardLayout>
  )
}
