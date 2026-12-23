import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ExternalLink, Eye, Globe, History, ImagePlus, RefreshCw, Save, Send } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  blogKeys,
  createBlogPost,
  fetchBlogCategories,
  fetchBlogPost,
  getProtectedMediaUrl,
  publishBlogPost,
  unpublishBlogPost,
  updateBlogPost,
} from '../../api/blogManager.js'
import { BlogRichTextEditor } from '../../components/blog/BlogRichTextEditor.jsx'
import { MediaPickerModal } from '../../components/blog/MediaPickerModal.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph', content: [] }] }

function toSlugSuggestion(title) {
  return String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
}

function countWordsInDoc(node) {
  if (!node || typeof node !== 'object') return 0
  if (node.type === 'text') {
    const t = String(node.text || '').trim()
    return t ? t.split(/\s+/).filter(Boolean).length : 0
  }
  if (!Array.isArray(node.content)) return 0
  return node.content.reduce((sum, child) => sum + countWordsInDoc(child), 0)
}

export function BlogPostEditorPage() {
  const { id } = useParams()
  const isCreate = !id
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const postQuery = useQuery({
    queryKey: blogKeys.post('blog-manager', id),
    queryFn: () => fetchBlogPost(id),
    enabled: !isCreate,
  })

  const categoriesQuery = useQuery({
    queryKey: blogKeys.categories('blog-manager'),
    queryFn: () => fetchBlogCategories(),
  })

  const EMPTY_FORM = {
    title: '',
    slug: '',
    contentType: 'news',
    tickerHeadline: '',
    summary: '',
    structuredContent: EMPTY_DOC,
    categoryId: '',
    authorDisplayName: 'Green Hour Energy Editorial',
    featuredImageId: null,
    featuredImageAlt: '',
    tagsInput: '',
    sourceName: '',
    sourceUrl: '',
    metaTitle: '',
    metaDescription: '',
  }

  const post = postQuery.data
  const activePostKey = post?.id ?? 'new'

  const baseForm = post
    ? (() => {
        const rev = post.draftRevision || post.publishedRevision
        return {
          title: rev?.title || '',
          slug: post.slug || '',
          contentType: post.contentType || 'news',
          tickerHeadline: rev?.tickerHeadline || '',
          summary: rev?.summary || '',
          structuredContent: rev?.structuredContent || EMPTY_DOC,
          categoryId: rev?.categoryId ? String(rev.categoryId) : '',
          authorDisplayName: rev?.authorDisplayName || post.authorName || 'Green Hour Energy Editorial',
          featuredImageId: rev?.featuredImageId || null,
          featuredImageAlt: rev?.featuredImageAlt || '',
          tagsInput:
            Array.isArray(rev?.tags) && rev.tags.length
              ? rev.tags.join(', ')
              : (post.tags || []).map((t) => t.name).join(', '),
          sourceName: rev?.sourceName || '',
          sourceUrl: rev?.sourceUrl || '',
          metaTitle: rev?.metaTitle || '',
          metaDescription: rev?.metaDescription || '',
        }
      })()
    : EMPTY_FORM

  const [draftState, setDraftState] = useState(null)
  const form = draftState && draftState.postKey === activePostKey ? draftState.form : baseForm
  const setForm = (updater) => {
    setDraftState((prev) => {
      const current = prev && prev.postKey === activePostKey ? prev.form : baseForm
      const next = typeof updater === 'function' ? updater(current) : updater
      return { postKey: activePostKey, form: next }
    })
  }

  const [slugTouched, setSlugTouched] = useState(!isCreate)
  const [dirty, setDirty] = useState(false)
  const [savedAtOverride, setSavedAtOverride] = useState(null)
  const lastSavedAt = savedAtOverride ?? post?.updatedAt ?? null
  const [mediaModalOpen, setMediaModalOpen] = useState(false)
  const [unpublishOpen, setUnpublishOpen] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [versionConflict, setVersionConflict] = useState(false)

  useEffect(() => {
    if (!dirty) return undefined
    const handleBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  const liveWordCount = useMemo(() => countWordsInDoc(form.structuredContent), [form.structuredContent])
  const liveReadingTime = Math.max(1, Math.ceil(liveWordCount / 200))

  function updateField(key, value) {
    setDirty(true)
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'title' && isCreate && !slugTouched) {
        next.slug = toSlugSuggestion(value)
      }
      return next
    })
  }

  function buildPayload({ includeVersion = false } = {}) {
    const tags = form.tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const payload = {
      title: form.title.trim(),
      contentType: form.contentType,
      tickerHeadline: form.tickerHeadline.trim() || null,
      summary: form.summary.trim() || null,
      structuredContent: form.structuredContent,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      authorDisplayName: form.authorDisplayName.trim() || 'Green Hour Energy Editorial',
      featuredImageId: form.featuredImageId || null,
      sourceName: form.sourceName.trim() || null,
      sourceUrl: form.sourceUrl.trim() || null,
      metaTitle: form.metaTitle.trim() || null,
      metaDescription: form.metaDescription.trim() || null,
      tags,
    }
    if (!post?.firstPublishedAt && form.slug.trim()) {
      payload.slug = form.slug.trim()
    }
    if (includeVersion && post?.version) {
      payload.version = post.version
    }
    return payload
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isCreate) {
        return createBlogPost(buildPayload())
      }
      return updateBlogPost(post.id, buildPayload({ includeVersion: true }))
    },
    onSuccess: (saved) => {
      setErrorBanner('')
      setFieldErrors({})
      setVersionConflict(false)
      setDirty(false)
      setSavedAtOverride(saved.updatedAt || new Date().toISOString())
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
      if (isCreate) {
        navigate(`/blog-manager/posts/${saved.id}/edit`, { replace: true })
      } else {
        queryClient.setQueryData(blogKeys.post('blog-manager', saved.id), saved)
      }
    },
    onError: (err) => {
      if (err.status === 409 && err.code === 'stale_post_version') {
        setVersionConflict(true)
      }
      setErrorBanner(err.message || 'Could not save draft.')
      setFieldErrors(err.fieldErrors || {})
    },
  })

  const publishMutation = useMutation({
    mutationFn: async () => {
      let current = post
      if (isCreate) {
        current = await createBlogPost(buildPayload())
      } else if (dirty) {
        current = await updateBlogPost(post.id, buildPayload({ includeVersion: true }))
      }
      return publishBlogPost(current.id, { version: current.version })
    },
    onSuccess: (published) => {
      setErrorBanner('')
      setFieldErrors({})
      setVersionConflict(false)
      setDirty(false)
      setSavedAtOverride(published.updatedAt || new Date().toISOString())
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
      if (isCreate) {
        navigate(`/blog-manager/posts/${published.id}/edit`, { replace: true })
      } else {
        queryClient.setQueryData(blogKeys.post('blog-manager', published.id), published)
      }
    },
    onError: (err) => {
      if (err.status === 409 && err.code === 'stale_post_version') {
        setVersionConflict(true)
      }
      setErrorBanner(err.message || 'Could not publish article.')
      setFieldErrors(err.fieldErrors || {})
    },
  })

  const unpublishMutation = useMutation({
    mutationFn: () => unpublishBlogPost(post.id, { version: post.version }),
    onSuccess: (updated) => {
      setUnpublishOpen(false)
      setErrorBanner('')
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
      queryClient.setQueryData(blogKeys.post('blog-manager', updated.id), updated)
    },
    onError: (err) => {
      setUnpublishOpen(false)
      setErrorBanner(err.message || 'Could not unpublish article.')
    },
  })

  const isPublished = post?.status === 'published'
  const slugLocked = Boolean(post?.firstPublishedAt)
  const busy = saveMutation.isPending || publishMutation.isPending || unpublishMutation.isPending

  return (
    <BlogManagerDashboardLayout
      breadcrumbs={[
        { label: 'Articles', to: '/blog-manager/posts' },
        { label: isCreate ? 'Create Article' : 'Edit Article' },
      ]}
    >
      <DashboardPageHeader
        title={isCreate ? 'Create New Article' : `Edit: ${post?.draftRevision?.title || 'Article'}`}
        description={
          isPublished
            ? 'A public revision is currently live. Saving a draft edits the working revision without changing the live article until you click Publish Update.'
            : 'Compose your article, select media, preview privately, and publish directly when ready.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {!isCreate && post && (
              <>
                <Link to={`/blog-manager/posts/${post.id}/preview`} className="button button-outline inline-flex items-center gap-1.5">
                  <Eye size={15} aria-hidden="true" /> Preview Draft
                </Link>
                <Link to={`/blog-manager/posts/${post.id}/history`} className="button button-outline inline-flex items-center gap-1.5">
                  <History size={15} aria-hidden="true" /> History
                </Link>
                {isPublished && (
                  <a
                    href={`/${post.contentType === 'blog' ? 'blog' : 'news'}/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button button-outline inline-flex items-center gap-1.5"
                  >
                    <ExternalLink size={15} aria-hidden="true" /> View Live Article
                  </a>
                )}
              </>
            )}
            <button
              type="button"
              className="button button-outline inline-flex items-center gap-1.5"
              disabled={busy}
              onClick={() => saveMutation.mutate()}
            >
              <Save size={15} aria-hidden="true" /> {saveMutation.isPending ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              className="button button-amber inline-flex items-center gap-1.5"
              disabled={busy}
              onClick={() => publishMutation.mutate()}
            >
              <Send size={15} aria-hidden="true" />
              {publishMutation.isPending ? 'Publishing…' : isPublished ? 'Publish Update' : 'Publish Article'}
            </button>
            {isPublished && (
              <button
                type="button"
                className="button button-outline text-red-700 border-red-200"
                disabled={busy}
                onClick={() => setUnpublishOpen(true)}
              >
                Unpublish
              </button>
            )}
          </div>
        }
      />

      {!isCreate && postQuery.isLoading && (
        <DashboardState state="loading" title="Loading article" message="Fetching draft and published revisions…" />
      )}
      {!isCreate && postQuery.isError && (
        <DashboardState
          state="error"
          title="Unable to load article"
          message={postQuery.error?.message || 'Article could not be loaded.'}
          onRetry={() => postQuery.refetch()}
        />
      )}

      {(isCreate || post) && (
        <div className="space-y-4">
          {versionConflict && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3" role="alert">
              <div className="flex items-start gap-2.5 text-sm text-amber-950">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong>Version conflict (409):</strong> Another session updated this article. Your unsaved edits are still preserved below. Reload the latest version to sync before saving.
                </div>
              </div>
              <button
                type="button"
                className="button button-navy text-xs inline-flex items-center gap-1"
                onClick={() => {
                  setDraftState(null)
                  setVersionConflict(false)
                  setDirty(false)
                  postQuery.refetch()
                }}
              >
                <RefreshCw size={13} aria-hidden="true" /> Reload Latest Version
              </button>
            </div>
          )}

          {errorBanner && !versionConflict && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {errorBanner}
            </div>
          )}

          <div className="cms-grid-2">
            {/* Left Main Editing Workspace */}
            <div className="space-y-4 min-w-0">
              <div className="cms-card space-y-4">
                <div>
                  <label htmlFor="cms-title" className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                    Article Title *
                  </label>
                  <input
                    id="cms-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Enter a clear headline…"
                    className="dash-input w-full text-base font-semibold"
                  />
                  {fieldErrors.title && <p className="text-xs text-red-700 mt-1">{fieldErrors.title}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cms-slug" className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                      URL Slug {slugLocked ? '(Locked after publish)' : '*'}
                    </label>
                    <input
                      id="cms-slug"
                      type="text"
                      value={form.slug}
                      disabled={slugLocked}
                      onChange={(e) => {
                        setSlugTouched(true)
                        updateField('slug', e.target.value)
                      }}
                      placeholder="solar-policy-update-2026"
                      className="dash-input w-full text-sm"
                    />
                    {fieldErrors.slug && <p className="text-xs text-red-700 mt-1">{fieldErrors.slug}</p>}
                  </div>
                  <div>
                    <label htmlFor="cms-ticker" className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                      Short Ticker Headline (Optional)
                    </label>
                    <input
                      id="cms-ticker"
                      type="text"
                      value={form.tickerHeadline}
                      onChange={(e) => updateField('tickerHeadline', e.target.value)}
                      placeholder="Concise headline for landing news panel"
                      className="dash-input w-full text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cms-summary" className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                    Short Summary *
                  </label>
                  <textarea
                    id="cms-summary"
                    rows={3}
                    value={form.summary}
                    onChange={(e) => updateField('summary', e.target.value)}
                    placeholder="Concise summary displayed on article cards and previews…"
                    className="dash-input w-full text-sm"
                  />
                  {fieldErrors.summary && <p className="text-xs text-red-700 mt-1">{fieldErrors.summary}</p>}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-700">Article Body *</span>
                    <span className="text-xs text-slate-500">
                      {liveWordCount} words · {liveReadingTime} min read
                    </span>
                  </div>
                  <BlogRichTextEditor
                    value={form.structuredContent}
                    onChange={(doc) => updateField('structuredContent', doc)}
                    disabled={busy}
                  />
                  {fieldErrors.structuredContent && (
                    <p className="text-xs text-red-700 mt-1">{fieldErrors.structuredContent}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Publication & Metadata Sidebar */}
            <aside className="space-y-4 min-w-0">
              <div className="cms-card space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wide text-slate-600">Status</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold capitalize text-slate-800">
                    {post?.status || 'new draft'}
                  </span>
                </div>
                {post?.draftRevision && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Working revision</span>
                    <span className="font-semibold">v{post.draftRevision.revisionNumber}</span>
                  </div>
                )}
                {post?.publishedRevision && (
                  <div className="flex items-center justify-between text-emerald-800">
                    <span>Live published revision</span>
                    <span className="font-semibold flex items-center gap-1">
                      <Globe size={12} aria-hidden="true" /> v{post.publishedRevision.revisionNumber}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-600">
                  <span>Save state</span>
                  <span className={dirty ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                    {dirty ? 'Unsaved changes' : lastSavedAt ? `Saved ${new Date(lastSavedAt).toLocaleTimeString()}` : 'Not saved'}
                  </span>
                </div>
              </div>

              <div className="cms-card space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Classification</h2>
                <div>
                  <label htmlFor="cms-content-type" className="block text-xs font-semibold text-slate-700 mb-1">
                    Content Type
                  </label>
                  <select
                    id="cms-content-type"
                    value={form.contentType}
                    onChange={(e) => updateField('contentType', e.target.value)}
                    className="dash-input w-full text-sm"
                  >
                    <option value="news">News</option>
                    <option value="blog">Blog</option>
                    <option value="announcement">Announcement</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cms-category" className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    id="cms-category"
                    value={form.categoryId}
                    onChange={(e) => updateField('categoryId', e.target.value)}
                    className="dash-input w-full text-sm"
                  >
                    <option value="">Select editorial category…</option>
                    {(categoriesQuery.data || [])
                      .filter((c) => c.isActive || String(c.id) === form.categoryId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}{!c.isActive ? ' (Inactive)' : ''}
                        </option>
                      ))}
                  </select>
                  {fieldErrors.categoryId && <p className="text-xs text-red-700 mt-1">{fieldErrors.categoryId}</p>}
                </div>

                <div>
                  <label htmlFor="cms-author-display" className="block text-xs font-semibold text-slate-700 mb-1">
                    Public Author Display Name *
                  </label>
                  <input
                    id="cms-author-display"
                    type="text"
                    value={form.authorDisplayName}
                    onChange={(e) => updateField('authorDisplayName', e.target.value)}
                    className="dash-input w-full text-sm"
                  />
                  {fieldErrors.authorDisplayName && (
                    <p className="text-xs text-red-700 mt-1">{fieldErrors.authorDisplayName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cms-tags" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    id="cms-tags"
                    type="text"
                    value={form.tagsInput}
                    onChange={(e) => updateField('tagsInput', e.target.value)}
                    placeholder="solar, subsidy, rooftop"
                    className="dash-input w-full text-sm"
                  />
                </div>
              </div>

              <div className="cms-card space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Featured Image *</h2>
                {form.featuredImageId ? (
                  <div className="space-y-2">
                    <img
                      src={getProtectedMediaUrl(form.featuredImageId)}
                      alt={form.featuredImageAlt || 'Featured'}
                      className="w-full h-36 object-cover rounded-xl border border-slate-200"
                    />
                    <div className="text-xs text-slate-600">Alt: {form.featuredImageAlt || 'Set in Media Library'}</div>
                    <div className="flex gap-2">
                      <button type="button" className="button button-outline text-xs" onClick={() => setMediaModalOpen(true)}>
                        Change Image
                      </button>
                      <button
                        type="button"
                        className="button button-outline text-xs text-red-700"
                        onClick={() => {
                          updateField('featuredImageId', null)
                          updateField('featuredImageAlt', '')
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMediaModalOpen(true)}
                    className="w-full rounded-xl border-2 border-dashed border-teal-300 bg-teal-50/40 p-4 text-xs font-semibold text-teal-900 flex flex-col items-center gap-1.5 hover:bg-teal-50"
                  >
                    <ImagePlus size={20} aria-hidden="true" />
                    Select or Upload Featured Image (1600×900 recommended)
                  </button>
                )}
                {fieldErrors.featuredImageId && <p className="text-xs text-red-700">{fieldErrors.featuredImageId}</p>}
              </div>

              <div className="cms-card space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Source &amp; SEO</h2>
                <input
                  type="text"
                  value={form.sourceName}
                  onChange={(e) => updateField('sourceName', e.target.value)}
                  placeholder="Source name (e.g., MNRE)"
                  className="dash-input w-full text-sm"
                  aria-label="Source name"
                />
                <input
                  type="url"
                  value={form.sourceUrl}
                  onChange={(e) => updateField('sourceUrl', e.target.value)}
                  placeholder="https://source-url.example"
                  className="dash-input w-full text-sm"
                  aria-label="Source URL"
                />
                <input
                  type="text"
                  value={form.metaTitle}
                  onChange={(e) => updateField('metaTitle', e.target.value)}
                  placeholder="SEO Meta Title"
                  className="dash-input w-full text-sm"
                  aria-label="SEO Meta Title"
                />
                <textarea
                  rows={2}
                  value={form.metaDescription}
                  onChange={(e) => updateField('metaDescription', e.target.value)}
                  placeholder="SEO Meta Description"
                  className="dash-input w-full text-sm"
                  aria-label="SEO Meta Description"
                />
              </div>
            </aside>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        title="Select Featured Image"
        onSelect={(media) => {
          updateField('featuredImageId', media.id)
          updateField('featuredImageAlt', media.altText || '')
        }}
      />

      <ConfirmDialog
        open={unpublishOpen}
        title="Unpublish live article?"
        description={`"${form.title}" will be removed from public news/blog listings and the landing news panel.`}
        confirmLabel="Unpublish"
        busy={unpublishMutation.isPending}
        onCancel={() => setUnpublishOpen(false)}
        onConfirm={() => unpublishMutation.mutate()}
      />
    </BlogManagerDashboardLayout>
  )
}
