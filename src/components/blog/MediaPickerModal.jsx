import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Search, Upload, X } from 'lucide-react'
import { blogKeys, fetchBlogMedia, getProtectedMediaUrl, uploadBlogMedia } from '../../api/blogManager.js'

export function MediaPickerModal({ open, onClose, onSelect, title = 'Select Media Image' }) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [file, setFile] = useState(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [imageCredit, setImageCredit] = useState('')
  const [uploadError, setUploadError] = useState('')

  const mediaQuery = useQuery({
    queryKey: blogKeys.media({ q: search, page: 1, pageSize: 24 }),
    queryFn: () => fetchBlogMedia({ q: search, page: 1, pageSize: 24 }),
    enabled: open,
  })

  const uploadMutation = useMutation({
    mutationFn: uploadBlogMedia,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['blog-cms', 'media'] })
      setFile(null)
      setAltText('')
      setCaption('')
      setImageCredit('')
      setUploadError('')
      onSelect(created)
      onClose()
    },
    onError: (err) => {
      setUploadError(err.message || 'Upload failed.')
    },
  })

  if (!open) return null

  function handleFileChange(e) {
    const nextFile = e.target.files?.[0]
    if (!nextFile) return
    setUploadError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(nextFile.type)) {
      setUploadError('Only JPEG, PNG, and WebP images are allowed.')
      return
    }
    if (nextFile.size > 2 * 1024 * 1024) {
      setUploadError('Image must not exceed 2 MB.')
      return
    }
    setFile(nextFile)
    if (!altText) {
      setAltText(nextFile.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120))
    }
  }

  function handleUploadSubmit(e) {
    e.preventDefault()
    if (!file) {
      setUploadError('Choose an image file first.')
      return
    }
    if (!altText.trim() || altText.trim().length < 2) {
      setUploadError('Alt text (at least 2 characters) is required.')
      return
    }
    uploadMutation.mutate({
      file,
      altText: altText.trim(),
      caption: caption.trim(),
      imageCredit: imageCredit.trim(),
    })
  }

  const items = mediaQuery.data?.items || []

  return (
    <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dash-modal-card max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" className="button button-outline" onClick={onClose} aria-label="Close media picker">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleUploadSubmit} className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wide text-teal-900 flex items-center gap-1.5">
            <Upload size={14} aria-hidden="true" /> Quick Upload (JPEG, PNG, WebP · max 2 MB)
          </div>
          {uploadError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800" role="alert">
              {uploadError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="text-xs" />
            <input
              type="text"
              placeholder="Required alt text *"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              className="dash-input text-sm"
            />
            <input
              type="text"
              placeholder="Optional caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="dash-input text-sm"
            />
            <input
              type="text"
              placeholder="Optional image credit"
              value={imageCredit}
              onChange={(e) => setImageCredit(e.target.value)}
              className="dash-input text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="button button-navy" disabled={uploadMutation.isPending}>
              {uploadMutation.isPending ? 'Uploading…' : 'Upload & Select'}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2">
          <Search size={16} className="text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded media by filename or alt text…"
            className="dash-input w-full text-sm"
          />
        </div>

        {mediaQuery.isLoading && <p className="text-sm text-slate-600">Loading media library…</p>}
        {mediaQuery.isError && <p className="text-sm text-red-700">{mediaQuery.error?.message || 'Failed to load media.'}</p>}
        {!mediaQuery.isLoading && items.length === 0 && (
          <div className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-600">
            <ImagePlus size={24} className="mx-auto mb-2 text-slate-400" aria-hidden="true" />
            No media images found. Upload one above.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item)
                onClose()
              }}
              className="group text-left rounded-xl border border-slate-200 bg-white/80 p-2 hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <img
                src={getProtectedMediaUrl(item.id)}
                alt={item.altText}
                className="w-full h-28 object-cover rounded-lg mb-1.5"
                loading="lazy"
              />
              <div className="text-xs font-semibold text-slate-800 truncate">{item.originalFilename}</div>
              <div className="text-[11px] text-slate-500">{item.width}×{item.height}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
