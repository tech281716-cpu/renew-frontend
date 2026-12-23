import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, Trash2, Upload } from 'lucide-react'
import {
  blogKeys,
  deleteBlogMedia,
  fetchBlogMedia,
  getProtectedMediaUrl,
  updateBlogMedia,
  uploadBlogMedia,
} from '../../api/blogManager.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogMediaLibraryPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [dragging, setDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [imageCredit, setImageCredit] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [editingItem, setEditingItem] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl)
      }
    }
  }, [previewObjectUrl])

  const mediaQuery = useQuery({
    queryKey: blogKeys.media({ page, pageSize: 24, q: q.trim() }),
    queryFn: () => fetchBlogMedia({ page, pageSize: 24, q: q.trim() }),
  })

  const uploadMutation = useMutation({
    mutationFn: uploadBlogMedia,
    onSuccess: () => {
      setSelectedFile(null)
      setPreviewObjectUrl(null)
      setAltText('')
      setCaption('')
      setImageCredit('')
      setUploadError('')
      queryClient.invalidateQueries({ queryKey: ['blog-cms', 'media'] })
    },
    onError: (err) => setUploadError(err.message || 'Upload failed.'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateBlogMedia(id, payload),
    onSuccess: () => {
      setEditingItem(null)
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['blog-cms', 'media'] })
    },
    onError: (err) => setActionError(err.message || 'Could not update metadata.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteBlogMedia(id),
    onSuccess: () => {
      setDeleteTarget(null)
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['blog-cms', 'media'] })
    },
    onError: (err) => {
      setDeleteTarget(null)
      setActionError(err.message || 'Could not delete media.')
    },
  })

  function acceptFile(file) {
    if (!file) return
    setUploadError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Only JPEG, PNG, and WebP images are supported.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Image must not exceed 2 MB.')
      return
    }
    setSelectedFile(file)
    setPreviewObjectUrl(URL.createObjectURL(file))
    if (!altText) {
      setAltText(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120))
    }
  }

  function handleUpload(e) {
    e.preventDefault()
    if (!selectedFile) {
      setUploadError('Please select or drop an image file first.')
      return
    }
    if (!altText.trim() || altText.trim().length < 2) {
      setUploadError('Alt text (at least 2 characters) is required.')
      return
    }
    uploadMutation.mutate({
      file: selectedFile,
      altText: altText.trim(),
      caption: caption.trim(),
      imageCredit: imageCredit.trim(),
    })
  }

  const items = mediaQuery.data?.items || []
  const total = mediaQuery.data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / 24))

  return (
    <BlogManagerDashboardLayout breadcrumbs={[{ label: 'Media Library' }]}>
      <DashboardPageHeader
        title="Editorial Media Library"
        description="Upload and manage cover and inline article images (JPEG, PNG, WebP · max 2 MB · 1600×900 recommended for covers)."
      />

      {actionError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {actionError}
        </div>
      )}

      <form onSubmit={handleUpload} className="cms-card mb-5 space-y-3">
        <div
          className={`cms-dropzone ${dragging ? 'is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            acceptFile(e.dataTransfer.files?.[0])
          }}
        >
          <Upload size={22} className="mx-auto mb-1.5 text-teal-700" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800">Drag and drop an image here, or browse below</p>
          <p className="text-xs text-slate-500 mt-0.5">JPEG, PNG, WebP · up to 2 MB · validated server-side</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => acceptFile(e.target.files?.[0])}
            className="mt-3 text-xs"
            aria-label="Choose image file"
          />
        </div>

        {previewObjectUrl && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/70 p-2.5">
            <img src={previewObjectUrl} alt="Selected upload preview" className="w-20 h-14 object-cover rounded-lg" />
            <div className="text-xs text-slate-700">
              <div className="font-semibold">{selectedFile?.name}</div>
              <div>{Math.round((selectedFile?.size || 0) / 1024)} KB</div>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800" role="alert">
            {uploadError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Required alt text *"
            className="dash-input text-sm"
            aria-label="Alt text"
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Optional caption"
            className="dash-input text-sm"
            aria-label="Caption"
          />
          <input
            type="text"
            value={imageCredit}
            onChange={(e) => setImageCredit(e.target.value)}
            placeholder="Optional image credit"
            className="dash-input text-sm"
            aria-label="Image credit"
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" className="button button-amber" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? 'Uploading & Verifying…' : 'Upload Image'}
          </button>
        </div>
      </form>

      <div className="cms-card mb-5 flex items-center gap-2">
        <Search size={15} className="text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          placeholder="Search media by filename, alt text, or caption…"
          className="dash-input w-full text-sm"
          aria-label="Search media library"
        />
      </div>

      {mediaQuery.isLoading && <DashboardState state="loading" title="Loading media" message="Fetching uploaded media assets…" />}
      {mediaQuery.isError && (
        <DashboardState state="error" title="Error loading media" message={mediaQuery.error?.message} onRetry={() => mediaQuery.refetch()} />
      )}
      {!mediaQuery.isLoading && items.length === 0 && (
        <DashboardState state="empty" title="No media uploaded" message="Upload images above to use as article covers or inline illustrations." />
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="cms-media-grid">
            {items.map((item) => (
              <div key={item.id} className="cms-card flex flex-col gap-2.5 p-3">
                <img
                  src={getProtectedMediaUrl(item.id)}
                  alt={item.altText}
                  className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  loading="lazy"
                />
                <div className="text-xs space-y-0.5 min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{item.originalFilename}</div>
                  <div className="text-slate-500">
                    {item.width}×{item.height} · {Math.round(item.sizeBytes / 1024)} KB · {item.mimeType}
                  </div>
                  <div className="text-slate-600 truncate">Alt: {item.altText}</div>
                  <div className="text-slate-500">Used in {item.revisionRefCount} revision(s)</div>
                </div>
                <div className="flex gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    className="button button-outline text-xs flex-1"
                    onClick={() => setEditingItem({ ...item })}
                  >
                    Edit Info
                  </button>
                  <button
                    type="button"
                    className="button button-outline text-xs text-red-700 border-red-200"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.originalFilename}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button type="button" className="button button-outline text-xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </button>
                <button type="button" className="button button-outline text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {editingItem && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit media metadata">
          <div className="dash-modal-card space-y-3">
            <h2 className="text-base font-bold text-slate-900">Edit Media Metadata</h2>
            <input
              type="text"
              value={editingItem.altText}
              onChange={(e) => setEditingItem((m) => ({ ...m, altText: e.target.value }))}
              placeholder="Alt text *"
              className="dash-input w-full text-sm"
            />
            <input
              type="text"
              value={editingItem.caption || ''}
              onChange={(e) => setEditingItem((m) => ({ ...m, caption: e.target.value }))}
              placeholder="Caption"
              className="dash-input w-full text-sm"
            />
            <input
              type="text"
              value={editingItem.imageCredit || ''}
              onChange={(e) => setEditingItem((m) => ({ ...m, imageCredit: e.target.value }))}
              placeholder="Image credit"
              className="dash-input w-full text-sm"
            />
            <div className="dash-modal-actions">
              <button type="button" className="button button-outline" onClick={() => setEditingItem(null)}>Cancel</button>
              <button
                type="button"
                className="button button-navy"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    id: editingItem.id,
                    payload: {
                      altText: editingItem.altText.trim(),
                      caption: editingItem.caption?.trim() || null,
                      imageCredit: editingItem.imageCredit?.trim() || null,
                    },
                  })
                }
              >
                {updateMutation.isPending ? 'Saving…' : 'Save Metadata'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete media asset?"
        tone="danger"
        description={`"${deleteTarget?.originalFilename}" will be removed if it is not referenced by any article revision.`}
        confirmLabel="Delete Media"
        busy={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
      />
    </BlogManagerDashboardLayout>
  )
}
