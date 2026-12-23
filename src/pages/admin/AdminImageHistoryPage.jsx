import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { fetchAdminImageHistory } from '@/api/admin.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

function formatBytes(bytes) {
  if (!bytes) return '—'
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`
  return `${Math.round(bytes / 1000)} KB`
}

export function AdminImageHistoryPage() {
  const [q, setQ] = useState('')
  const [sellerId, setSellerId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [verifierId, setVerifierId] = useState('')
  const [decision, setDecision] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const historyQ = useQuery({
    queryKey: ['admin', 'image-history', q, sellerId, categoryId, verifierId, decision, dateFrom, dateTo, page],
    queryFn: () =>
      fetchAdminImageHistory({
        q,
        sellerId,
        categoryId,
        verifierId,
        decision,
        dateFrom,
        dateTo,
        page,
        pageSize: 20,
      }),
  })

  const items = historyQ.data?.items || []
  const pagination = historyQ.data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const filterOptions = historyQ.data?.filterOptions || { categories: [], sellers: [], verifiers: [] }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Image verification history' }]}>
      <DashboardPageHeader
        title="Image Verification History"
        description="Immutable append-only audit trail of all product image moderation decisions across verifiers, sellers, and versions."
      />

      <section className="dash-panel">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Search product / ID</span>
            <input
              className="auth-input"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Product, seller, verifier..."
            />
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
                  {s.businessName || s.storeName} (#{s.id})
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
            <span style={{ fontSize: 12, fontWeight: 600 }}>Image Verifier</span>
            <select
              className="auth-input"
              value={verifierId}
              onChange={(e) => {
                setVerifierId(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All verifiers</option>
              {filterOptions.verifiers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.fullName} (#{v.id})
                </option>
              ))}
            </select>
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
              <option value="admin_override">Admin override</option>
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
          <DashboardState state="loading" title="Loading verification history" message="Fetching moderation audit records." />
        ) : historyQ.isError ? (
          <DashboardState state="error" title="Could not load history" message={historyQ.error?.message} onRetry={() => historyQ.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No image moderation events" message="No historical image verification records match your filters." />
        ) : (
          <>
            <DataTable
              caption="Super Admin image verification history"
              getRowKey={(row) => row.id}
              rows={items}
              columns={[
                {
                  key: 'image',
                  header: 'Image',
                  render: (row) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img
                        src={row.contentUrl}
                        alt={row.productTitle}
                        style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <a href={row.contentUrl} target="_blank" rel="noreferrer" aria-label={`Open image ${row.productImageId}`}>
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  ),
                },
                {
                  key: 'product',
                  header: 'Product & Version',
                  render: (row) => (
                    <div>
                      <strong>{row.productTitle}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                        Product #{row.productId} ({row.currentProductStatus || '—'})
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                        Image #{row.productImageId} · v{row.imageVersion} {row.isArchivedImage ? '· Archived' : ''}
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'seller',
                  header: 'Seller & Category',
                  render: (row) => (
                    <div style={{ fontSize: 12 }}>
                      <div>
                        {row.sellerBusinessName} (#{row.sellerId})
                      </div>
                      <div style={{ color: 'var(--aw-grey)' }}>{row.categoryName}</div>
                    </div>
                  ),
                },
                {
                  key: 'verifier',
                  header: 'Verifier',
                  render: (row) => (
                    <div style={{ fontSize: 12 }}>
                      <strong>{row.verifierName}</strong>
                      <div style={{ color: 'var(--aw-grey)' }}>
                        #{row.verifierId} · {row.verifierRole}
                      </div>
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
                  key: 'meta',
                  header: 'Specs & Time',
                  render: (row) => (
                    <div style={{ fontSize: 12 }}>
                      <div>
                        {row.metadata?.width && row.metadata?.height ? `${row.metadata.width}×${row.metadata.height}` : '—'} ·{' '}
                        {row.metadata?.mimeType || '—'} · {formatBytes(row.metadata?.sizeBytes)}
                      </div>
                      <div style={{ color: 'var(--aw-grey)' }}>
                        {row.reviewedAt ? new Date(row.reviewedAt).toLocaleString() : '—'}
                      </div>
                    </div>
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
    </AdminDashboardLayout>
  )
}
