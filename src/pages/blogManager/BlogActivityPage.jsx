import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { blogKeys, fetchBlogActivity } from '../../api/blogManager.js'
import { DashboardPageHeader, DashboardState, DataTable } from '../../components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '../../layouts/Dashboard/AdminDashboardLayout.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogActivityPage({ scope = 'blog-manager' }) {
  const isAdmin = scope === 'admin'
  const Layout = isAdmin ? AdminDashboardLayout : BlogManagerDashboardLayout
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: blogKeys.activity(scope, { page, pageSize: 25 }),
    queryFn: () => fetchBlogActivity({ page, pageSize: 25 }, { admin: isAdmin }),
  })

  const items = query.data?.items || []
  const total = query.data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / 25))

  const columns = [
    {
      key: 'time',
      header: 'Timestamp',
      render: (r) => <span className="text-xs text-slate-600 whitespace-nowrap">{new Date(r.createdAt).toLocaleString()}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-900">{r.actorName || 'Staff'}</div>
          <div className="text-slate-500">{r.actorRole}</div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => <span className="text-xs font-semibold text-teal-800">{r.eventType.replace(/_/g, ' ')}</span>,
    },
    {
      key: 'article',
      header: 'Article',
      render: (r) =>
        r.postId ? (
          <Link
            to={isAdmin ? `/admin/blog/posts/${r.postId}/history` : `/blog-manager/posts/${r.postId}/edit`}
            className="text-xs font-medium text-teal-700 hover:underline"
          >
            /{r.postSlug || r.postId}
          </Link>
        ) : (
          '—'
        ),
    },
    {
      key: 'transition',
      header: 'Status Transition',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.previousStatus || 'none'} → {r.newStatus || 'none'}
        </span>
      ),
    },
  ]

  return (
    <Layout breadcrumbs={[{ label: 'Editorial Activity' }]}>
      <DashboardPageHeader
        title="Editorial Activity History"
        description="Append-only audit trail of article creation, edits, publishing, and landing placement changes."
      />

      {query.isLoading && <DashboardState state="loading" title="Loading activity" message="Fetching editorial audit trail…" />}
      {query.isError && (
        <DashboardState state="error" title="Error loading activity" message={query.error?.message} onRetry={() => query.refetch()} />
      )}
      {!query.isLoading && items.length === 0 && (
        <DashboardState state="empty" title="No activity recorded" message="Editorial actions will appear here once articles are created or updated." />
      )}

      {items.length > 0 && (
        <div className="cms-card space-y-4">
          <DataTable caption="Editorial Activity" columns={columns} rows={items} getRowKey={(r) => r.id} />
          <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-200/70">
            <span>Page {page} of {totalPages} ({total} events)</span>
            <div className="flex gap-2">
              <button type="button" className="button button-outline text-xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button type="button" className="button button-outline text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
