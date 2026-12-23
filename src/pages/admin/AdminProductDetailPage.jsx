import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  approveAdminProduct,
  archiveAdminProduct,
  fetchAdminProductDetail,
  publishAdminProduct,
  rejectAdminProduct,
  reviewAdminProductSubsidy,
  unpublishAdminProduct,
} from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

export function AdminProductDetailPage() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)

  const query = useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => fetchAdminProductDetail(id),
  })

  const product = query.data

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'product', id] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['catalog'] })
  }

  const decisionMutation = useMutation({
    mutationFn: (action) => {
      if (action === 'approve_publish') {
        return approveAdminProduct(id, { note: reason.trim() || undefined, expectedUpdatedAt: product?.updatedAt, publish: true })
      }
      if (action === 'approve') {
        return approveAdminProduct(id, { note: reason.trim() || undefined, expectedUpdatedAt: product?.updatedAt, publish: false })
      }
      if (action === 'publish') {
        return publishAdminProduct(id, { expectedUpdatedAt: product?.updatedAt })
      }
      if (action === 'reject') return rejectAdminProduct(id, { reason: reason.trim(), expectedUpdatedAt: product?.updatedAt })
      if (action === 'unpublish') return unpublishAdminProduct(id, { reason: reason.trim() })
      return archiveAdminProduct(id, { reason: reason.trim() })
    },
    onSuccess: (data, action) => {
      invalidate()
      setConfirmAction(null)
      setReason('')
      const label =
        action === 'approve_publish'
          ? 'Product approved and published to the live marketplace.'
          : action === 'publish'
            ? 'Approved product published to the live marketplace.'
            : `Product ${action} completed (${data.status}).`
      setFeedback({ type: 'success', text: label })
    },
    onError: (err) => {
      setConfirmAction(null)
      setFeedback({ type: 'error', text: err.message || 'Moderation action failed.' })
    },
  })

  const subsidyMutation = useMutation({
    mutationFn: ({ schemeId, reviewStatus }) => reviewAdminProductSubsidy(id, schemeId, { reviewStatus }),
    onSuccess: () => {
      invalidate()
      setFeedback({ type: 'success', text: 'Subsidy review status updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  })

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Products', to: '/admin/products' }, { label: product?.title || `Product #${id}` }]}>
      <DashboardPageHeader
        title={product?.title || 'Product moderation'}
        description={product ? `SKU: ${product.sku} · Store: ${product.storeName} (${product.sellerEmail})` : 'Inspect product details, images, specifications, and seller eligibility.'}
        action={<Link className="button button-outline" to="/admin/products">Back to products</Link>}
      />

      {feedback && (
        <div className={`auth-alert ${feedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}>{feedback.text}</div>
      )}

      {query.isPending ? (
        <DashboardState state="loading" title="Loading product" message="Fetching product moderation details." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load product" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : product ? (
        <>
          <section className="dash-panel">
            <h2>Summary & seller eligibility</h2>
            <p style={{ margin: 0, fontSize: 14 }}>
              Status: <span className="dash-status-pill">{product.status}</span> · Publication: <strong>{product.isPublished ? 'Published' : 'Unpublished'}</strong> · Price: <strong>{formatINR(product.pricePaise)}</strong>
            </p>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>
              Category: <strong>{product.categoryName}</strong> ({product.categoryActive ? 'active' : 'inactive'}) · Brand: <strong>{product.brandName || 'None'}</strong> · Stock: <strong>{product.stockOnHand}</strong> on hand, <strong>{product.reservedQty}</strong> reserved, <strong>{product.availableQty}</strong> available
            </p>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>
              Seller: <strong>{product.storeName}</strong> · KYC: <strong>{product.sellerKycStatus}</strong> · Account: <strong>{product.sellerUserStatus}</strong>
            </p>
            <p style={{ margin: 0, fontSize: 14 }}>{product.description}</p>
            {product.reviewNote && (
              <div className="auth-alert auth-alert-error">Latest moderation note: {product.reviewNote}</div>
            )}
          </section>

          <section className="dash-panel">
            <h2>Product images ({product.images?.length || 0})</h2>
            {!product.legacyImageExempt && product.images?.some((img) => img.status !== 'approved') && (
              <div className="auth-alert auth-alert-error">
                Image verification incomplete: all active images must be approved by an Image Verifier before final product approval.
              </div>
            )}
            {product.images?.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>No images uploaded.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {product.images.map((img) => (
                  <div
                    key={img.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                      padding: 10,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.45)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img
                        src={`/api/v1/admin/products/${product.id}/images/${img.id}/content`}
                        alt={img.altText || `Image #${img.id}`}
                        style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong>{img.altText || `Image #${img.id}`}</strong>
                          {img.isPrimary && <span className="dash-status-pill">Primary</span>}
                          <StatusBadge status={img.status || 'pending'} />
                          <span style={{ fontSize: 12, color: 'var(--aw-grey)' }}>v{img.version || 1}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                          {img.width && img.height ? `${img.width}×${img.height} px` : '—'} ·{' '}
                          {img.sizeBytes ? `${Math.round(img.sizeBytes / 1000)} KB` : '—'}
                          {img.reviewedAt ? ` · Reviewed ${new Date(img.reviewedAt).toLocaleString()}` : ''}
                        </div>
                        {img.rejectionReason && (
                          <div style={{ fontSize: 12, color: '#b91c1c' }}>
                            Rejection: {img.rejectionReason}
                            {img.reviewNote ? ` (${img.reviewNote})` : ''}
                          </div>
                        )}
                      </div>
                    </div>
                    <a className="button button-outline" href={`/api/v1/admin/products/${product.id}/images/${img.id}/content`} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} /> Inspect image
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dash-panel">
            <h2>Technical specifications ({product.specifications?.length || 0})</h2>
            {product.specifications?.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>No specifications provided.</p>
            ) : (
              <DataTable
                caption="Product specifications"
                getRowKey={(s) => s.id}
                rows={product.specifications}
                columns={[
                  { key: 'key', header: 'Specification', render: (s) => s.specKey },
                  { key: 'val', header: 'Value', render: (s) => s.specValue },
                  { key: 'unit', header: 'Unit', render: (s) => s.unit || '—' },
                ]}
              />
            )}
          </section>

          {product.subsidies?.length > 0 && (
            <section className="dash-panel">
              <h2>Proposed subsidy associations</h2>
              {product.subsidies.map((sub) => (
                <div key={sub.schemeId} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span>{sub.schemeName} ({sub.authority}) · <span className="dash-status-pill">{sub.reviewStatus}</span></span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="button button-outline" type="button" onClick={() => subsidyMutation.mutate({ schemeId: sub.schemeId, reviewStatus: 'approved' })}>Approve subsidy</button>
                    <button className="button button-outline" type="button" onClick={() => subsidyMutation.mutate({ schemeId: sub.schemeId, reviewStatus: 'rejected' })}>Reject subsidy</button>
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="dash-panel">
            <h2>Moderation decision</h2>
            {product.status === 'draft' && (
              <div className="auth-alert auth-alert-error" role="status">
                This product is currently a draft and has not been submitted by the seller for review yet. Approval and publishing controls become available once the seller submits the listing.
              </div>
            )}
            {product.status === 'rejected' && (
              <div className="auth-alert auth-alert-error" role="status">
                This product is rejected. The seller must update and resubmit it before approval or publishing is available.
              </div>
            )}
            {product.status === 'pending_review' && (
              <>
                {!product.legacyImageExempt && product.images?.some((img) => img.status !== 'approved') && (
                  <div className="auth-alert auth-alert-error" role="status">
                    Final approval and publishing are blocked until an Image Verifier approves all active product images.
                  </div>
                )}
                {!product.completeness?.readyToSubmit && (
                  <div className="auth-alert auth-alert-error" role="status">
                    Product completeness check failed ({product.completeness?.missing?.join(', ')}).
                  </div>
                )}
                {(product.sellerKycStatus !== 'approved' || product.sellerUserStatus !== 'active' || !product.sellerCategoryApproved) && (
                  <div className="auth-alert auth-alert-error" role="status">
                    Seller eligibility incomplete: seller must be active, KYC-approved, and approved for this category.
                  </div>
                )}
              </>
            )}
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Moderation note / reason (required for reject, unpublish, archive; min 5 chars)</span>
              <input className="auth-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter moderation note or rejection reason" />
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {product.status === 'pending_review' && (
                <>
                  <button
                    className="button button-amber"
                    type="button"
                    disabled={
                      decisionMutation.isPending ||
                      !product.completeness?.readyToSubmit ||
                      product.sellerKycStatus !== 'approved' ||
                      product.sellerUserStatus !== 'active' ||
                      !product.sellerCategoryApproved ||
                      (!product.legacyImageExempt && product.images?.some((img) => img.status !== 'approved'))
                    }
                    onClick={() => setConfirmAction('approve_publish')}
                  >
                    Approve &amp; Publish
                  </button>
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={
                      decisionMutation.isPending ||
                      !product.completeness?.readyToSubmit ||
                      product.sellerKycStatus !== 'approved' ||
                      product.sellerUserStatus !== 'active' ||
                      !product.sellerCategoryApproved ||
                      (!product.legacyImageExempt && product.images?.some((img) => img.status !== 'approved'))
                    }
                    onClick={() => setConfirmAction('approve')}
                  >
                    Approve (seller publishes)
                  </button>
                  <button className="button button-outline" type="button" disabled={decisionMutation.isPending || reason.trim().length < 5} onClick={() => decisionMutation.mutate('reject')}>
                    Reject product
                  </button>
                </>
              )}
              {product.status === 'approved' && !product.isPublished && (
                <button
                  className="button button-amber"
                  type="button"
                  disabled={decisionMutation.isPending}
                  onClick={() => decisionMutation.mutate('publish')}
                >
                  Publish to marketplace
                </button>
              )}
              {product.status === 'approved' && product.isPublished && (
                <>
                  {product.slug && (
                    <Link className="button button-navy" to={`/products/${product.slug}`}>
                      <ExternalLink size={14} aria-hidden="true" /> View live product
                    </Link>
                  )}
                  <button className="button button-outline" type="button" disabled={decisionMutation.isPending || reason.trim().length < 5} onClick={() => decisionMutation.mutate('unpublish')}>
                    Unpublish product
                  </button>
                </>
              )}
              {product.status !== 'archived' && (
                <button className="button button-outline" type="button" disabled={decisionMutation.isPending || reason.trim().length < 5} onClick={() => setConfirmAction('archive')}>
                  Archive product
                </button>
              )}
            </div>
            {product.status === 'approved' && !product.isPublished && (
              <div className="auth-alert auth-alert-error" role="status">
                Approved but unpublished: click &ldquo;Publish to marketplace&rdquo; above (or allow the seller to publish) before buyers can see this product.
              </div>
            )}
          </section>
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={confirmAction === 'archive' ? 'danger' : 'default'}
        title={
          confirmAction === 'approve_publish'
            ? 'Approve & publish this product?'
            : confirmAction === 'approve'
              ? 'Approve this product?'
              : 'Archive this product?'
        }
        description={
          confirmAction === 'approve_publish'
            ? 'Approving and publishing verifies all eligibility rules and immediately lists this product on the public marketplace.'
            : confirmAction === 'approve'
              ? 'Approving allows the eligible seller to publish this product after verifying completeness.'
              : 'Archiving removes this product from active listing and publication while preserving historical order records.'
        }
        confirmLabel={
          confirmAction === 'approve_publish'
            ? 'Approve & Publish'
            : confirmAction === 'approve'
              ? 'Confirm approval'
              : 'Confirm archive'
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => decisionMutation.mutate(confirmAction)}
      />
    </AdminDashboardLayout>
  )
}
