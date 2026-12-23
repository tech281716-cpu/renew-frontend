import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Eye, Search, X, XCircle } from 'lucide-react'
import {
  approveImageVerifierImage,
  fetchImageVerifierImages,
  rejectImageVerifierImage,
} from '@/api/imageVerifier.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { ImageVerifierDashboardLayout } from '@/layouts/Dashboard/ImageVerifierDashboardLayout.jsx'

const DEFAULT_REJECTION_REASONS = [
  'Blurry or pixelated image',
  'Incorrect product image',
  'Incorrect product category',
  'Poor lighting',
  'Unsuitable background',
  'Product is excessively cropped',
  'Unauthorized watermark',
  'Promotional content',
  'Misleading product information',
  'Duplicate image',
  'Brand or model mismatch',
  'Other',
]

function formatBytes(bytes) {
  if (!bytes) return '—'
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`
  return `${Math.round(bytes / 1000)} KB`
}

const MODE_CONFIG = {
  pending: {
    title: 'Pending Verification Queue',
    description: 'Inspect submitted seller product images. Draft products are excluded until submitted.',
    breadcrumb: 'Pending verification',
  },
  approved: {
    title: 'Approved Product Images',
    description: 'Active product images approved by Image Verifiers.',
    breadcrumb: 'Approved images',
  },
  rejected: {
    title: 'Rejected Product Images',
    description: 'Images returned to sellers with mandatory rejection reasons.',
    breadcrumb: 'Rejected images',
  },
}

export function ImageVerifierQueuePage({ statusMode = 'pending' }) {
  const queryClient = useQueryClient()
  const config = MODE_CONFIG[statusMode] || MODE_CONFIG.pending

  const [q, setQ] = useState('')
  const [sellerId, setSellerId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const [selectedImage, setSelectedImage] = useState(null)
  const [approveNote, setApproveNote] = useState('')
  const [rejectReason, setRejectReason] = useState(DEFAULT_REJECTION_REASONS[0])
  const [rejectComments, setRejectComments] = useState('')
  const [feedback, setFeedback] = useState(null)

  const listQ = useQuery({
    queryKey: ['image-verifier', 'images', statusMode, q, sellerId, categoryId, dateFrom, dateTo, page],
    queryFn: () =>
      fetchImageVerifierImages({
        status: statusMode,
        q,
        sellerId,
        categoryId,
        dateFrom,
        dateTo,
        page,
        pageSize: 15,
      }),
  })

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['image-verifier'] })
  }

  const approveMutation = useMutation({
    mutationFn: ({ imageId, expectedVersion, note }) =>
      approveImageVerifierImage(imageId, { expectedVersion, note: note.trim() || undefined }),
    onSuccess: (res) => {
      invalidateAll()
      setSelectedImage(null)
      setApproveNote('')
      setFeedback({ type: 'success', text: `Image #${res.image.id} (v${res.image.version}) approved.` })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.message || 'Failed to approve image.' })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: ({ imageId, expectedVersion, reason, comments }) =>
      rejectImageVerifierImage(imageId, { expectedVersion, reason, comments: comments.trim() }),
    onSuccess: (res) => {
      invalidateAll()
      setSelectedImage(null)
      setRejectComments('')
      setFeedback({ type: 'success', text: `Image #${res.image.id} rejected (${res.image.rejectionReason}).` })
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.message || 'Failed to reject image.' })
    },
  })

  const items = listQ.data?.items || []
  const pagination = listQ.data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const filterOptions = listQ.data?.filterOptions || { categories: [], sellers: [] }
  const rejectionReasons = listQ.data?.rejectionReasons || DEFAULT_REJECTION_REASONS
  const isMutating = approveMutation.isPending || rejectMutation.isPending

  return (
    <ImageVerifierDashboardLayout breadcrumbs={[{ label: config.breadcrumb }]}>
      <DashboardPageHeader title={config.title} description={config.description} />

      {feedback && (
        <div className={`auth-alert ${feedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`} role="status">
          {feedback.text}
        </div>
      )}

      <section className="dash-panel">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Search product / SKU / seller</span>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, opacity: 0.6 }} aria-hidden="true" />
              <input
                className="auth-input"
                style={{ paddingLeft: 30 }}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setPage(1)
                }}
                placeholder="Product name, ID, SKU..."
              />
            </div>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Seller</span>
            <select
              className="auth-input"
              value={sellerId}
              onChange={(e) => {
                setSellerId(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All sellers</option>
              {filterOptions.sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.businessName || s.storeName}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Category</span>
            <select
              className="auth-input"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All categories</option>
              {filterOptions.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Submitted from</span>
            <input
              type="date"
              className="auth-input"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value)
                setPage(1)
              }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Submitted to</span>
            <input
              type="date"
              className="auth-input"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setPage(1)
              }}
            />
          </label>
        </div>

        {listQ.isPending ? (
          <DashboardState state="loading" title="Loading images" message="Fetching verification queue." />
        ) : listQ.isError ? (
          <DashboardState state="error" title="Could not load queue" message={listQ.error?.message} onRetry={() => listQ.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No images found" message={`There are no ${statusMode} images matching your filters.`} />
        ) : (
          <>
            <DataTable
              caption={config.title}
              getRowKey={(row) => row.id}
              rows={items}
              columns={[
                {
                  key: 'preview',
                  header: 'Image',
                  render: (row) => (
                    <img
                      src={row.contentUrl}
                      alt={row.altText || row.productTitle}
                      style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(255,255,255,0.4)' }}
                    />
                  ),
                },
                {
                  key: 'product',
                  header: 'Product',
                  render: (row) => (
                    <div>
                      <strong>{row.productTitle}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                        ID #{row.productId} · {row.categoryName} {row.brandName ? `· ${row.brandName}` : ''}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                        v{row.version} · {row.isPrimary ? 'Primary' : 'Additional'} ({row.imageCount} active)
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'seller',
                  header: 'Seller',
                  render: (row) => (
                    <div>
                      <strong>{row.sellerBusinessName || row.sellerStoreName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>{row.sellerName}</div>
                    </div>
                  ),
                },
                {
                  key: 'specs',
                  header: 'Technical',
                  render: (row) => (
                    <div style={{ fontSize: 12 }}>
                      <div>
                        {row.width && row.height ? `${row.width}×${row.height}` : '—'} ({row.aspectRatio})
                      </div>
                      <div>
                        {row.mimeType || '—'} · {formatBytes(row.sizeBytes)}
                      </div>
                      {row.sizeWarning && <span style={{ color: '#b45309', fontWeight: 600 }}>Below 50 KB</span>}
                    </div>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (row) => (
                    <div>
                      <StatusBadge status={row.status} />
                      {row.rejectionReason && (
                        <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 4 }}>{row.rejectionReason}</div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'action',
                  header: 'Action',
                  render: (row) => (
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() => {
                        setSelectedImage(row)
                        setApproveNote('')
                        setRejectReason(rejectionReasons[0])
                        setRejectComments('')
                      }}
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>{row.status === 'pending' ? 'Review' : 'Inspect'}</span>
                    </button>
                  ),
                },
              ]}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <span style={{ fontSize: 13, color: 'var(--aw-grey)' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="button button-outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect image #${selectedImage.id}`}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            className="dash-panel"
            style={{
              width: 'min(900px, 100%)',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h2 style={{ margin: 0 }}>
                Inspect Image #{selectedImage.id} (v{selectedImage.version})
              </h2>
              <button type="button" className="button button-outline" onClick={() => setSelectedImage(null)} aria-label="Close inspection dialog">
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16, marginTop: 12 }}>
              <div style={{ background: 'rgba(255,255,255,0.6)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
                <img
                  src={selectedImage.contentUrl}
                  alt={selectedImage.altText || selectedImage.productTitle}
                  style={{ maxWidth: '100%', maxHeight: 380, objectFit: 'contain', borderRadius: 8 }}
                />
                <div style={{ marginTop: 8 }}>
                  <a href={selectedImage.contentUrl} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>
                    Open full resolution in new tab
                  </a>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 8, alignContent: 'start', fontSize: 13 }}>
                <div>
                  <strong>Product:</strong> {selectedImage.productTitle} (#{selectedImage.productId})
                </div>
                <div>
                  <strong>Seller:</strong> {selectedImage.sellerBusinessName || selectedImage.sellerStoreName} (#{selectedImage.sellerId})
                </div>
                <div>
                  <strong>Category / Brand:</strong> {selectedImage.categoryName} {selectedImage.brandName ? `· ${selectedImage.brandName}` : ''}
                </div>
                <div>
                  <strong>Designation:</strong> {selectedImage.isPrimary ? 'Primary Image (1:1)' : 'Additional Image'} · {selectedImage.imageCount} active images
                </div>
                <div>
                  <strong>Dimensions & Ratio:</strong> {selectedImage.width}×{selectedImage.height} px · {selectedImage.aspectRatio}
                </div>
                <div>
                  <strong>Format & Size:</strong> {selectedImage.mimeType} · {formatBytes(selectedImage.sizeBytes)}
                  {selectedImage.sizeWarning && <span style={{ color: '#b45309', marginLeft: 6 }}>(Below 50 KB warning)</span>}
                </div>
                <div>
                  <strong>Uploaded:</strong> {selectedImage.createdAt ? new Date(selectedImage.createdAt).toLocaleString() : '—'}
                </div>
                <div>
                  <strong>Status:</strong> <StatusBadge status={selectedImage.status} />
                </div>

                {selectedImage.status === 'pending' && (
                  <div style={{ display: 'grid', gap: 12, marginTop: 8, borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 12 }}>
                    <label style={{ display: 'grid', gap: 4 }}>
                      <span style={{ fontWeight: 600 }}>Approval note (optional)</span>
                      <input
                        className="auth-input"
                        value={approveNote}
                        onChange={(e) => setApproveNote(e.target.value)}
                        placeholder="Optional verification note"
                      />
                    </label>
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={isMutating}
                      onClick={() =>
                        approveMutation.mutate({
                          imageId: selectedImage.id,
                          expectedVersion: selectedImage.version,
                          note: approveNote,
                        })
                      }
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>{approveMutation.isPending ? 'Approving...' : 'Approve image'}</span>
                    </button>

                    <label style={{ display: 'grid', gap: 4 }}>
                      <span style={{ fontWeight: 600 }}>Rejection reason (mandatory to reject)</span>
                      <select className="auth-input" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}>
                        {rejectionReasons.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label style={{ display: 'grid', gap: 4 }}>
                      <span style={{ fontWeight: 600 }}>
                        Comments {rejectReason === 'Other' ? '(required, min 5 chars)' : '(optional)'}
                      </span>
                      <textarea
                        className="auth-input"
                        rows={2}
                        value={rejectComments}
                        onChange={(e) => setRejectComments(e.target.value)}
                        placeholder="Explain required seller correction..."
                      />
                    </label>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={isMutating || (rejectReason === 'Other' && rejectComments.trim().length < 5)}
                      onClick={() =>
                        rejectMutation.mutate({
                          imageId: selectedImage.id,
                          expectedVersion: selectedImage.version,
                          reason: rejectReason,
                          comments: rejectComments,
                        })
                      }
                    >
                      <XCircle size={15} aria-hidden="true" />
                      <span>{rejectMutation.isPending ? 'Rejecting...' : 'Reject image'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ImageVerifierDashboardLayout>
  )
}
