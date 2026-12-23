import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react'
import {
  approveAdminSeller,
  fetchAdminSellerDetail,
  fetchAdminSellers,
  rejectAdminSeller,
  requestInfoAdminSeller,
  revokeAdminSellerCategory,
} from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminSellersPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [kycStatus, setKycStatus] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [reviewRemark, setReviewRemark] = useState('')
  const [categoryDecisionsMap, setCategoryDecisionsMap] = useState({})
  const [revokeReason, setRevokeReason] = useState('')
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false)
  const [actionStatus, setActionStatus] = useState('')
  const [actionError, setActionError] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'sellers', page, q, kycStatus],
    queryFn: () => fetchAdminSellers({ page, pageSize: 10, q, kycStatus }),
  })

  const detailQuery = useQuery({
    queryKey: ['admin', 'seller', selectedId],
    queryFn: () => fetchAdminSellerDetail(selectedId),
    enabled: Boolean(selectedId),
  })

  const refreshSellerQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'sellers'] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'seller', selectedId] })
    await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
  }

  const seller = detailQuery.data?.seller
  const canReview = seller && (seller.kycStatus === 'submitted' || seller.kycStatus === 'under_review')
  const pendingInitialRequests = (seller?.categoryRequests || []).filter(
    (r) => r.requestType === 'initial' && r.status === 'pending',
  )
  const effectiveCategoryDecisions = pendingInitialRequests.map((r) => {
    const entry = categoryDecisionsMap[r.categoryId] || { decision: 'approved', reason: '' }
    return {
      categoryId: Number(r.categoryId),
      categoryName: r.categoryName,
      decision: entry.decision,
      reason: entry.reason || '',
    }
  })
  const approvedDecisionCount = effectiveCategoryDecisions.filter((d) => d.decision === 'approved').length
  const missingRejectReason = effectiveCategoryDecisions.some(
    (d) => d.decision === 'rejected' && d.reason.trim().length < 5,
  )

  const approveMutation = useMutation({
    mutationFn: () =>
      approveAdminSeller(selectedId, {
        note: reviewRemark.trim() || null,
        expectedSubmissionVersion: seller?.kycSubmissionVersion,
        categoryDecisions: effectiveCategoryDecisions.map(({ categoryId, decision, reason }) => ({
          categoryId,
          decision,
          ...(decision === 'rejected' ? { reason: reason.trim() } : {}),
        })),
      }),
    onSuccess: async () => {
      setConfirmApproveOpen(false)
      setReviewRemark('')
      setCategoryDecisionsMap({})
      setActionError('')
      setActionStatus('Seller approved and category permissions granted.')
      await refreshSellerQueries()
    },
    onError: (err) => {
      setConfirmApproveOpen(false)
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const revokeMutation = useMutation({
    mutationFn: ({ sellerId, categoryId }) =>
      revokeAdminSellerCategory(sellerId, categoryId, { reason: revokeReason.trim() }),
    onSuccess: async () => {
      setRevokeReason('')
      setActionError('')
      setActionStatus('Category permission revoked and affected products unpublished.')
      await refreshSellerQueries()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const requestInfoMutation = useMutation({
    mutationFn: () => requestInfoAdminSeller(selectedId, { reason: reviewRemark.trim() }),
    onSuccess: async () => {
      setReviewRemark('')
      setActionError('')
      setActionStatus('Additional information requested from seller.')
      await refreshSellerQueries()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const rejectMutation = useMutation({
    mutationFn: () => rejectAdminSeller(selectedId, { reason: reviewRemark.trim() }),
    onSuccess: async () => {
      setReviewRemark('')
      setActionError('')
      setActionStatus('Seller application rejected.')
      await refreshSellerQueries()
    },
    onError: (err) => {
      setActionStatus('')
      setActionError(err.message)
    },
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Sellers' }]}>
      <DashboardPageHeader
        title="Seller management & KYC review"
        description="Inspect seller applications, verify private sample documents, and approve, request info, or reject."
      />

      <section className="dash-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input className="auth-input" style={{ maxWidth: 260 }} type="search" placeholder="Search store, business, email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className="auth-input" style={{ width: 'auto' }} value={kycStatus} onChange={(e) => { setKycStatus(e.target.value); setPage(1) }} aria-label="Filter by KYC status">
            <option value="all">All KYC statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under review</option>
            <option value="needs_info">Needs info</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="draft">Draft</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {query.isPending ? (
          <DashboardState state="loading" title="Loading sellers" message="Fetching seller profiles." />
        ) : query.isError ? (
          <DashboardState state="error" title="Could not load sellers" message={query.error?.message} onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No sellers found" message="Registered seller accounts will appear here." />
        ) : (
          <>
            <DataTable
              caption="Seller profiles"
              getRowKey={(r) => r.id}
              rows={items}
              columns={[
                { key: 'store', header: 'Store', render: (r) => r.storeName },
                { key: 'business', header: 'Business', render: (r) => r.businessName },
                { key: 'email', header: 'Owner email', render: (r) => r.email },
                { key: 'state', header: 'State', render: (r) => r.stateCode },
                { key: 'kyc', header: 'KYC status', render: (r) => <span className="dash-status-pill">{r.kycStatus}</span> },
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
                        setReviewRemark('')
                        setCategoryDecisionsMap({})
                        setRevokeReason('')
                      }}
                    >
                      Review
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
          </>
        )}
      </section>

      {selectedId && (
        <section className="dash-panel" aria-live="polite">
          <div className="dash-panel-header">
            <h2>Seller application review</h2>
            <button className="button button-outline" type="button" onClick={() => setSelectedId(null)}>Close</button>
          </div>
          {actionStatus && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{actionStatus}</span></div>}
          {actionError && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{actionError}</span></div>}

          {detailQuery.isPending ? (
            <p>Loading seller detail…</p>
          ) : detailQuery.isError ? (
            <p>{detailQuery.error?.message}</p>
          ) : seller ? (
            <div style={{ display: 'grid', gap: 14, fontSize: 14 }}>
              <p style={{ margin: 0 }}>
                <strong>{seller.storeName}</strong> ({seller.businessName}) · KYC: <span className="dash-status-pill">{seller.kycStatus}</span> · Account: {seller.userStatus}
              </p>
              <p style={{ margin: 0, color: 'var(--aw-slate)' }}>
                Owner: {seller.ownerName} ({seller.email}) · State: {seller.stateCode} · Region: {seller.serviceRegion || '—'} · Support: {seller.supportEmail || '—'} / {seller.supportPhone || '—'}
              </p>
              <p style={{ margin: 0, color: 'var(--aw-grey)' }}>
                Completeness: Business {seller.completeness?.completedFieldsCount}/{seller.completeness?.totalFieldsCount} · Required docs {seller.completeness?.completedDocsCount}/{seller.completeness?.totalDocsCount}
              </p>

              {seller.documents.length > 0 && (
                <DataTable
                  caption="Seller KYC documents"
                  getRowKey={(d) => d.id}
                  rows={seller.documents}
                  columns={[
                    { key: 'docType', header: 'Type', render: (d) => d.docType },
                    { key: 'file', header: 'Filename', render: (d) => d.originalFilename },
                    { key: 'status', header: 'Status', render: (d) => <span className="dash-status-pill">{d.status}</span> },
                    {
                      key: 'view',
                      header: 'Document',
                      render: (d) => (
                        <a className="button button-outline" href={`/api/v1/admin/sellers/${seller.id}/documents/${d.id}/content`} target="_blank" rel="noreferrer">
                          <ExternalLink size={14} aria-hidden="true" /> <span>View</span>
                        </a>
                      ),
                    },
                  ]}
                />
              )}

              {canReview && pendingInitialRequests.length > 0 && (
                <div style={{ display: 'grid', gap: 10, paddingTop: 8, borderTop: '1px solid var(--aw-border)' }}>
                  <h3 style={{ margin: 0, fontSize: 14 }}>
                    Requested categories (KYC submission v{seller.kycSubmissionVersion ?? 1})
                  </h3>
                  {effectiveCategoryDecisions.map((d) => (
                    <div
                      key={d.categoryId}
                      style={{
                        display: 'grid',
                        gap: 8,
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--aw-border)',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong>{d.categoryName}</strong>
                        <select
                          className="auth-input"
                          style={{ width: 'auto' }}
                          aria-label={`Decision for ${d.categoryName}`}
                          value={d.decision}
                          onChange={(e) =>
                            setCategoryDecisionsMap((prev) => ({
                              ...prev,
                              [d.categoryId]: { ...(prev[d.categoryId] || {}), decision: e.target.value },
                            }))
                          }
                        >
                          <option value="approved">Approve category</option>
                          <option value="rejected">Reject category</option>
                        </select>
                      </div>
                      {d.decision === 'rejected' && (
                        <input
                          className="auth-input"
                          placeholder="Rejection reason for this category (min 5 chars)"
                          value={d.reason}
                          onChange={(e) =>
                            setCategoryDecisionsMap((prev) => ({
                              ...prev,
                              [d.categoryId]: { decision: 'rejected', reason: e.target.value },
                            }))
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(seller.categoryPermissions || []).length > 0 && (
                <div style={{ display: 'grid', gap: 8, paddingTop: 8, borderTop: '1px solid var(--aw-border)' }}>
                  <h3 style={{ margin: 0, fontSize: 14 }}>Seller category permissions</h3>
                  <label className="auth-field">
                    <span className="auth-label">Revocation reason (min 5 chars, required to revoke)</span>
                    <input
                      className="auth-input"
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder="Enter reason to revoke an approved category"
                    />
                  </label>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {seller.categoryPermissions.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          padding: 10,
                          border: '1px solid var(--aw-border)',
                          borderRadius: 10,
                        }}
                      >
                        <span>
                          <strong>{p.categoryName}</strong> · <span className="dash-status-pill">{p.status}</span>
                        </span>
                        {p.status === 'approved' && (
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={revokeMutation.isPending || revokeReason.trim().length < 5}
                            onClick={() => revokeMutation.mutate({ sellerId: seller.id, categoryId: p.categoryId })}
                          >
                            Revoke access
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {canReview && (
                <div style={{ display: 'grid', gap: 10, paddingTop: 8, borderTop: '1px solid var(--aw-border)' }}>
                  <label className="auth-field">
                    <span className="auth-label">Review remark / reason (required for request info or reject, min 5 chars)</span>
                    <input
                      className="auth-input"
                      value={reviewRemark}
                      onChange={(e) => setReviewRemark(e.target.value)}
                      placeholder="Enter verification note or reason"
                    />
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button
                      className="button button-amber"
                      type="button"
                      disabled={
                        approveMutation.isPending ||
                        !seller.completeness?.readyToSubmit ||
                        seller.userStatus !== 'active' ||
                        approvedDecisionCount === 0 ||
                        missingRejectReason
                      }
                      onClick={() => setConfirmApproveOpen(true)}
                    >
                      Approve application
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={requestInfoMutation.isPending || reviewRemark.trim().length < 5}
                      onClick={() => requestInfoMutation.mutate()}
                    >
                      Request more info
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={rejectMutation.isPending || reviewRemark.trim().length < 5}
                      onClick={() => rejectMutation.mutate()}
                    >
                      Reject application
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={confirmApproveOpen}
        title="Approve seller application?"
        message={`Approve ${seller?.storeName} (${seller?.businessName}) for marketplace selling?`}
        confirmLabel="Confirm approval"
        busy={approveMutation.isPending}
        onCancel={() => setConfirmApproveOpen(false)}
        onConfirm={() => approveMutation.mutate()}
      />
    </AdminDashboardLayout>
  )
}
