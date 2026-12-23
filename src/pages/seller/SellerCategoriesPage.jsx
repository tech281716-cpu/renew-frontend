import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Info, Send } from 'lucide-react'
import { createSellerCategoryRequest, fetchSellerCategories } from '@/api/seller.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

export function SellerCategoriesPage() {
  const queryClient = useQueryClient()
  const { sellerProfile } = useAuth()
  const [categoryId, setCategoryId] = useState('')
  const [reason, setReason] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const query = useQuery({
    queryKey: ['seller', 'categories'],
    queryFn: fetchSellerCategories,
  })

  const createRequest = useMutation({
    mutationFn: createSellerCategoryRequest,
    onSuccess: async () => {
      setCategoryId('')
      setReason('')
      setErrorMessage('')
      setStatusMessage('Additional category request submitted for Super Admin review.')
      await queryClient.invalidateQueries({ queryKey: ['seller', 'categories'] })
      await queryClient.invalidateQueries({ queryKey: ['seller', 'catalog-options'] })
    },
    onError: (err) => {
      setStatusMessage('')
      setErrorMessage(err.message)
    },
  })

  const data = query.data
  const approved = data?.approvedCategories || []
  const revoked = data?.revokedCategories || []
  const requests = data?.requests || []
  const requestable = data?.requestableCategories || []
  const isKycApproved = sellerProfile?.kycStatus === 'approved'

  function handleSubmit(e) {
    e.preventDefault()
    setStatusMessage('')
    setErrorMessage('')
    if (!categoryId) {
      setErrorMessage('Select a category to request.')
      return
    }
    if (reason.trim().length < 5) {
      setErrorMessage('Provide a short justification (at least 5 characters).')
      return
    }
    createRequest.mutate({ categoryId: Number(categoryId), reason: reason.trim() })
  }

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Category permissions' }]}>
      <DashboardPageHeader
        title="Category permissions"
        description="View your approved selling categories, track category requests, and request access to additional categories."
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading categories" message="Fetching your category permissions and request history." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load categories" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : (
        <>
          {statusMessage && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{statusMessage}</span></div>}
          {errorMessage && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{errorMessage}</span></div>}

          <section className="dash-panel">
            <h2>Approved selling categories</h2>
            {approved.length === 0 ? (
              <DashboardState
                state="empty"
                title="No approved categories yet"
                message="You can create and publish products only in categories approved by a Super Admin."
              />
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {approved.map((c) => (
                  <div
                    key={c.categoryId}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--aw-border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <strong>{c.name}</strong>
                    <span className="dash-status-pill">approved</span>
                  </div>
                ))}
              </div>
            )}

            {revoked.length > 0 && (
              <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14 }}>Revoked categories</h3>
                {revoked.map((c) => (
                  <div key={c.categoryId} className="auth-banner is-error" role="note">
                    <AlertCircle size={16} />
                    <span>
                      <strong>{c.name}</strong> revoked{c.revokedReason ? `: ${c.revokedReason}` : '.'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dash-panel">
            <h2>Request additional category</h2>
            {!isKycApproved ? (
              <div className="auth-banner is-info" role="note">
                <Info size={17} />
                <span>Complete and receive KYC approval first before requesting additional categories.</span>
              </div>
            ) : requestable.length === 0 ? (
              <div className="auth-banner is-info" role="note">
                <Info size={17} />
                <span>No additional categories are currently eligible to request (either already approved or pending review).</span>
              </div>
            ) : (
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-grid-2">
                  <label className="auth-field">
                    <span className="auth-label">Category</span>
                    <select
                      className="auth-input"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      aria-label="Category to request"
                    >
                      <option value="">Select a category…</option>
                      {requestable.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="auth-field">
                    <span className="auth-label">Business justification (min 5 chars)</span>
                    <input
                      className="auth-input"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. We supply BIS-certified hybrid solar inverters."
                    />
                  </label>
                </div>
                <button className="button button-amber" type="submit" disabled={createRequest.isPending}>
                  <Send size={15} />
                  <span>{createRequest.isPending ? 'Submitting…' : 'Submit category request'}</span>
                </button>
              </form>
            )}
          </section>

          <section className="dash-panel">
            <h2>Category request history</h2>
            {requests.length === 0 ? (
              <DashboardState state="empty" title="No category requests yet" message="Category requests submitted during KYC or afterward appear here." />
            ) : (
              <DataTable
                caption="Seller category requests"
                getRowKey={(r) => r.id}
                rows={requests}
                columns={[
                  { key: 'category', header: 'Category', render: (r) => r.categoryName },
                  { key: 'type', header: 'Type', render: (r) => r.requestType },
                  { key: 'status', header: 'Status', render: (r) => <span className="dash-status-pill">{r.status}</span> },
                  { key: 'reason', header: 'Request / review note', render: (r) => r.reviewNote || r.requestReason || '—' },
                  { key: 'submitted', header: 'Submitted', render: (r) => (r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—') },
                ]}
              />
            )}
          </section>
        </>
      )}
    </SellerDashboardLayout>
  )
}
