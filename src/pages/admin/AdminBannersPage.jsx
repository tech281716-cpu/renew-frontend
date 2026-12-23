import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Power,
  PowerOff,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  activateAdminBanner,
  deactivateAdminBanner,
  deleteAdminBanner,
  fetchAdminBanners,
  reorderAdminBanners,
  replaceAdminBannerImage,
  updateAdminBanner,
  uploadAdminBanners,
} from '@/api/banners.js'
import { ApiError } from '@/api/client.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, SummaryCard } from '@/components/shared/DashboardPrimitives.jsx'
import { SummarySkeletonGrid } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

const MAX_ACTIVE_BANNERS = 10
const MAX_SINGLE_BYTES = 10 * 1024 * 1024
const MAX_MULTI_FILES = 5
const MAX_MULTI_TOTAL_BYTES = 32 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i

function formatBytes(bytes) {
  const n = Number(bytes || 0)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(val) {
  if (!val) return '—'
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { dateStyle: 'medium' })
}

function isSafeRedirectInput(val) {
  const trimmed = String(val || '').trim()
  if (!trimmed) return true
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !/[\r\n]/.test(trimmed)
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function validateBannerFile(file) {
  if (!file) return 'No file selected.'
  if (file.size === 0) return `${file.name}: File is empty.`
  if (file.size > MAX_SINGLE_BYTES) return `${file.name}: Exceeds 10 MB per-image limit.`
  const validMime = file.type ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) : false
  const validExt = ALLOWED_EXT_RE.test(file.name || '')
  if (!validMime && !validExt) {
    return `${file.name}: Only JPEG, PNG, and WebP images are supported.`
  }
  return ''
}

function formatBannerError(err, fallback) {
  if (err instanceof ApiError) {
    if (err.code === 'MAX_ACTIVE_BANNERS_REACHED') {
      return 'Maximum 10 active banners allowed. Deactivate an existing banner before activating another.'
    }
    return err.message || fallback
  }
  return err?.message || fallback
}

