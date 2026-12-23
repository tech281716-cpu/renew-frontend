import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { fetchAdminProducts } from '@/api/admin.js'
import { DashboardPageHeader, DashboardState, DataTable, TableSkeleton } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

export function AdminProductsPage() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')

  const query = useQuery({
    queryKey: ['admin', 'products', page, q, status],
    queryFn: () => fetchAdminProducts({ page, pageSize: 10, q, status }),
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Products' }]}>
      <DashboardPageHeader
        title="Product moderation & catalogue"
        description="Inspect pending seller product submissions, verify images and specifications, and approve, reject, unpublish, or archive listings."
      />

      <section className="dash-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input className="auth-input" style={{ maxWidth: 260 }} type="search" placeholder="Search title, SKU, seller" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className="auth-input" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {query.isPending ? (
          <TableSkeleton rows={6} columns={9} label="Loading platform products" />
        ) : query.isError ? (
          <DashboardState state="error" title="Could not load products" message={query.error?.message} onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No products in catalogue yet" message="Seller product listings will appear here once product creation opens." />
        ) : (
          <>
            <DataTable
              caption="Platform products"
              getRowKey={(r) => r.id}
              rows={items}
              columns={[
                { key: 'title', header: 'Product', render: (r) => r.title },
                { key: 'seller', header: 'Seller', render: (r) => r.storeName },
                { key: 'category', header: 'Category', render: (r) => r.categoryName },
                { key: 'sku', header: 'SKU', render: (r) => r.sku },
                { key: 'price', header: 'Price', render: (r) => formatINR(r.pricePaise) },
                { key: 'stock', header: 'Stock', render: (r) => r.stockOnHand },
                { key: 'status', header: 'Moderation', render: (r) => <StatusBadge status={r.status} /> },
                { key: 'pub', header: 'Publication', render: (r) => <StatusBadge status={r.isPublished ? 'published' : 'unpublished'} /> },
                {
                  key: 'review',
                  header: 'Review',
                  render: (r) => <Link className="button button-outline" to={`/admin/products/${r.id}`}>Review</Link>,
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
    </AdminDashboardLayout>
  )
}
