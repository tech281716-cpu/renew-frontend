import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, FileEdit, History, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  archiveBlogPost,
  blogKeys,
  deleteBlogPost,
  fetchBlogCategories,
  fetchBlogPosts,
  getProtectedMediaUrl,
  publishBlogPost,
  restoreBlogPost,
  unpublishBlogPost,
} from '../../api/blogManager.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '../../components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '../../layouts/Dashboard/AdminDashboardLayout.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

const STATUS_BADGE = {
  draft: 'bg-amber-100 text-amber-900',
  published: 'bg-emerald-100 text-emerald-900',
  unpublished: 'bg-slate-200 text-slate-800',
  archived: 'bg-purple-100 text-purple-900',
  deleted: 'bg-red-100 text-red-900',
}

export function BlogPostsListPage({
  scope = 'blog-manager',
  presetStatus = '',
  presetContentType = '',
  presetTrending = undefined,
  pageTitle = 'All Articles',
  pageDescription = 'Search, filter, preview, publish, and manage editorial articles.',
}) {
  const isAdmin = scope === 'admin'
  const Layout = isAdmin ? AdminDashboardLayout : BlogManagerDashboardLayout
  const routeBase = isAdmin ? '/admin/blog/posts' : '/blog-manager/posts'
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(presetStatus)
  const [contentType, setContentType] = useState(presetContentType)
  const [categoryId, setCategoryId] = useState('')
  const [isTrending, setIsTrending] = useState(presetTrending === undefined ? '' : String(presetTrending))
  const [showOnLanding, setShowOnLanding] = useState('')
  const [confirmAction, setConfirmAction] = useState(null)
  const [actionError, setActionError] = useState('')

  const filters = {
    page,
    pageSize: 15,
    q: q.trim(),
    status,
    contentType,
    categoryId: categoryId || undefined,
    isTrending: isTrending === '' ? undefined : isTrending === 'true',
    showOnLanding: showOnLanding === '' ? undefined : showOnLanding === 'true',
  }

  const postsQuery = useQuery({
    queryKey: blogKeys.posts(scope, filters),
    queryFn: () => fetchBlogPosts(filters, { admin: isAdmin }),
  })

  const categoriesQuery = useQuery({
    queryKey: blogKeys.categories(scope),
    queryFn: () => fetchBlogCategories({ admin: isAdmin }),
  })

  const lifecycleMutation = useMutation({
    mutationFn: async ({ type, post }) => {
      const payload = { version: post.version }
      if (type === 'publish') return publishBlogPost(post.id, payload, { admin: isAdmin })
      if (type === 'unpublish') return unpublishBlogPost(post.id, payload, { admin: isAdmin })
      if (type === 'archive') return archiveBlogPost(post.id, payload, { admin: isAdmin })
      if (type === 'delete') return deleteBlogPost(post.id, payload, { admin: isAdmin })
      if (type === 'restore') return restoreBlogPost(post.id, payload, { admin: isAdmin })
      throw new Error('Unsupported action')
    },
    onSuccess: () => {
      setActionError('')
      setConfirmAction(null)
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
    },
    onError: (err) => {
      setActionError(err.message || 'Action failed.')
      setConfirmAction(null)
    },
  })

  const items = postsQuery.data?.items || []
  const total = postsQuery.data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / 15))

  const columns = [
    {
      key: 'article',
      header: 'Article',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          {row.featuredImageId ? (
            <img
              src={getProtectedMediaUrl(row.featuredImageId, { admin: isAdmin })}
              alt={row.title}
              className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
              loading="lazy"
            />
          ) : (
            <div className="w-12 h-10 rounded-lg bg-slate-100 border border-slate-200 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate max-w-[260px]">{row.title}</div>
            <div className="text-xs text-slate-500 truncate">/{row.slug} · {row.authorDisplayName || row.authorName}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type & Category',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold uppercase text-slate-700">{row.contentType}</div>
          <div className="text-slate-500">{row.categoryName || 'Uncategorized'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="space-y-1">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_BADGE[row.status] || 'bg-slate-100'}`}>
            {row.status}
          </span>
          {row.hasUnpublishedChanges && (
            <div className="text-[11px] font-medium text-amber-800">Unpublished draft update</div>
          )}
        </div>
      ),
    },
    {
      key: 'placement',
      header: 'Placement',
      render: (row) => (
        <div className="flex flex-wrap gap-1 text-[11px]">
          {row.showOnLanding && <span className="rounded bg-teal-100 px-1.5 py-0.5 text-teal-900 font-medium">Landing</span>}
          {row.isTrending && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900 font-medium">Trending</span>}
          {row.isFeatured && <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-indigo-900 font-medium">Featured</span>}
          {!row.showOnLanding && !row.isTrending && !row.isFeatured && <span className="text-slate-400">—</span>}
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Dates',
      render: (row) => (
        <div className="text-xs text-slate-600 whitespace-nowrap">
          <div>{row.publishedAt ? `Pub: ${new Date(row.publishedAt).toLocaleDateString()}` : 'Not published'}</div>
          <div className="text-slate-400">Upd: {new Date(row.updatedAt).toLocaleDateString()}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {!isAdmin && row.status !== 'deleted' && (
            <Link to={`/blog-manager/posts/${row.id}/edit`} className="button button-outline text-xs px-2 py-1" title="Edit">
              <FileEdit size={13} aria-hidden="true" /> Edit
            </Link>
          )}
          {row.status !== 'deleted' && (
            <Link to={`${routeBase}/${row.id}/preview`} className="button button-outline text-xs px-2 py-1" title="Preview">
              <Eye size={13} aria-hidden="true" /> Preview
            </Link>
          )}
          <Link to={`${routeBase}/${row.id}/history`} className="button button-outline text-xs px-2 py-1" title="History">
            <History size={13} aria-hidden="true" /> History
          </Link>
          {(row.status === 'draft' || row.status === 'unpublished') && (
            <button
              type="button"
              className="button button-navy text-xs px-2 py-1"
              onClick={() => setConfirmAction({ type: 'publish', post: row })}
            >
              Publish
            </button>
          )}
          {row.status === 'published' && (
            <button
              type="button"
              className="button button-outline text-xs px-2 py-1"
              onClick={() => setConfirmAction({ type: 'unpublish', post: row })}
            >
              Unpublish
            </button>
          )}
          {row.status !== 'archived' && row.status !== 'deleted' && (
            <button
              type="button"
              className="button button-outline text-xs px-2 py-1"
              onClick={() => setConfirmAction({ type: 'archive', post: row })}
            >
              Archive
            </button>
          )}
          {row.status !== 'deleted' ? (
            <button
              type="button"
              className="button button-outline text-xs px-2 py-1 text-red-700 border-red-200"
              onClick={() => setConfirmAction({ type: 'delete', post: row })}
            >
              <Trash2 size={13} aria-hidden="true" /> Delete
            </button>
          ) : (
            <button
              type="button"
              className="button button-amber text-xs px-2 py-1"
              onClick={() => setConfirmAction({ type: 'restore', post: row })}
            >
              <RotateCcw size={13} aria-hidden="true" /> Restore
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <Layout breadcrumbs={[{ label: pageTitle }]}>
      <DashboardPageHeader
        title={pageTitle}
        description={pageDescription}
        action={
          !isAdmin ? (
            <Link to="/blog-manager/posts/new" className="button button-amber inline-flex items-center gap-1.5">
              <Plus size={16} aria-hidden="true" /> Create Article
            </Link>
          ) : null
        }
      />

      {actionError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {actionError}
        </div>
      )}

      <div className="cms-card mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative flex items-center">
          <Search size={15} className="absolute left-3 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search title, summary, or slug…"
            className="dash-input w-full pl-9 text-sm"
            aria-label="Search articles"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="dash-input text-sm"
          aria-label="Filter by status"
        >
          <option value="">All active statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="unpublished">Unpublished</option>
          <option value="archived">Archived</option>
          <option value="deleted">Deleted</option>
        </select>
        <select
          value={contentType}
          onChange={(e) => {
            setContentType(e.target.value)
            setPage(1)
          }}
          className="dash-input text-sm"
          aria-label="Filter by content type"
        >
          <option value="">All types</option>
          <option value="news">News</option>
          <option value="blog">Blog</option>
          <option value="announcement">Announcement</option>
        </select>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value)
            setPage(1)
          }}
          className="dash-input text-sm"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {(categoriesQuery.data || []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={isTrending}
            onChange={(e) => {
              setIsTrending(e.target.value)
              setPage(1)
            }}
            className="dash-input text-sm w-1/2"
            aria-label="Filter by trending"
          >
            <option value="">Trending: All</option>
            <option value="true">Trending</option>
            <option value="false">Non-trending</option>
          </select>
          <select
            value={showOnLanding}
            onChange={(e) => {
              setShowOnLanding(e.target.value)
              setPage(1)
            }}
            className="dash-input text-sm w-1/2"
            aria-label="Filter by landing visibility"
          >
            <option value="">Landing: All</option>
            <option value="true">On landing</option>
            <option value="false">Hidden</option>
          </select>
        </div>
      </div>

      {postsQuery.isLoading && (
        <DashboardState state="loading" title="Loading articles" message="Fetching articles from CMS…" />
      )}
      {postsQuery.isError && (
        <DashboardState
          state="error"
          title="Could not load articles"
          message={postsQuery.error?.message || 'Try again shortly.'}
          onRetry={() => postsQuery.refetch()}
        />
      )}
      {!postsQuery.isLoading && !postsQuery.isError && items.length === 0 && (
        <DashboardState
          state="empty"
          title="No matching articles"
          message="No articles match your current search or filter criteria."
          actionLabel={!isAdmin ? 'Create Article' : undefined}
          actionTo={!isAdmin ? '/blog-manager/posts/new' : undefined}
        />
      )}

      {!postsQuery.isLoading && items.length > 0 && (
        <div className="cms-card space-y-4">
          <DataTable caption={pageTitle} columns={columns} rows={items} getRowKey={(r) => r.id} />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200/70">
            <span>Showing page {page} of {totalPages} ({total} total)</span>
            <div className="flex gap-2">
              <button
                type="button"
                className="button button-outline text-xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="button button-outline text-xs"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={confirmAction?.type === 'delete' || confirmAction?.type === 'archive' || confirmAction?.type === 'unpublish' ? 'danger' : 'default'}
        title={
          confirmAction?.type === 'publish'
            ? 'Publish article?'
            : confirmAction?.type === 'unpublish'
              ? 'Unpublish article?'
              : confirmAction?.type === 'archive'
                ? 'Archive article?'
                : confirmAction?.type === 'restore'
                  ? 'Restore article to draft?'
                  : 'Move article to deleted?'
        }
        description={
          confirmAction?.type === 'restore'
            ? `"${confirmAction?.post?.title}" will be restored as a private draft (not automatically published).`
            : `Confirm ${confirmAction?.type} action for "${confirmAction?.post?.title}".`
        }
        confirmLabel={confirmAction ? `Confirm ${confirmAction.type}` : 'Confirm'}
        busy={lifecycleMutation.isPending}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => lifecycleMutation.mutate(confirmAction)}
      />
    </Layout>
  )
}
