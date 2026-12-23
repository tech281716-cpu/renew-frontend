import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchImageVerifierHistory } from '@/api/imageVerifier.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { ImageVerifierDashboardLayout } from '@/layouts/Dashboard/ImageVerifierDashboardLayout.jsx'

export function ImageVerifierHistoryPage() {
  const [decision, setDecision] = useState('all')
  const [q, setQ] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const historyQ = useQuery({
    queryKey: ['image-verifier', 'history', decision, q, dateFrom, dateTo, page],
    queryFn: () => fetchImageVerifierHistory({ decision, q, dateFrom, dateTo, page, pageSize: 20 }),
  })

  const items = historyQ.data?.items || []
  const pagination = historyQ.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <ImageVerifierDashboardLayout breadcrumbs={[{ label: 'Verification history' }]}>
      <DashboardPageHeader
        title="My Verification History"
        description="Append-only record of product image moderation decisions performed by your account."
      />

      <section className="dash-panel">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Search</span>
            <input
              className="auth-input"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Product, seller, category..."
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Decision</span>
            <select
              className="auth-input"
              value={decision}
              onChange={(e) => {
                setDecision(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All decisions</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>From date</span>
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
            <span style={{ fontSize: 12, fontWeight: 600 }}>To date</span>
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

        {historyQ.isPending ? (
          <DashboardState state="loading" title="Loading history" message="Fetching your moderation events." />
        ) : historyQ.isError ? (
          <DashboardState state="error" title="Could not load history" message={historyQ.error?.message} onRetry={() => historyQ.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No moderation history yet" message="Decisions you make on pending product images will appear here." />
        ) : (
          <>
            <DataTable
              caption="Personal image verification history"
              getRowKey={(row) => row.id}
              rows={items}
              columns={[
                {
                  key: 'img',
                  header: 'Image',
                  render: (row) => (
                    <img
                      src={row.contentUrl}
                      alt={row.productTitle}
                      style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }}
                    />
                  ),
                },
                {
                  key: 'product',
                  header: 'Product & Image',
                  render: (row) => (
                    <div>
                      <strong>{row.productTitle}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                        Product #{row.productId} · Image #{row.productImageId} v{row.imageVersion}
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'seller',
                  header: 'Seller / Category',
                  render: (row) => (
                    <div style={{ fontSize: 12 }}>
                      <div>{row.sellerBusinessName}</div>
                      <div style={{ color: 'var(--aw-grey)' }}>{row.categoryName}</div>
                    </div>
                  ),
                },
                {
                  key: 'decision',
                  header: 'Decision',
                  render: (row) => (
                    <div>
                      <StatusBadge status={row.decision} />
                      {row.rejectionReason && <div style={{ fontSize: 12, color: '#b91c1c', marginTop: 4 }}>{row.rejectionReason}</div>}
                      {row.comments && <div style={{ fontSize: 11, color: 'var(--aw-grey)' }}>{row.comments}</div>}
                    </div>
                  ),
                },
                {
                  key: 'when',
                  header: 'Reviewed At',
                  render: (row) => (row.reviewedAt ? new Date(row.reviewedAt).toLocaleString() : '—'),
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
    </ImageVerifierDashboardLayout>
  )
}
