import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, BadgeCheck, Boxes, Clock, IndianRupee, Package, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  fetchSellerBestProducts,
  fetchSellerDashboardSummary,
  fetchSellerLowStock,
  fetchSellerRecentOrders,
  fetchSellerSalesSeries,
} from '@/api/seller.js'
import { DashboardPageHeader, DashboardState, DataTable, SummaryCard } from '@/components/shared/DashboardPrimitives.jsx'
import { RangeSelector, SummarySkeletonGrid, WidgetSkeleton } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

const SalesLineChart = lazy(() =>
  import('@/components/charts/DashboardCharts.jsx').then((m) => ({ default: m.SalesLineChart })),
)

export function SellerDashboardPage() {
  const { sellerProfile } = useAuth()
  const [range, setRange] = useState('30d')

  const summaryQ = useQuery({
    queryKey: ['seller', 'dashboard', 'summary', range],
    queryFn: () => fetchSellerDashboardSummary(range),
  })
  const seriesQ = useQuery({
    queryKey: ['seller', 'dashboard', 'sales-series', range],
    queryFn: () => fetchSellerSalesSeries(range),
  })
  const bestQ = useQuery({
    queryKey: ['seller', 'dashboard', 'best-products', range],
    queryFn: () => fetchSellerBestProducts(range, 6),
  })
  const lowStockQ = useQuery({
    queryKey: ['seller', 'dashboard', 'low-stock'],
    queryFn: () => fetchSellerLowStock(8),
  })
  const recentOrdersQ = useQuery({
    queryKey: ['seller', 'dashboard', 'recent-orders'],
    queryFn: () => fetchSellerRecentOrders(8),
  })

  const kycStatus = sellerProfile?.kycStatus || 'draft'
  const s = summaryQ.data || {}
  const financialAvailable = s.financialMetricsAvailable !== false
  const pbs = s.productsByStatus || { draft: 0, pendingReview: 0, approved: 0, rejected: 0, archived: 0, published: 0 }
  const series = seriesQ.data?.series || []
  const bestProducts = bestQ.data?.products || []
  const lowStock = lowStockQ.data?.products || []
  const recentOrders = recentOrdersQ.data?.orders || []

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Overview' }]}>
      <DashboardPageHeader
        title={sellerProfile?.storeName ? `${sellerProfile.storeName} — Overview` : 'Seller Overview'}
        description={`Business: ${sellerProfile?.businessName || '—'} · Verification status: ${kycStatus}`}
        action={<RangeSelector value={range} onChange={setRange} label="Seller metrics date range" />}
      />

      {kycStatus !== 'approved' && (
        <div className="dash-banner" role="status">
          <div className="dash-banner-text">
            <BadgeCheck size={18} aria-hidden="true" />
            <div>
              <strong>Complete seller verification ({kycStatus.replace(/_/g, ' ')})</strong>
              <p>Upload synthetic KYC documents and select selling categories to publish products on Green Hour Energy.</p>
            </div>
          </div>
          <Link className="button button-amber" to="/seller/verification">
            Open verification
          </Link>
        </div>
      )}

      {summaryQ.isPending ? (
        <SummarySkeletonGrid count={6} />
      ) : summaryQ.isError ? (
        <DashboardState
          state="error"
          title="Could not load seller metrics"
          message={summaryQ.error?.message || 'Unable to fetch seller summary.'}
          onRetry={() => summaryQ.refetch()}
        />
      ) : (
        <div className="dash-summary-grid">
          <SummaryCard
            label="Paid sales (GMV)"
            value={financialAvailable ? formatINR(s.salesPaise ?? 0) : 'Unavailable'}
            icon={IndianRupee}
            note={financialAvailable ? `Last ${s.days || 30} days` : 'Requires refund-obligation schema (011)'}
            to="/seller/orders"
          />
          <SummaryCard label="Orders to accept" value={s.ordersToAccept ?? 0} icon={ShoppingBag} note="Paid orders awaiting acceptance" to="/seller/orders" />
          <SummaryCard
            label="Pending earnings"
            value={financialAvailable ? formatINR(s.pendingEarningsPaise ?? 0) : 'Unavailable'}
            icon={Clock}
            note={financialAvailable ? 'Placed through shipped' : 'Requires refund-obligation schema (011)'}
            to="/seller/earnings"
          />
          <SummaryCard
            label="Delivered earnings"
            value={financialAvailable ? formatINR(s.deliveredEarningsPaise ?? 0) : 'Unavailable'}
            icon={IndianRupee}
            note={financialAvailable ? 'Delivered & completed snapshots' : 'Requires refund-obligation schema (011)'}
            to="/seller/earnings"
          />
          <SummaryCard label="Low-stock SKUs" value={s.lowStockCount ?? 0} icon={AlertTriangle} note="Available ≤ 5 units" to="/seller/inventory" />
          <SummaryCard
            label="Products by status"
            value={`${pbs.published} live`}
            icon={Package}
            note={`${pbs.approved} approved · ${pbs.pendingReview} pending · ${pbs.draft} draft`}
            to="/seller/products"
          />
        </div>
      )}

      <div className="dash-grid-2">
        <section className="dash-panel" aria-labelledby="seller-sales-chart">
          <div className="dash-panel-header">
            <h2 id="seller-sales-chart">Daily sales & earnings (IST)</h2>
          </div>
          {seriesQ.isPending ? (
            <WidgetSkeleton label="Loading seller sales chart" />
          ) : seriesQ.isError ? (
            <DashboardState state="error" title="Sales chart unavailable" message={seriesQ.error?.message} onRetry={() => seriesQ.refetch()} />
          ) : seriesQ.data?.available === false ? (
            <DashboardState state="empty" title="Sales chart unavailable" message={seriesQ.data?.unavailableReason || 'Requires refund-obligation schema.'} />
          ) : series.length === 0 ? (
            <DashboardState state="empty" title="No sales data yet" message="Paid sub-orders will appear here." />
          ) : (
            <Suspense fallback={<WidgetSkeleton label="Rendering sales chart" />}>
              <SalesLineChart
                data={series}
                primaryKey="gmvPaise"
                primaryLabel="Sales (GMV)"
                secondaryKey="earningsPaise"
                secondaryLabel="Earnings"
              />
            </Suspense>
          )}
        </section>

        <section className="dash-panel" aria-labelledby="seller-best-products">
          <div className="dash-panel-header">
            <h2 id="seller-best-products">Best-selling products</h2>
            <Link className="auth-home-link" to="/seller/products">All products</Link>
          </div>
          {bestQ.isPending ? (
            <WidgetSkeleton label="Loading best products" />
          ) : bestQ.isError ? (
            <DashboardState state="error" title="Best products unavailable" message={bestQ.error?.message} onRetry={() => bestQ.refetch()} />
          ) : bestQ.data?.available === false ? (
            <DashboardState state="empty" title="Best products unavailable" message={bestQ.data?.unavailableReason || 'Requires refund-obligation schema.'} />
          ) : bestProducts.length === 0 ? (
            <DashboardState state="empty" title="No product sales in range" message="Units sold and revenue will rank here once orders are paid." />
          ) : (
            <DataTable
              caption="Best-selling products"
              getRowKey={(r) => r.productId}
              rows={bestProducts}
              columns={[
                { key: 'title', header: 'Product', render: (r) => r.title },
                { key: 'units', header: 'Units', render: (r) => r.unitsSold },
                { key: 'rev', header: 'Revenue', render: (r) => formatINR(r.revenuePaise) },
              ]}
            />
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className="dash-panel" aria-labelledby="seller-recent-orders">
          <div className="dash-panel-header">
            <h2 id="seller-recent-orders">Recent seller orders</h2>
            <Link className="auth-home-link" to="/seller/orders">View all orders</Link>
          </div>
          {recentOrdersQ.isPending ? (
            <WidgetSkeleton height={180} label="Loading recent seller orders" />
          ) : recentOrdersQ.isError ? (
            <DashboardState state="error" title="Recent orders unavailable" message={recentOrdersQ.error?.message} onRetry={() => recentOrdersQ.refetch()} />
          ) : recentOrders.length === 0 ? (
            <DashboardState
              state="empty"
              title="No seller orders yet"
              message="Orders containing your approved products will appear here once buyers check out."
              actionLabel="Check verification status"
              actionTo="/seller/verification"
            />
          ) : (
            <DataTable
              caption="Recent seller orders"
              getRowKey={(r) => r.id}
              rows={recentOrders}
              columns={[
                { key: 'suborderNo', header: 'Sub-order', render: (r) => r.suborderNo },
                { key: 'status', header: 'Fulfilment', render: (r) => <StatusBadge status={r.status} /> },
                { key: 'earning', header: 'Earning', render: (r) => formatINR(r.sellerEarningPaise) },
                { key: 'date', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN') },
              ]}
            />
          )}
        </section>

        <section className="dash-panel" aria-labelledby="seller-low-stock">
          <div className="dash-panel-header">
            <h2 id="seller-low-stock">Low-stock inventory</h2>
            <Link className="auth-home-link" to="/seller/inventory">
              <Boxes size={15} aria-hidden="true" /> Manage inventory
            </Link>
          </div>
          {lowStockQ.isPending ? (
            <WidgetSkeleton height={180} label="Loading low-stock items" />
          ) : lowStockQ.isError ? (
            <DashboardState state="error" title="Inventory list unavailable" message={lowStockQ.error?.message} onRetry={() => lowStockQ.refetch()} />
          ) : lowStock.length === 0 ? (
            <DashboardState state="empty" title="No low-stock SKUs" message="All active products currently have more than 5 available units." />
          ) : (
            <DataTable
              caption="Low-stock inventory"
              getRowKey={(r) => r.productId}
              rows={lowStock}
              columns={[
                { key: 'title', header: 'Product', render: (r) => r.title },
                { key: 'sku', header: 'SKU', render: (r) => r.sku },
                { key: 'avail', header: 'Available', render: (r) => <StatusBadge status={r.availableQty <= 0 ? 'rejected' : 'pending'} label={`${r.availableQty} left`} /> },
              ]}
            />
          )}
        </section>
      </div>
    </SellerDashboardLayout>
  )
}
