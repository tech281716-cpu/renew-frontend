import { useQuery } from '@tanstack/react-query'
import {
  Archive,
  Clock,
  FileCheck,
  FileEdit,
  FileText,
  Flame,
  Globe,
  Plus,
  Star,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { blogKeys, fetchBlogManagerDashboard } from '../../api/blogManager.js'
import { LandingNewsPreviewPanel } from '../../components/blog/ArticleHeader.jsx'
import { DashboardPageHeader, DashboardState, SummaryCard } from '../../components/shared/DashboardPrimitives.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogManagerDashboardPage() {
  const query = useQuery({
    queryKey: blogKeys.dashboard(),
    queryFn: fetchBlogManagerDashboard,
  })

  const data = query.data
  const stats = data?.stats

  return (
    <BlogManagerDashboardLayout breadcrumbs={[{ label: 'Overview' }]}>
      <DashboardPageHeader
        title="Editorial & News Overview"
        description="Manage Green Hour Energy news, blog articles, media assets, and landing news placement."
        action={
          <Link to="/blog-manager/posts/new" className="button button-amber inline-flex items-center gap-1.5">
            <Plus size={16} aria-hidden="true" /> Create Article
          </Link>
        }
      />

      {query.isLoading && (
        <DashboardState state="loading" title="Loading editorial workspace" message="Fetching live CMS statistics and activity…" />
      )}

      {query.isError && (
        <DashboardState
          state="error"
          title="Unable to load dashboard"
          message={query.error?.message || 'An unexpected error occurred.'}
          onRetry={() => query.refetch()}
        />
      )}

      {data && stats && (
        <div className="space-y-6">
          <div className="cms-kpi-grid">
            <SummaryCard label="Total Articles" value={stats.totalArticles} icon={FileText} to="/blog-manager/posts" />
            <SummaryCard label="Published" value={stats.publishedArticles} icon={FileCheck} to="/blog-manager/published" />
            <SummaryCard label="Drafts" value={stats.draftArticles} icon={FileEdit} to="/blog-manager/drafts" />
            <SummaryCard label="Unpublished" value={stats.unpublishedArticles} icon={Clock} to="/blog-manager/posts?status=unpublished" />
            <SummaryCard label="Archived" value={stats.archivedArticles} icon={Archive} to="/blog-manager/posts?status=archived" />
            <SummaryCard label="Trending" value={stats.trendingArticles} icon={Flame} to="/blog-manager/trending" />
            <SummaryCard label="Featured" value={stats.featuredArticles} icon={Star} to="/blog-manager/landing-news" />
            <SummaryCard label="On Landing" value={stats.landingArticles} icon={Globe} to="/blog-manager/landing-news" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-5">
              <section className="cms-card space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">Recently Updated Articles</h2>
                  <Link to="/blog-manager/posts" className="text-xs font-semibold text-teal-700 hover:underline">
                    View all
                  </Link>
                </div>
                {data.recentlyUpdated?.length ? (
                  <div className="divide-y divide-slate-200/70">
                    {data.recentlyUpdated.map((item) => (
                      <div key={item.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/blog-manager/posts/${item.id}/edit`}
                            className="font-semibold text-sm text-slate-900 hover:text-teal-700 block truncate"
                          >
                            {item.title}
                          </Link>
                          <div className="text-xs text-slate-500">
                            {item.contentType} · {item.categoryName || 'Uncategorized'} · Updated{' '}
                            {new Date(item.updatedAt).toLocaleString()}
                          </div>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No articles created yet. Use Create Article to write your first draft.</p>
                )}
              </section>

              <section className="cms-card space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">Recent Editorial Activity</h2>
                  <Link to="/blog-manager/activity" className="text-xs font-semibold text-teal-700 hover:underline">
                    Full activity log
                  </Link>
                </div>
                {data.recentActivity?.length ? (
                  <ul className="divide-y divide-slate-200/70 text-xs">
                    {data.recentActivity.map((ev) => (
                      <li key={ev.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-800">{ev.actorName || 'Staff'}</span>{' '}
                          <span className="text-slate-600">{ev.eventType.replace(/_/g, ' ')}</span>{' '}
                          {ev.postSlug && (
                            <Link to={`/blog-manager/posts/${ev.postId}/edit`} className="text-teal-700 font-medium hover:underline">
                              /{ev.postSlug}
                            </Link>
                          )}
                        </div>
                        <span className="text-slate-500">{new Date(ev.createdAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">No editorial events recorded yet.</p>
                )}
              </section>
            </div>

            <div className="space-y-4">
              <LandingNewsPreviewPanel
                trending={data.landingPreview?.trending || []}
                latest={data.landingPreview?.latest || []}
              />
              <Link to="/blog-manager/landing-news" className="button button-outline w-full text-center block">
                Manage Landing News Placement
              </Link>
            </div>
          </div>
        </div>
      )}
    </BlogManagerDashboardLayout>
  )
}