export function AdminBannersPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState([]) // [{ id, file, previewUrl }]
  const [uploadForm, setUploadForm] = useState({ title: '', altText: '', targetUrl: '', isActive: false })
  const [uploadError, setUploadError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const uploadInputRef = useRef(null)

  // Preview, Edit, Replace, Delete modal states
  const [previewTarget, setPreviewTarget] = useState(null)
  const [previewMode, setPreviewMode] = useState('landing') // 'landing' | 'full'
  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ title: '', altText: '', targetUrl: '' })
  const [editError, setEditError] = useState('')
  const [replaceTarget, setReplaceTarget] = useState(null)
  const [replaceFile, setReplaceFile] = useState(null)
  const [replacePreviewUrl, setReplacePreviewUrl] = useState('')
  const [replaceError, setReplaceError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Reorder state for active banners
  const [orderDraftIds, setOrderDraftIds] = useState(null)
  const [draggedId, setDraggedId] = useState(null)

  // Queries
  const listQ = useQuery({
    queryKey: ['admin', 'banners', { page, pageSize: 12, status: statusFilter }],
    queryFn: () => fetchAdminBanners({ page, pageSize: 12, status: statusFilter }),
  })

  const allTotalsQ = useQuery({
    queryKey: ['admin', 'banners', 'totals'],
    queryFn: () => fetchAdminBanners({ page: 1, pageSize: 1, status: 'all' }),
  })

  const activeListQ = useQuery({
    queryKey: ['admin', 'banners', 'active-order'],
    queryFn: () => fetchAdminBanners({ page: 1, pageSize: MAX_ACTIVE_BANNERS, status: 'active' }),
  })

  const items = listQ.data?.items || []
  const pagination = listQ.data?.pagination || { page: 1, pageSize: 12, total: 0, totalPages: 1 }
  const activeCount = Number(allTotalsQ.data?.activeCount ?? listQ.data?.activeCount ?? 0)
  const totalCount = Number(allTotalsQ.data?.pagination?.total ?? (statusFilter === 'all' ? pagination.total : 0))
  const inactiveCount = Math.max(0, totalCount - activeCount)

  const serverActiveBanners = useMemo(() => activeListQ.data?.items || [], [activeListQ.data])
  const serverActiveIds = useMemo(() => serverActiveBanners.map((b) => b.id), [serverActiveBanners])
  const activeBannerMap = useMemo(
    () => new Map(serverActiveBanners.map((b) => [b.id, b])),
    [serverActiveBanners],
  )

  const effectiveOrderIds = useMemo(() => {
    if (!orderDraftIds) return serverActiveIds
    const validSet = new Set(serverActiveIds)
    const kept = orderDraftIds.filter((id) => validSet.has(id))
    const missing = serverActiveIds.filter((id) => !kept.includes(id))
    return [...kept, ...missing]
  }, [orderDraftIds, serverActiveIds])

  const hasUnsavedOrder =
    effectiveOrderIds.length > 1 &&
    effectiveOrderIds.some((id, idx) => id !== serverActiveIds[idx])

  // Cleanup object URLs on unmount
  const selectedFilesRef = useRef(selectedFiles)
  const replacePreviewRef = useRef(replacePreviewUrl)

  useEffect(() => {
    selectedFilesRef.current = selectedFiles
  }, [selectedFiles])

  useEffect(() => {
    replacePreviewRef.current = replacePreviewUrl
  }, [replacePreviewUrl])

  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach((entry) => URL.revokeObjectURL(entry.previewUrl))
      if (replacePreviewRef.current) URL.revokeObjectURL(replacePreviewRef.current)
    }
  }, [])

  async function invalidateBannerQueries() {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
  }

  function closeUploadDialog() {
    selectedFilesRef.current.forEach((entry) => URL.revokeObjectURL(entry.previewUrl))
    setSelectedFiles([])
    setUploadForm({ title: '', altText: '', targetUrl: '', isActive: false })
    setUploadError('')
    setDragOver(false)
    setUploadOpen(false)
  }

  function closeReplaceDialog() {
    if (replacePreviewRef.current) URL.revokeObjectURL(replacePreviewRef.current)
    setReplaceFile(null)
    setReplacePreviewUrl('')
    setReplaceError('')
    setReplaceTarget(null)
  }

  // Escape key closes open modal dialogs
  useEffect(() => {
    if (!uploadOpen && !previewTarget && !editTarget && !replaceTarget) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeUploadDialog()
        setPreviewTarget(null)
        setEditTarget(null)
        closeReplaceDialog()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [uploadOpen, previewTarget, editTarget, replaceTarget])

  function addUploadFiles(fileList) {
    setUploadError('')
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return

    const next = [...selectedFiles]
    for (const file of incoming) {
      if (next.length >= MAX_MULTI_FILES) {
        setUploadError(`Maximum ${MAX_MULTI_FILES} images allowed per upload batch.`)
        break
      }
      const err = validateBannerFile(file)
      if (err) {
        setUploadError(err)
        continue
      }
      const combinedBytes = next.reduce((sum, e) => sum + e.file.size, 0) + file.size
      if (combinedBytes > MAX_MULTI_TOTAL_BYTES) {
        setUploadError('Total combined upload size must not exceed 32 MB.')
        break
      }
      next.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }
    setSelectedFiles(next)
  }

  function removeSelectedFile(id) {
    setSelectedFiles((prev) => {
      const target = prev.find((e) => e.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((e) => e.id !== id)
    })
  }

  // Mutations
  const uploadMutation = useMutation({
    mutationFn: uploadAdminBanners,
    onSuccess: async (data) => {
      const count = data?.items?.length || 1
      const wasActive = Boolean(uploadForm.isActive)
      closeUploadDialog()
      setFeedback({
        type: 'success',
        text: wasActive
          ? `${count} banner${count > 1 ? 's' : ''} uploaded and activated for the landing hero slider.`
          : `${count} banner${count > 1 ? 's' : ''} uploaded as inactive. Activate when ready to display on the homepage.`,
      })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setUploadError(formatBannerError(err, 'Unable to upload banner images.'))
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminBanner(id, payload),
    onSuccess: async () => {
      setEditTarget(null)
      setEditError('')
      setFeedback({ type: 'success', text: 'Banner metadata updated.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setEditError(formatBannerError(err, 'Could not update banner metadata.'))
    },
  })

  const replaceMutation = useMutation({
    mutationFn: ({ id, file }) => replaceAdminBannerImage(id, file),
    onSuccess: async () => {
      closeReplaceDialog()
      setFeedback({ type: 'success', text: 'Banner image replaced and optimized to WebP.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setReplaceError(formatBannerError(err, 'Could not replace banner image.'))
    },
  })

  const activateMutation = useMutation({
    mutationFn: activateAdminBanner,
    onSuccess: async () => {
      setOrderDraftIds(null)
      setFeedback({ type: 'success', text: 'Banner activated and eligible for the landing hero slider.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: formatBannerError(err, 'Could not activate banner.') })
    },
  })

  const deactivateMutation = useMutation({
    mutationFn: deactivateAdminBanner,
    onSuccess: async () => {
      setOrderDraftIds(null)
      setFeedback({ type: 'success', text: 'Banner deactivated and removed from the landing hero slider.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: formatBannerError(err, 'Could not deactivate banner.') })
    },
  })

  const reorderMutation = useMutation({
    mutationFn: reorderAdminBanners,
    onSuccess: async () => {
      setOrderDraftIds(null)
      setFeedback({ type: 'success', text: 'Active banner display order saved.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setOrderDraftIds(null)
      setFeedback({ type: 'error', text: formatBannerError(err, 'Could not save banner order. Restored previous order.') })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAdminBanner,
    onSuccess: async () => {
      setDeleteTarget(null)
      setOrderDraftIds(null)
      setFeedback({ type: 'success', text: 'Banner deleted.' })
      await invalidateBannerQueries()
    },
    onError: (err) => {
      setDeleteTarget(null)
      setFeedback({ type: 'error', text: formatBannerError(err, 'Could not delete banner.') })
    },
  })

  function handleUploadSubmit(e) {
    e.preventDefault()
    setUploadError('')
    if (selectedFiles.length === 0) {
      setUploadError('Please select at least one banner image (JPEG, PNG, or WebP).')
      return
    }
    if (!isSafeRedirectInput(uploadForm.targetUrl)) {
      setUploadError('Redirect URL must be a safe internal path (/...) or http(s) URL.')
      return
    }
    if (uploadForm.isActive && activeCount + selectedFiles.length > MAX_ACTIVE_BANNERS) {
      setUploadError('Maximum 10 active banners allowed. Deactivate an existing banner before activating another.')
      return
    }
    uploadMutation.mutate({
      files: selectedFiles.map((entry) => entry.file),
      title: uploadForm.title,
      altText: uploadForm.altText,
      targetUrl: uploadForm.targetUrl,
      isActive: uploadForm.isActive,
    })
  }

  function handleEditSubmit(e) {
    e.preventDefault()
    setEditError('')
    if (!editForm.title.trim()) {
      setEditError('Banner title is required.')
      return
    }
    if (!isSafeRedirectInput(editForm.targetUrl)) {
      setEditError('Redirect URL must be a safe internal path (/...) or http(s) URL.')
      return
    }
    editMutation.mutate({
      id: editTarget.id,
      payload: {
        title: editForm.title.trim(),
        altText: editForm.altText.trim(),
        targetUrl: editForm.targetUrl.trim() || null,
      },
    })
  }

  function handleReplaceFileSelect(file) {
    setReplaceError('')
    if (!file) return
    const err = validateBannerFile(file)
    if (err) {
      setReplaceError(err)
      return
    }
    if (replacePreviewRef.current) URL.revokeObjectURL(replacePreviewRef.current)
    setReplaceFile(file)
    setReplacePreviewUrl(URL.createObjectURL(file))
  }

  function moveOrderItem(index, delta) {
    const nextIdx = index + delta
    if (nextIdx < 0 || nextIdx >= effectiveOrderIds.length) return
    const next = [...effectiveOrderIds]
    const [moved] = next.splice(index, 1)
    next.splice(nextIdx, 0, moved)
    setOrderDraftIds(next)
  }

  function handleDropReorder(targetId) {
    if (!draggedId || draggedId === targetId) return
    const fromIdx = effectiveOrderIds.indexOf(draggedId)
    const toIdx = effectiveOrderIds.indexOf(targetId)
    if (fromIdx === -1 || toIdx === -1) return
    const next = [...effectiveOrderIds]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    setOrderDraftIds(next)
    setDraggedId(null)
  }

  const toggleBusyId =
    activateMutation.isPending
      ? activateMutation.variables
      : deactivateMutation.isPending
        ? deactivateMutation.variables
        : null

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Banner Management' }]}>
      <DashboardPageHeader
        title="Homepage Banner Management"
        description="Upload, optimize, preview, reorder, and control up to 10 active advertisement banners for the landing hero slider."
        action={
          <button
            type="button"
            className="button button-amber inline-flex items-center gap-2"
            onClick={() => {
              setFeedback({ type: '', text: '' })
              setUploadOpen(true)
            }}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Upload Banners</span>
          </button>
        }
      />

      {feedback.text && (
        <div className={`auth-alert ${feedback.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
          {feedback.type === 'error' ? <AlertCircle size={17} aria-hidden="true" /> : <CheckCircle2 size={17} aria-hidden="true" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {allTotalsQ.isPending && listQ.isPending ? (
        <SummarySkeletonGrid count={4} />
      ) : (
        <div className="dash-summary-grid">
          <SummaryCard label="Total stored banners" value={totalCount} icon={Layers} note="All non-deleted banners" />
          <SummaryCard
            label="Active banners"
            value={`${activeCount} / ${MAX_ACTIVE_BANNERS}`}
            icon={CheckCircle2}
            note={activeCount >= MAX_ACTIVE_BANNERS ? 'Maximum active capacity reached' : `${MAX_ACTIVE_BANNERS - activeCount} active slots remaining`}
          />
          <SummaryCard label="Inactive banners" value={inactiveCount} icon={PowerOff} note="Saved for future activation" />
          <SummaryCard label="Recommended frame" value="2880 × 900" icon={ImageIcon} note="16:5 ratio (guidance only)" />
        </div>
      )}

      {/* Active Banner Ordering Panel */}
      {serverActiveBanners.length > 0 && (
        <section className="dash-panel" aria-labelledby="banner-order-heading">
          <div className="dash-panel-header">
            <div>
              <h2 id="banner-order-heading">Active Hero Display Order</h2>
              <p className="dash-muted-note">
                Drag items or use Move Up / Move Down to set the homepage slider sequence.
              </p>
            </div>
            <div className="dash-btn-row">
              {hasUnsavedOrder && (
                <StatusBadge status="pending" label="Unsaved order" />
              )}
              {hasUnsavedOrder && (
                <button
                  type="button"
                  className="button button-outline"
                  disabled={reorderMutation.isPending}
                  onClick={() => setOrderDraftIds(null)}
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                className="button button-amber inline-flex items-center gap-1.5"
                disabled={!hasUnsavedOrder || reorderMutation.isPending}
                onClick={() => reorderMutation.mutate(effectiveOrderIds)}
              >
                {reorderMutation.isPending ? <Loader2 size={15} className="auth-spinner" /> : <Save size={15} />}
                <span>{reorderMutation.isPending ? 'Saving…' : 'Save Order'}</span>
              </button>
            </div>
          </div>

          <ul className="banner-order-list" aria-label="Active banner sequence">
            {effectiveOrderIds.map((id, idx) => {
              const b = activeBannerMap.get(id)
              if (!b) return null
              return (
                <li
                  key={b.id}
                  draggable
                  onDragStart={() => setDraggedId(b.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropReorder(b.id)}
                  className={`banner-order-item${draggedId === b.id ? ' is-dragging' : ''}`}
                >
                  <span className="banner-order-grip" aria-hidden="true">
                    <GripVertical size={16} />
                  </span>
                  <span className="banner-order-num">#{idx + 1}</span>
                  <img src={b.previewUrl} alt={b.altText || b.title} className="banner-order-thumb" />
                  <div className="banner-order-meta">
                    <strong>{b.title}</strong>
                    <span>{b.originalWidth} × {b.originalHeight} px · {formatBytes(b.optimizedSizeBytes)}</span>
                  </div>
                  <div className="banner-order-actions">
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={idx === 0 || reorderMutation.isPending}
                      aria-label={`Move ${b.title} up`}
                      onClick={() => moveOrderItem(idx, -1)}
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={idx === effectiveOrderIds.length - 1 || reorderMutation.isPending}
                      aria-label={`Move ${b.title} down`}
                      onClick={() => moveOrderItem(idx, 1)}
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Filter & Gallery Section */}
      <section className="dash-panel" aria-labelledby="banner-gallery-heading">
        <div className="dash-panel-header">
          <h2 id="banner-gallery-heading">Advertisement Banners</h2>
          <div className="dash-filter-bar" role="tablist" aria-label="Filter banners by status">
            {[
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'inactive', label: 'Inactive' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                className={`button ${statusFilter === tab.key ? 'button-amber' : 'button-outline'}`}
                onClick={() => {
                  setStatusFilter(tab.key)
                  setPage(1)
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {listQ.isPending ? (
          <DashboardState state="loading" title="Loading banners" message="Fetching advertisement banners from server…" />
        ) : listQ.isError ? (
          <DashboardState
            state="error"
            title="Unable to load banners"
            message={formatBannerError(listQ.error, 'Could not fetch banners. Ensure database migration 023 is applied.')}
            onRetry={() => listQ.refetch()}
          />
        ) : items.length === 0 ? (
          <DashboardState
            state="empty"
            title="No banners found"
            message={
              statusFilter === 'all'
                ? 'Upload advertisement banners to manage the homepage hero slider.'
                : `No ${statusFilter} banners match the current filter.`
            }
          />
        ) : (
          <>
            <div className="banner-gallery-grid">
              {items.map((banner) => {
                const isToggling = toggleBusyId === banner.id
                return (
                  <article key={banner.id} className="banner-card">
                    <div className="banner-preview-frame">
                      <img
                        src={banner.previewUrl}
                        alt={banner.altText || banner.title}
                        loading="lazy"
                      />
                    </div>
                    <div className="banner-card-body">
                      <div className="banner-card-top">
                        <div>
                          <h3 className="banner-card-title" title={banner.title}>{banner.title}</h3>
                          <p className="banner-card-sub">
                            Order #{banner.sortOrder} · {banner.originalWidth} × {banner.originalHeight} px · WebP {formatBytes(banner.optimizedSizeBytes)}
                          </p>
                        </div>
                        <StatusBadge
                          status={banner.isActive ? 'approved' : 'inactive'}
                          label={banner.isActive ? 'Active' : 'Inactive'}
                        />
                      </div>

                      <div className="banner-card-meta-row">
                        <span>Updated {formatDate(banner.updatedAt)}</span>
                        {banner.targetUrl && <span className="banner-target-pill" title={banner.targetUrl}>Link: {banner.targetUrl}</span>}
                      </div>

                      <div className="banner-card-actions">
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => {
                            setPreviewMode('landing')
                            setPreviewTarget(banner)
                          }}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => {
                            setEditError('')
                            setEditForm({
                              title: banner.title,
                              altText: banner.altText || '',
                              targetUrl: banner.targetUrl || '',
                            })
                            setEditTarget(banner)
                          }}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => {
                            setReplaceError('')
                            setReplaceTarget(banner)
                          }}
                        >
                          <RefreshCw size={14} aria-hidden="true" />
                          <span>Replace</span>
                        </button>
                        {banner.isActive ? (
                          <button
                            type="button"
                            className="button button-outline"
                            disabled={isToggling}
                            onClick={() => deactivateMutation.mutate(banner.id)}
                          >
                            {isToggling ? <Loader2 size={14} className="auth-spinner" /> : <PowerOff size={14} aria-hidden="true" />}
                            <span>Deactivate</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="button button-amber"
                            disabled={isToggling || activeCount >= MAX_ACTIVE_BANNERS}
                            title={
                              activeCount >= MAX_ACTIVE_BANNERS
                                ? 'Maximum 10 active banners allowed. Deactivate an existing banner before activating another.'
                                : 'Activate banner'
                            }
                            onClick={() => activateMutation.mutate(banner.id)}
                          >
                            {isToggling ? <Loader2 size={14} className="auth-spinner" /> : <Power size={14} aria-hidden="true" />}
                            <span>Activate</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="button button-outline banner-delete-btn"
                          onClick={() => setDeleteTarget(banner)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="dash-pagination" role="navigation" aria-label="Banner pagination">
                <button
                  type="button"
                  className="button button-outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Upload Dialog */}
      {uploadOpen && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-banners-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !uploadMutation.isPending) closeUploadDialog()
          }}
        >
          <div className="dash-modal banner-modal-wide">
            <div className="dash-panel-header">
              <h2 id="upload-banners-title">Upload Advertisement Banners</h2>
              <button type="button" className="dash-icon-btn" aria-label="Close upload dialog" onClick={closeUploadDialog}>
                <X size={18} />
              </button>
            </div>

            <p className="dash-muted-note" style={{ marginBottom: 12 }}>
              Recommended banner size: <strong>2880 × 900 px</strong> (16:5 aspect ratio). Recommendations only — images with other dimensions or aspect ratios are accepted. Supports JPEG, PNG, WebP · max 10 MB per image · up to 5 images (32 MB combined).
            </p>

            {uploadError && (
              <div className="auth-alert is-error" role="alert" style={{ marginBottom: 12 }}>
                <AlertCircle size={17} aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="dash-form-stack">
              <div
                className={`banner-dropzone${dragOver ? ' is-dragover' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  addUploadFiles(e.dataTransfer.files)
                }}
              >
                <input
                  ref={uploadInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Select banner images"
                  onChange={(e) => {
                    addUploadFiles(e.target.files)
                    e.target.value = ''
                  }}
                />
                <Upload size={22} aria-hidden="true" />
                <p>Drag and drop up to {MAX_MULTI_FILES} banner images here, or</p>
                <button type="button" className="button button-outline" onClick={() => uploadInputRef.current?.click()}>
                  Select Images
                </button>
              </div>

              {selectedFiles.length > 0 && (
                <div className="banner-staged-list">
                  {selectedFiles.map((entry) => (
                    <div key={entry.id} className="banner-staged-item">
                      <img src={entry.previewUrl} alt={entry.file.name} className="banner-staged-thumb" />
                      <div className="banner-staged-meta">
                        <strong>{entry.file.name}</strong>
                        <span>{formatBytes(entry.file.size)}</span>
                      </div>
                      <button
                        type="button"
                        className="button button-outline"
                        aria-label={`Remove ${entry.file.name}`}
                        onClick={() => removeSelectedFile(entry.id)}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="dash-form-grid">
                <label className="dash-field">
                  <span>Banner title (optional — defaults to filename)</span>
                  <input
                    type="text"
                    maxLength={160}
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Commercial Solar Inverters"
                  />
                </label>
                <label className="dash-field">
                  <span>Accessibility alt text (optional)</span>
                  <input
                    type="text"
                    maxLength={255}
                    value={uploadForm.altText}
                    onChange={(e) => setUploadForm((f) => ({ ...f, altText: e.target.value }))}
                    placeholder="Describe the advertisement artwork"
                  />
                </label>
              </div>

              <label className="dash-field">
                <span>Optional redirect URL (internal /path or https://...)</span>
                <input
                  type="text"
                  maxLength={500}
                  value={uploadForm.targetUrl}
                  onChange={(e) => setUploadForm((f) => ({ ...f, targetUrl: e.target.value }))}
                  placeholder="/products?category=solar-panels"
                />
              </label>

              <label className="dash-checkbox-row">
                <input
                  type="checkbox"
                  checked={uploadForm.isActive}
                  onChange={(e) => setUploadForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                <span>Activate immediately on homepage ({activeCount}/{MAX_ACTIVE_BANNERS} active used)</span>
              </label>

              <div className="dash-modal-actions">
                <button type="button" className="button button-outline" disabled={uploadMutation.isPending} onClick={closeUploadDialog}>
                  Cancel
                </button>
                <button type="submit" className="button button-amber inline-flex items-center gap-1.5" disabled={uploadMutation.isPending || selectedFiles.length === 0}>
                  {uploadMutation.isPending ? <Loader2 size={15} className="auth-spinner" /> : <Upload size={15} />}
                  <span>{uploadMutation.isPending ? 'Uploading…' : `Upload ${selectedFiles.length || ''} Banner${selectedFiles.length === 1 ? '' : 's'}`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewTarget && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-banner-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewTarget(null)
          }}
        >
          <div className="dash-modal banner-modal-wide">
            <div className="dash-panel-header">
              <h2 id="preview-banner-title">{previewTarget.title}</h2>
              <button type="button" className="dash-icon-btn" aria-label="Close preview" onClick={() => setPreviewTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="dash-filter-bar" style={{ marginBottom: 12 }}>
              <button
                type="button"
                className={`button ${previewMode === 'landing' ? 'button-amber' : 'button-outline'}`}
                onClick={() => setPreviewMode('landing')}
              >
                Landing Frame Preview (16:5)
              </button>
              <button
                type="button"
                className={`button ${previewMode === 'full' ? 'button-amber' : 'button-outline'}`}
                onClick={() => setPreviewMode('full')}
              >
                Full Image Preview
              </button>
            </div>
            <div className={previewMode === 'landing' ? 'banner-preview-frame banner-preview-frame--lg' : 'banner-preview-full'}>
              <img src={previewTarget.previewUrl} alt={previewTarget.altText || previewTarget.title} />
            </div>
            <p className="dash-muted-note" style={{ marginTop: 10 }}>
              Original: {previewTarget.originalWidth} × {previewTarget.originalHeight} px · Optimized WebP: {previewTarget.optimizedWidth} × {previewTarget.optimizedHeight} px ({formatBytes(previewTarget.optimizedSizeBytes)}). 2880 × 900 px (16:5) provides the closest landing fit.
            </p>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editTarget && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-banner-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !editMutation.isPending) setEditTarget(null)
          }}
        >
          <div className="dash-modal">
            <div className="dash-panel-header">
              <h2 id="edit-banner-title">Edit Banner Metadata</h2>
              <button type="button" className="dash-icon-btn" aria-label="Close edit dialog" onClick={() => setEditTarget(null)}>
                <X size={18} />
              </button>
            </div>
            {editError && (
              <div className="auth-alert is-error" role="alert" style={{ marginBottom: 12 }}>
                <AlertCircle size={17} aria-hidden="true" />
                <span>{editError}</span>
              </div>
            )}
            <form onSubmit={handleEditSubmit} className="dash-form-stack">
              <label className="dash-field">
                <span>Banner title</span>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                />
              </label>
              <label className="dash-field">
                <span>Accessibility alt text</span>
                <input
                  type="text"
                  maxLength={255}
                  value={editForm.altText}
                  onChange={(e) => setEditForm((f) => ({ ...f, altText: e.target.value }))}
                />
              </label>
              <label className="dash-field">
                <span>Optional redirect URL</span>
                <input
                  type="text"
                  maxLength={500}
                  value={editForm.targetUrl}
                  onChange={(e) => setEditForm((f) => ({ ...f, targetUrl: e.target.value }))}
                  placeholder="/products or https://..."
                />
              </label>
              <div className="dash-modal-actions">
                <button type="button" className="button button-outline" disabled={editMutation.isPending} onClick={() => setEditTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="button button-amber" disabled={editMutation.isPending}>
                  {editMutation.isPending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Replace Image Modal */}
      {replaceTarget && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="replace-banner-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !replaceMutation.isPending) closeReplaceDialog()
          }}
        >
          <div className="dash-modal">
            <div className="dash-panel-header">
              <h2 id="replace-banner-title">Replace Image: {replaceTarget.title}</h2>
              <button type="button" className="dash-icon-btn" aria-label="Close replace dialog" onClick={closeReplaceDialog}>
                <X size={18} />
              </button>
            </div>
            <p className="dash-muted-note" style={{ marginBottom: 10 }}>
              Recommended: 2880 × 900 px (16:5). JPEG, PNG, or WebP up to 10 MB. Current image remains live until replacement succeeds.
            </p>
            {replaceError && (
              <div className="auth-alert is-error" role="alert" style={{ marginBottom: 12 }}>
                <AlertCircle size={17} aria-hidden="true" />
                <span>{replaceError}</span>
              </div>
            )}
            <div className="banner-preview-frame" style={{ marginBottom: 12 }}>
              <img
                src={replacePreviewUrl || replaceTarget.previewUrl}
                alt={replaceTarget.altText || replaceTarget.title}
              />
            </div>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              aria-label="Choose replacement banner image"
              onChange={(e) => handleReplaceFileSelect(e.target.files?.[0] || null)}
            />
            <div className="dash-modal-actions" style={{ marginTop: 14 }}>
              <button type="button" className="button button-outline" disabled={replaceMutation.isPending} onClick={closeReplaceDialog}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-amber"
                disabled={!replaceFile || replaceMutation.isPending}
                onClick={() => replaceMutation.mutate({ id: replaceTarget.id, file: replaceFile })}
              >
                {replaceMutation.isPending ? 'Replacing…' : 'Replace Image'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete advertisement banner?"
        tone="danger"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? ${
                deleteTarget.isActive
                  ? 'This banner is currently active and will be removed from the landing page immediately.'
                  : 'This stored banner will be permanently removed.'
              }`
            : ''
        }
        confirmLabel={deleteMutation.isPending ? 'Deleting…' : 'Delete Banner'}
        busy={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </AdminDashboardLayout>
  )
}
