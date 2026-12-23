import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { blogKeys, fetchBlogPost, fetchBlogPostHistory } from '../../api/blogManager.js'
import { DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '../../layouts/Dashboard/AdminDashboardLayout.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogPostHistoryPage({ scope = 'blog-manager' }) {
  const { id } = useParams()
  const isAdmin = scope === 'admin'
  const Layout = isAdmin ? AdminDashboardLayout : BlogManagerDashboardLayout

  const postQuery = useQuery({
    queryKey: blogKeys.post(scope, id),
    queryFn: () => fetchBlogPost(id, { admin: isAdmin }),
  })

  const historyQuery = useQuery({
    queryKey: blogKeys.history(scope, id),
    queryFn: () => fetchBlogPostHistory(id, { admin: isAdmin }),
  })

  const post = postQuery.data
  const history = historyQuery.data

  return (
    <Layout
      breadcrumbs={[
        { label: 'Articles', to: isAdmin ? '/admin/blog/posts' : '/blog-manager/posts' },
        { label: 'Revision & Activity History' },
      ]}
    >
      <DashboardPageHeader
        title={`Revision & Activity History${post?.draftRevision?.title ? `: ${post.draftRevision.title}` : ''}`}
        description="Immutable revision snapshots and append-only editorial audit trail."
        action={
          <Link
            to={isAdmin ? '/admin/blog/posts' : `/blog-manager/posts/${id}/edit`}
            className="button button-outline text-xs inline-flex items-center gap-1"
          >
            <ArrowLeft size={14} aria-hidden="true" /> {isAdmin ? 'Back to Articles' : 'Back to Editor'}
          </Link>
        }
      />

      {historyQuery.isLoading && (
        <DashboardState state="loading" title="Loading history" message="Fetching revisions and audit events…" />
      )}
      {historyQuery.isError && (
        <DashboardState
          state="error"
          title="Unable to load history"
          message={historyQuery.error?.message || 'Error loading history.'}
          onRetry={() => historyQuery.refetch()}
        />
      )}

      {history && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="cms-card space-y-3">
            <h2 className="text-base font-bold text-slate-900">Revisions ({history.revisions?.length || 0})</h2>
            <div className="divide-y divide-slate-200/70">
              {(history.revisions || []).map((rev) => {
                const isLive = post?.publishedRevisionId === rev.id
                return (
                  <div key={rev.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        Revision #{rev.revisionNumber}: {rev.title}
                        {isLive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-900">
                            <CheckCircle2 size={11} aria-hidden="true" /> Current Live
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {rev.createdByName || 'Staff'} · {rev.wordCount} words · {rev.isPublishedSnapshot ? 'Immutable published snapshot' : 'Working draft'}
                      </div>
                    </div>
                    <span className="text-slate-500">{new Date(rev.createdAt).toLocaleString()}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="cms-card space-y-3">
            <h2 className="text-base font-bold text-slate-900">Editorial Events ({history.events?.length || 0})</h2>
            <div className="divide-y divide-slate-200/70">
              {(history.events || []).map((ev) => (
                <div key={ev.id} className="py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {ev.eventType.replace(/_/g, ' ')}
                    </div>
                    <div className="text-slate-500">
                      {ev.actorName || 'Staff'} ({ev.actorRole})
                      {ev.previousStatus || ev.newStatus
                        ? ` · ${ev.previousStatus || 'none'} → ${ev.newStatus || 'none'}`
                        : ''}
                    </div>
                  </div>
                  <span className="text-slate-500">{new Date(ev.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </Layout>
  )
}
