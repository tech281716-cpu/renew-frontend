import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAdminAuditLogs } from '@/api/admin.js'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminAuditPage() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const query = useQuery({
    queryKey: ['admin', 'audit', page, action],
    queryFn: () => fetchAdminAuditLogs({ page, pageSize: 15, action }),
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Audit logs' }]}>
      <DashboardPageHeader
        title="Audit logs"
        description="Immutable, redacted record of authentication, administrative, and security events."
      />

      <section className="dash-panel">
        <input
          className="auth-input"
          style={{ maxWidth: 280 }}
          type="search"
          placeholder="Filter by action (e.g. admin.)"
          value={action}
          onChange={(e) => { setAction(e.target.value); setPage(1) }}
          aria-label="Filter audit logs by action"
        />

        {query.isPending ? (
          <DashboardState state="loading" title="Loading audit logs" message="Fetching redacted audit entries." />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No audit logs matched" message="Try clearing the action filter." />
        ) : (
          <>
            <DataTable
              caption="Platform audit logs"
              getRowKey={(r) => r.id}
              rows={items}
              columns={[
                { key: 'action', header: 'Action', render: (r) => r.action },
                { key: 'actor', header: 'Actor', render: (r) => r.actorEmail || (r.actorId ? `User #${r.actorId}` : 'System') },
                { key: 'target', header: 'Target', render: (r) => `${r.entityType}:${r.entityId}` },
                { key: 'meta', header: 'Summary', render: (r) => (r.redactedMetadata ? JSON.stringify(r.redactedMetadata) : '—') },
                { key: 'time', header: 'Timestamp', render: (r) => new Date(r.createdAt).toLocaleString('en-IN') },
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
