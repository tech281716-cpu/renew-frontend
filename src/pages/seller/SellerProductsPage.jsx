import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchSellerProducts } from '@/api/seller.js'
import { DashboardPageHeader, DashboardState, DataTable, TableSkeleton } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

const STATUS_FILTERS = ['all', 'draft', 'pending_review', 'approved', 'rejected', 'archived']

export function SellerProductsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')

  const query = useQuery({
    queryKey: ['seller', 'products', page, status, q],
    queryFn: () => fetchSellerProducts({ page, pageSize: 10, status, q }),
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Products' }]}>
      <DashboardPageHeader
        title="Products"
        description="Create drafts, manage specifications and images, submit for moderation, and publish approved listings."
        action={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              className="auth-input"
              style={{ maxWidth: 200, minHeight: 38 }}
              type="search"
              placeholder="Search title or SKU"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
            />
            <select
              className="auth-input"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Filter by moderation status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1) }}
            >
              {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Link className="button button-amber" to="/seller/products/new">
              <Plus size={15} aria-hidden="true" />
              <span>New product</span>
            </Link>
          </div>
        }
      />

      {query.isPending ? (
        <section className="dash-panel">
          <TableSkeleton rows={6} columns={8} label="Loading seller products" />
        </section>
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load products" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState
          state="empty"
          title="No products yet"
          message="Create your first renewable energy product draft to begin verification and publishing."
          actionLabel="Add your first product"
          actionTo="/seller/products/new"
        />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Seller products"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'title', header: 'Product', render: (r) => r.title },
              { key: 'sku', header: 'SKU', render: (r) => r.sku },
              { key: 'category', header: 'Category', render: (r) => r.categoryName },
              { key: 'price', header: 'Price', render: (r) => formatINR(r.pricePaise) },
              { key: 'stock', header: 'Stock', render: (r) => `${r.availableQty} avail (${r.stockOnHand} on hand)` },
              { key: 'status', header: 'Moderation', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'pub', header: 'Publication', render: (r) => <StatusBadge status={r.isPublished ? 'published' : 'unpublished'} /> },
              {
                key: 'actions',
                header: 'Actions',
                render: (r) => (
                  <Link className="button button-outline" to={`/seller/products/${r.id}`}>
                    Manage
                  </Link>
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
    </SellerDashboardLayout>
  )
}
