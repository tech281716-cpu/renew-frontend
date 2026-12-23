import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  Package,
  Percent,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  fetchAdminDashboardSummary,
  fetchAdminOrdersByStatus,
  fetchAdminPendingActions,
  fetchAdminRecentActivity,
  fetchAdminSalesSeries,
  fetchAdminTopCategories,
  fetchAdminTopSellers,
} from '@/api/admin.js'
import { DashboardPageHeader, DashboardState, DataTable, SummaryCard } from '@/components/shared/DashboardPrimitives.jsx'
import { RangeSelector, SummarySkeletonGrid, WidgetSkeleton } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

const SalesLineChart = lazy(() =>
  import('@/components/charts/DashboardCharts.jsx').then((m) => ({ default: m.SalesLineChart })),
)
const StatusDonutChart = lazy(() =>
  import('@/components/charts/DashboardCharts.jsx').then((m) => ({ default: m.StatusDonutChart })),
)
const RankedBarChart = lazy(() =>
  import('@/components/charts/DashboardCharts.jsx').then((m) => ({ default: m.RankedBarChart })),
)

export function AdminDashboardPage() {
  const [range, setRange] = useState('30d')

  const summaryQ = useQuery({
    queryKey: ['admin', 'dashboard', 'summary', range],
    queryFn: () => fetchAdminDashboardSummary(range),
  })
  const seriesQ = useQuery({
    queryKey: ['admin', 'dashboard', 'sales-series', range],
    queryFn: () => fetchAdminSalesSeries(range),
  })
  const statusQ = useQuery({
    queryKey: ['admin', 'dashboard', 'orders-by-status', range],
    queryFn: () => fetchAdminOrdersByStatus(range),
  })
  const sellersQ = useQuery({
    queryKey: ['admin', 'dashboard', 'top-sellers', range],
    queryFn: () => fetchAdminTopSellers(range, 6),
  })
  const categoriesQ = useQuery({
    queryKey: ['admin', 'dashboard', 'top-categories', range],
    queryFn: () => fetchAdminTopCategories(range, 6),
  })
  const pendingQ = useQuery({
    queryKey: ['admin', 'dashboard', 'pending-actions'],
    queryFn: fetchAdminPendingActions,
  })
  const activityQ = useQuery({
    queryKey: ['admin', 'dashboard', 'recent-activity'],
    queryFn: () => fetchAdminRecentActivity(10),
  })

  const s = summaryQ.data || {}
  const series = seriesQ.data?.series || []
  const statusData = statusQ.data?.ordersByPaymentState || []
  const topSellers = sellersQ.data?.sellers || []
  const topCategories = categoriesQ.data?.categories || []
  const pending = pendingQ.data || {}
  const activity = activityQ.data?.items || []

  const pendingItems = [
    { key: 'kyc', label: 'Seller KYC reviews', count: Number(pending.pendingKyc || 0), available: true, to: '/admin/sellers' },
    {
      key: 'products',
      label: 'Product moderation',
      count: Number(pending.pendingProductModeration || 0),
      available: true,
      to: '/admin/products',
    },
    {
      key: 'categories',
      label: 'Category requests',
      count: Number(pending.pendingCategoryRequests || 0),
      available: true,
      to: '/admin/category-requests',
    },
    {
      key: 'exceptions',
      label: 'Open payment exceptions',
      count: pending.openPaymentExceptions,
      available: pending.openPaymentExceptions !== null && pending.openPaymentExceptions !== undefined,
      to: '/admin/payments',
    },
    {
      key: 'overdue',
      label: 'Overdue unaccepted sub-orders',
      count: Number(pending.overdueUnacceptedSuborders || 0),
      available: true,
      to: '/admin/orders',
    },
    {
      key: 'refunds',
      label: 'Pending refund obligations',
      count: pending.pendingRefundObligations,
      available: pending.pendingRefundObligations !== null && pending.pendingRefundObligations !== undefined,
      to: '/admin/orders',
    },
  ]

  const financialAvailable = s.financialMetricsAvailable !== false

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Overview' }]}>
      <DashboardPageHeader
        title="Platform overview"
        description="Authoritative marketplace metrics, paid-only GMV, and operational queues."
        action={<RangeSelector value={range} onChange={setRange} label="Admin metrics date range" />}
      />

      {summaryQ.isPending ? (
        <SummarySkeletonGrid count={6} />
      ) : summaryQ.isError ? (
        <DashboardState
          state="error"
          title="Could not load summary metrics"
          message={summaryQ.error?.message || 'Unable to fetch platform summary.'}
          onRetry={() => summaryQ.refetch()}
        />
      ) : (
        <div className="dash-summary-grid">
          <SummaryCard
            label="Paid GMV"
            value={financialAvailable ? formatINR(s.gmvPaise ?? 0) : 'Unavailable'}
            icon={IndianRupee}
            note={financialAvailable ? `Last ${s.days || 30} days (IST)` : 'Requires refund-obligation schema (011)'}
            to="/admin/orders"
          />
          <SummaryCard label="Paid orders" value={s.ordersCount ?? 0} icon={ShoppingBag} note="Verified captured orders" to="/admin/orders" />
          <SummaryCard
            label="Commission earned"
            value={financialAvailable ? formatINR(s.commissionEarnedPaise ?? 0) : 'Unavailable'}
            icon={Percent}
            note={financialAvailable ? 'From stored order snapshots' : 'Requires refund-obligation schema (011)'}
            to="/admin/orders"
          />
          <SummaryCard label="Active sellers" value={s.activeSellers ?? 0} icon={Store} note="KYC approved & active" to="/admin/sellers" />
          <SummaryCard label="Active customers" value={s.activeCustomers ?? 0} icon={Users} note="Active buyer accounts" to="/admin/users" />
          <SummaryCard label="Live products" value={s.productsLive ?? 0} icon={Package} note="Approved & published" to="/admin/products" />
        </div>
      )}

      <div className="dash-grid-2">
        <section className="dash-panel" aria-labelledby="admin-sales-heading">
          <div className="dash-panel-header">
            <h2 id="admin-sales-heading">Paid GMV & commission by day (IST)</h2>
          </div>
          {seriesQ.isPending ? (
            <WidgetSkeleton label="Loading sales chart" />
          ) : seriesQ.isError ? (
            <DashboardState state="error" title="Sales series unavailable" message={seriesQ.error?.message} onRetry={() => seriesQ.refetch()} />
          ) : seriesQ.data?.available === false ? (
            <DashboardState state="empty" title="Sales series unavailable" message={seriesQ.data?.unavailableReason || 'Requires refund-obligation schema.'} />
          ) : series.length === 0 ? (
            <DashboardState state="empty" title="No sales data yet" message="Paid orders will appear on the daily chart." />
          ) : (
            <Suspense fallback={<WidgetSkeleton label="Rendering sales chart" />}>
              <SalesLineChart
                data={series}
                primaryKey="gmvPaise"
                primaryLabel="GMV"
                secondaryKey="commissionPaise"
                secondaryLabel="Commission"
              />
            </Suspense>
          )}
        </section>

        <section className="dash-panel" aria-labelledby="admin-status-heading">
          <div className="dash-panel-header">
            <h2 id="admin-status-heading">Orders by payment state</h2>
          </div>
          {statusQ.isPending ? (
            <WidgetSkeleton label="Loading orders by status" />
          ) : statusQ.isError ? (
            <DashboardState state="error" title="Status breakdown unavailable" message={statusQ.error?.message} onRetry={() => statusQ.refetch()} />
          ) : statusData.length === 0 ? (
            <DashboardState state="empty" title="No orders in this range" message="Orders placed in this window will appear here." />
          ) : (
            <Suspense fallback={<WidgetSkeleton label="Rendering status chart" />}>
              <StatusDonutChart data={statusData} />
            </Suspense>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className="dash-panel" aria-labelledby="admin-top-sellers-heading">
          <div className="dash-panel-header">
            <h2 id="admin-top-sellers-heading">Top sellers by GMV</h2>
            <Link className="auth-home-link" to="/admin/sellers">All sellers</Link>
          </div>
          {sellersQ.isPending ? (
            <WidgetSkeleton label="Loading top sellers" />
          ) : sellersQ.isError ? (
            <DashboardState state="error" title="Top sellers unavailable" message={sellersQ.error?.message} onRetry={() => sellersQ.refetch()} />
          ) : sellersQ.data?.available === false ? (
            <DashboardState state="empty" title="Top sellers unavailable" message={sellersQ.data?.unavailableReason || 'Requires refund-obligation schema.'} />
          ) : topSellers.length === 0 ? (
            <DashboardState state="empty" title="No seller sales in range" message="Paid seller sub-orders will rank here." />
          ) : (
            <Suspense fallback={<WidgetSkeleton label="Rendering top sellers chart" />}>
              <RankedBarChart data={topSellers} nameKey="storeName" valueKey="gmvPaise" valueLabel="GMV" fill="#101820" />
            </Suspense>
          )}
        </section>

        <section className="dash-panel" aria-labelledby="admin-top-categories-heading">
          <div className="dash-panel-header">
            <h2 id="admin-top-categories-heading">Top categories by revenue</h2>
            <Link className="auth-home-link" to="/admin/categories">Categories</Link>
          </div>
          {categoriesQ.isPending ? (
            <WidgetSkeleton label="Loading top categories" />
          ) : categoriesQ.isError ? (
            <DashboardState state="error" title="Top categories unavailable" message={categoriesQ.error?.message} onRetry={() => categoriesQ.refetch()} />
          ) : categoriesQ.data?.available === false ? (
            <DashboardState state="empty" title="Top categories unavailable" message={categoriesQ.data?.unavailableReason || 'Requires refund-obligation schema.'} />
          ) : topCategories.length === 0 ? (
            <DashboardState state="empty" title="No category sales in range" message="Paid category revenue will rank here." />
          ) : (
            <Suspense fallback={<WidgetSkeleton label="Rendering top categories chart" />}>
              <RankedBarChart data={topCategories} nameKey="categoryName" valueKey="revenuePaise" valueLabel="Revenue" fill="#ECA72C" />
            </Suspense>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className="dash-panel" aria-labelledby="admin-pending-heading">
          <div className="dash-panel-header">
            <h2 id="admin-pending-heading">Pending actions queue</h2>
          </div>
          {pendingQ.isPending ? (
            <WidgetSkeleton height={180} label="Loading pending actions" />
          ) : pendingQ.isError ? (
            <DashboardState state="error" title="Pending queue unavailable" message={pendingQ.error?.message} onRetry={() => pendingQ.refetch()} />
          ) : (
            <ul className="dash-action-list">
              {pendingItems.map((item) => (
                <li key={item.key}>
                  <Link className="dash-action-row" to={item.to}>
                    <span className="dash-action-label">
                      {item.available && item.count > 0 && <AlertTriangle size={15} className="dash-warn-icon" aria-hidden="true" />}
                      <span>{item.label}</span>
                    </span>
                    <span className="dash-action-right">
                      {item.available ? (
                        <StatusBadge status={item.count > 0 ? 'pending' : 'approved'} label={String(item.count)} />
                      ) : (
                        <StatusBadge status="neutral" label="Unavailable" />
                      )}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dash-panel" aria-labelledby="admin-activity-heading">
          <div className="dash-panel-header">
            <h2 id="admin-activity-heading">Recent platform activity</h2>
            <Link className="auth-home-link" to="/admin/audit">Audit logs</Link>
          </div>
          {activityQ.isPending ? (
            <WidgetSkeleton height={180} label="Loading recent activity" />
          ) : activityQ.isError ? (
            <DashboardState state="error" title="Activity log unavailable" message={activityQ.error?.message} onRetry={() => activityQ.refetch()} />
          ) : activity.length === 0 ? (
            <DashboardState state="empty" title="No audit activity yet" message="Security and administrative events will appear here." />
          ) : (
            <DataTable
              caption="Recent platform activity"
              getRowKey={(r, idx) => `${r.action}-${r.createdAt}-${idx}`}
              rows={activity}
              columns={[
                { key: 'action', header: 'Action', render: (r) => r.action.replace(/_/g, ' ') },
                { key: 'entity', header: 'Entity', render: (r) => r.entityType },
                { key: 'role', header: 'Actor', render: (r) => <StatusBadge status="neutral" label={r.actorRole} /> },
                { key: 'time', header: 'Time', render: (r) => new Date(r.createdAt).toLocaleString('en-IN') },
              ]}
            />
          )}
        </section>
      </div>
    </AdminDashboardLayout>
  )
}
