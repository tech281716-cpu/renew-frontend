import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchSellerInventory, updateSellerProductStock } from '@/api/seller.js'
import { DashboardPageHeader, DashboardState, DataTable, TableSkeleton } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

export function SellerInventoryPage() {
  const [page, setPage] = useState(1)
  const [drafts, setDrafts] = useState({})
  const [feedback, setFeedback] = useState(null)
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['seller', 'inventory', page],
    queryFn: () => fetchSellerInventory({ page, pageSize: 10 }),
  })

  const stockMutation = useMutation({
    mutationFn: ({ id, stockOnHand }) => updateSellerProductStock(id, { stockOnHand }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller', 'inventory'] })
      queryClient.invalidateQueries({ queryKey: ['seller', 'products'] })
      setFeedback({ type: 'success', text: 'Stock on hand updated.' })
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message || 'Could not update stock.' }),
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Inventory' }]}>
      <DashboardPageHeader
        title="Inventory management"
        description="Manage stock on hand. Available quantity is derived from stock on hand minus active reservations."
      />

      {feedback && (
        <div className={`auth-alert ${feedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}>{feedback.text}</div>
      )}

      {query.isPending ? (
        <section className="dash-panel">
          <TableSkeleton rows={6} columns={7} label="Loading inventory" />
        </section>
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load inventory" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState
          state="empty"
          title="No inventory records yet"
          message="Inventory tracking appears once you create products in your seller catalogue."
          actionLabel="Go to products"
          actionTo="/seller/products"
        />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Seller inventory"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'title', header: 'Product', render: (r) => r.title },
              { key: 'sku', header: 'SKU', render: (r) => r.sku },
              { key: 'onHand', header: 'On hand', numeric: true, render: (r) => r.stockOnHand },
              { key: 'reserved', header: 'Reserved', numeric: true, render: (r) => r.reservedQty },
              { key: 'available', header: 'Available', numeric: true, render: (r) => r.availableQty },
              { key: 'status', header: 'Stock status', render: (r) => <StatusBadge status={r.stockStatus} /> },
              {
                key: 'adjust',
                header: 'Adjust stock',
                render: (r) => {
                  const val = drafts[r.id] ?? String(r.stockOnHand)
                  return (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="number"
                        min={r.reservedQty}
                        className="auth-input"
                        style={{ width: 92, minHeight: 36 }}
                        aria-label={`Stock on hand for ${r.sku}`}
                        value={val}
                        disabled={r.status === 'archived'}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      />
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={stockMutation.isPending || r.status === 'archived'}
                        onClick={() => stockMutation.mutate({ id: r.id, stockOnHand: Number(val) })}
                      >
                        Save
                      </button>
                    </div>
                  )
                },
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
