import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Pin } from 'lucide-react'
import { blogKeys, fetchLandingNews, updatePostPlacement } from '../../api/blogManager.js'
import { LandingNewsPreviewPanel } from '../../components/blog/ArticleHeader.jsx'
import { DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '../../layouts/Dashboard/AdminDashboardLayout.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogLandingNewsPage({ scope = 'blog-manager' }) {
  const isAdmin = scope === 'admin'
  const Layout = isAdmin ? AdminDashboardLayout : BlogManagerDashboardLayout
  const queryClient = useQueryClient()
  const [errorMsg, setErrorMsg] = useState('')
  const [priorityDrafts, setPriorityDrafts] = useState({})

  const query = useQuery({
    queryKey: blogKeys.landingNews(scope),
    queryFn: () => fetchLandingNews({ admin: isAdmin }),
  })

  const placementMutation = useMutation({
    mutationFn: ({ id, payload }) => updatePostPlacement(id, payload, { admin: isAdmin }),
    onSuccess: () => {
      setErrorMsg('')
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
    },
    onError: (err) => {
      setErrorMsg(err.message || 'Could not update placement. Reload and try again.')
    },
  })

  const candidates = query.data?.candidates || []
  const preview = query.data?.preview || { trending: [], latest: [] }

  function toggleFlag(item, field) {
    placementMutation.mutate({
      id: item.id,
      payload: {
        version: item.version,
        [field]: !item[field],
      },
    })
  }

  function stepPriority(item, delta) {
    const nextPriority = Number(item.landingPriority || 0) + delta
    placementMutation.mutate({
      id: item.id,
      payload: {
        version: item.version,
        landingPriority: nextPriority,
      },
    })
  }

  function savePriority(item) {
    const val = priorityDrafts[item.id]
    if (val === undefined) return
    placementMutation.mutate({
      id: item.id,
      payload: {
        version: item.version,
        landingPriority: Number(val),
      },
    })
  }

  return (
    <Layout breadcrumbs={[{ label: 'Landing News Management' }]}>
      <DashboardPageHeader
        title="Landing News Management"
        description="Configure Today's Top News on the Green Hour Energy landing page. Trending is editorially selected; Latest News includes published non-trending articles from the past 7 days."
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {errorMsg}
        </div>
      )}

      {query.isLoading && (
        <DashboardState state="loading" title="Loading landing news" message="Fetching eligible published articles…" />
      )}
      {query.isError && (
        <DashboardState state="error" title="Unable to load landing news" message={query.error?.message} onRetry={() => query.refetch()} />
      )}

      {query.data && (
        <div className="cms-grid-2">
          <div className="space-y-4 min-w-0">
            {candidates.length === 0 ? (
              <DashboardState
                state="empty"
                title="No published articles available"
                message="Publish an article first to configure landing page news visibility, trending status, and priority."
              />
            ) : (
              <div className="cms-card divide-y divide-slate-200/70">
                {candidates.map((item) => {
                  const priorityValue = priorityDrafts[item.id] ?? item.landingPriority
                  return (
                    <div key={item.id} className="py-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                            {item.isPinned && <Pin size={13} className="text-amber-600 shrink-0" aria-label="Pinned" />}
                            <span className="truncate">{item.tickerHeadline || item.title}</span>
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.contentType} · {item.categoryName || 'Uncategorized'} · Published{' '}
                            {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : '—'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="button button-outline text-xs px-2 py-1"
                            disabled={placementMutation.isPending}
                            onClick={() => stepPriority(item, 10)}
                            aria-label={`Move ${item.title} up in priority`}
                            title="Increase priority (+10)"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="button button-outline text-xs px-2 py-1"
                            disabled={placementMutation.isPending}
                            onClick={() => stepPriority(item, -10)}
                            aria-label={`Move ${item.title} down in priority`}
                            title="Decrease priority (-10)"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.showOnLanding}
                            disabled={placementMutation.isPending}
                            onChange={() => toggleFlag(item, 'showOnLanding')}
                          />
                          Show on Landing
                        </label>
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isTrending}
                            disabled={placementMutation.isPending}
                            onChange={() => toggleFlag(item, 'isTrending')}
                          />
                          Trending
                        </label>
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isFeatured}
                            disabled={placementMutation.isPending}
                            onChange={() => toggleFlag(item, 'isFeatured')}
                          />
                          Featured
                        </label>
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isPinned}
                            disabled={placementMutation.isPending}
                            onChange={() => toggleFlag(item, 'isPinned')}
                          />
                          Pinned
                        </label>

                        <div className="inline-flex items-center gap-1.5 ml-auto">
                          <label htmlFor={`prio-${item.id}`} className="text-slate-600">Priority:</label>
                          <input
                            id={`prio-${item.id}`}
                            type="number"
                            value={priorityValue}
                            onChange={(e) =>
                              setPriorityDrafts((d) => ({ ...d, [item.id]: e.target.value }))
                            }
                            className="dash-input w-20 text-xs py-1"
                          />
                          <button
                            type="button"
                            className="button button-outline text-xs px-2 py-1"
                            disabled={placementMutation.isPending || priorityDrafts[item.id] === undefined}
                            onClick={() => savePriority(item)}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <LandingNewsPreviewPanel trending={preview.trending} latest={preview.latest} />
            <div className="cms-card text-xs text-slate-600 space-y-1.5">
              <div className="font-bold text-slate-800">Eligibility Rules</div>
              <p>• Only published, non-deleted articles can appear on the landing page.</p>
              <p>• Trending articles are excluded from Latest News to prevent duplicate headlines.</p>
              <p>• Latest News automatically shows eligible articles published within the last 7 days.</p>
            </div>
          </aside>
        </div>
      )}
    </Layout>
  )
}
