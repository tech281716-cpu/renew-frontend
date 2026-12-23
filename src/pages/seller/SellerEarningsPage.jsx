import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, IndianRupee, Info, Percent, RotateCcw, ShoppingBag, Wallet } from 'lucide-react'
import { fetchSellerEarnings } from '@/api/seller.js'
import { DashboardPageHeader, DashboardState, DataTable, SummaryCard } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'
import { formatINR } from '@/utils/format.js'

export function SellerEarningsPage() {
  const [page, setPage] = useState(1)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const query = useQuery({
    queryKey: ['seller', 'earnings', page, from, to],
    queryFn: () => fetchSellerEarnings({ page, pageSize: 15, from, to }),
  })
  const data = query.data
  const showCommission = Boolean(data?.commissionEnabled || (data?.commissionPaise ?? 0) > 0)
  const items = data?.items || []
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 }

  const columns = [
    { key: 'suborderNo', header: 'Suborder', render: (r) => <span className="font-mono text-xs">{r.suborderNo}</span> },
    { key: 'orderNo', header: 'Order', render: (r) => <span className="font-mono text-xs">{r.orderNo}</span> },
    { key: 'date', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN') },
    { key: 'status', header: 'Fulfilment', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'gross', header: 'Gross', render: (r) => formatINR(r.itemSubtotalPaise) },
    ...(showCommission
      ? [{ key: 'commission', header: 'Commission', render: (r) => formatINR(r.commissionPaise) }]
      : []),
    { key: 'net', header: 'Net Earning', render: (r) => <strong>{formatINR(r.sellerEarningPaise)}</strong> },
    {
      key: 'refund',
      header: 'Refund Adjustment',
      render: (r) =>
        r.refundObligationPaise ? (
          <span className="text-xs">
            {formatINR(r.refundObligationPaise)} ({r.refundObligationStatus})
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ]

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Earnings' }]}>
      <DashboardPageHeader
        title="Earnings & accounting overview"
        description="Authoritative seller suborder accounting, historical commission snapshots, and refund adjustments. Bank payouts are not yet enabled."
      />

      <section className="dash-panel">
        <div className="dash-filter-bar items-end">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>From date</span>
            <input
              type="date"
              className="auth-input text-sm"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                setPage(1)
              }}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>To date</span>
            <input
              type="date"
              className="auth-input text-sm"
              value={to}
              onChange={(e) => {
                setTo(e.target.value)
                setPage(1)
              }}
            />
          </label>
          {(from || to) && (
            <button
              type="button"
              className="button button-outline text-xs"
              onClick={() => {
                setFrom('')
                setTo('')
                setPage(1)
              }}
            >
              Clear dates
            </button>
          )}
        </div>
      </section>

      {query.isPending ? (
        <DashboardState state="loading" title="Loading earnings overview" message="Checking seller order totals and adjustments." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load earnings" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : (
        <>
          <div className="dash-summary-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))' }}>
            <SummaryCard
              label="Paid gross order value"
              value={formatINR(data.paidOrderGrossPaise)}
              icon={IndianRupee}
              note="Active paid suborders"
            />
            <SummaryCard
              label="Effective net earnings"
              value={formatINR(data.effectiveNetEarningsPaise)}
              icon={Wallet}
              note="Calculated accounting balance (not settled)"
            />
            {showCommission && (
              <SummaryCard
                label="Platform commission"
                value={formatINR(data.commissionPaise)}
                icon={Percent}
                note="Historical order snapshots"
              />
            )}
            <SummaryCard
              label="Cancelled order value"
              value={formatINR(data.cancelledOrderPaise || 0)}
              icon={AlertCircle}
              note="Excluded from net earnings"
            />
            <SummaryCard
              label="Confirmed refunds"
              value={formatINR(data.confirmedRefundedPaise || 0)}
              icon={RotateCcw}
              note={`Outstanding obligations: ${formatINR(data.outstandingRefundPaise || 0)}`}
            />
            <SummaryCard label="Total seller suborders" value={data.totalSuborders} icon={ShoppingBag} />
          </div>

          <section className="dash-panel">
            <div className="auth-banner is-info" role="note">
              <Info size={17} aria-hidden="true" />
              <span>{data.note}</span>
            </div>
          </section>

          <section className="dash-panel space-y-4">
            <div className="dash-panel-header">
              <h2>Earnings history</h2>
            </div>
            {items.length === 0 ? (
              <DashboardState
                state="empty"
                title="No seller suborders in range"
                message="Paid and cancelled seller suborder accounting records will appear here."
              />
            ) : (
              <>
                <DataTable caption="Seller earnings history" columns={columns} rows={items} getRowKey={(r) => r.id} />
                <div className="dash-pagination">
                  <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="button button-outline" type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                      Previous
                    </button>
                    <button className="button button-outline" type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </SellerDashboardLayout>
  )
}
