import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertTriangle, ExternalLink, ImagePlus, RefreshCw, Trash2, Upload } from 'lucide-react'
import {
  deleteSellerProductImage,
  replaceSellerProductImage,
  updateSellerProductImage,
  uploadSellerProductImage,
} from '@/api/seller.js'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'

const MAX_IMAGES = 5
const MIN_IMAGES = 2
const MAX_BYTES = 1_500_000
const MAX_TOTAL_BYTES = 7_500_000
const WARN_MIN_BYTES = 50_000
const PRIMARY_MIN_DIM = 1000
const ADDITIONAL_MIN_DIM = 800
const MAX_DIM = 4000
const RATIO_TOLERANCE = 0.03
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i

function formatAspect(width, height) {
  if (!width || !height) return 'unknown'
  return `${(width / height).toFixed(2)}:1`
}

function validateClientCandidate(file, dims, isPrimary) {
  if (!file || file.size === 0) {
    return `"${file?.name || 'file'}" is empty (0 bytes).`
  }
  const hasValidMime = file.type ? ALLOWED_MIME.has(file.type.toLowerCase()) : false
  const hasValidExt = ALLOWED_EXT_RE.test(file.name || '')
  if (!hasValidMime && !hasValidExt) {
    return `"${file.name}" has an unsupported format. Use JPG, JPEG, PNG, or WebP.`
  }
  if (file.size > MAX_BYTES) {
    return `"${file.name}" (${formatBytes(file.size)}) exceeds the maximum file size of 1.5 MB.`
  }
  if (!dims) return ''
  const { width, height } = dims
  const roleLabel = isPrimary ? 'Primary image' : 'Additional image'
  if (width > MAX_DIM || height > MAX_DIM) {
    return `"${file.name}" (${width}×${height} px) exceeds the maximum ${MAX_DIM}×${MAX_DIM} px limit.`
  }
  if (isPrimary) {
    if (width < PRIMARY_MIN_DIM || height < PRIMARY_MIN_DIM) {
      return `"${file.name}" (${width}×${height} px) cannot be used as Primary image: must be at least ${PRIMARY_MIN_DIM}×${PRIMARY_MIN_DIM} px.`
    }
    if (Math.abs(width / height - 1) > RATIO_TOLERANCE) {
      return `"${file.name}" (${width}×${height} px, ratio ${formatAspect(width, height)}) cannot be used as Primary image: must be 1:1 square.`
    }
  } else {
    if (width < ADDITIONAL_MIN_DIM || height < ADDITIONAL_MIN_DIM) {
      return `"${file.name}" (${width}×${height} px) is too small for an ${roleLabel}: minimum ${ADDITIONAL_MIN_DIM}×${ADDITIONAL_MIN_DIM} px required.`
    }
    const ratio = width / height
    const validAdditional = [1, 4 / 3, 3 / 4].some((target) => Math.abs(ratio - target) <= RATIO_TOLERANCE)
    if (!validAdditional) {
      return `"${file.name}" (${width}×${height} px, ratio ${formatAspect(width, height)}) has an unsupported aspect ratio: additional images must use 1:1, 4:3, or 3:4.`
    }
  }
  return ''
}

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return '—'
  const num = Number(bytes)
  if (num < 1024) return `${num} B`
  if (num < 1_000_000) return `${(num / 1024).toFixed(1)} KB`
  return `${(num / 1_000_000).toFixed(2)} MB`
}

function readImageDimensions(file) {
  return new Promise((resolve) => {
    if (typeof URL === 'undefined' || typeof Image === 'undefined' || typeof URL.createObjectURL !== 'function') {
      resolve(null)
      return
    }
    let settled = false
    const url = URL.createObjectURL(file)
    const img = new Image()
    const finish = (dims) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      URL.revokeObjectURL(url)
      resolve(dims)
    }
    const timer = window.setTimeout(() => finish(null), 250)
    img.onload = () => finish({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => finish(null)
    img.src = url
  })
}

export function ProductImageManager({ product, isEditable, onChanged, onBanner }) {
  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const [dragActive, setDragActive] = useState(false)
  const [altText, setAltText] = useState('')
  const [primaryNext, setPrimaryNext] = useState(false)
  const [replaceTarget, setReplaceTarget] = useState(null)
  const [queuedInfo, setQueuedInfo] = useState([])
  const [localFeedback, setLocalFeedback] = useState(null)

  const images = product?.images || []
  const totalBytes = images.reduce((sum, img) => sum + Number(img.sizeBytes || 0), 0)

  const uploadBatchMutation = useMutation({
    mutationFn: async (entries) => {
      let runningCount = images.length
      let runningBytes = totalBytes
      let uploadedCount = 0
      const warnings = []

      for (let i = 0; i < entries.length; i += 1) {
        const { file, dims } = entries[i]
        if (runningCount >= MAX_IMAGES) {
          throw new Error(`Maximum ${MAX_IMAGES} active images allowed per product.${uploadedCount > 0 ? ` (${uploadedCount} earlier image(s) saved.)` : ''}`)
        }
        if (runningBytes + file.size > MAX_TOTAL_BYTES) {
          throw new Error(`Adding "${file.name}" (${formatBytes(file.size)}) would exceed the 7.5 MB total product image limit.${uploadedCount > 0 ? ` (${uploadedCount} earlier image(s) saved.)` : ''}`)
        }
        const isPrimary = (primaryNext && i === 0) || runningCount === 0
        const preErr = validateClientCandidate(file, dims, isPrimary)
        if (preErr) {
          throw new Error(`${preErr}${uploadedCount > 0 ? ` (${uploadedCount} earlier image(s) saved.)` : ''}`)
        }
        if (file.size < WARN_MIN_BYTES) {
          warnings.push(`"${file.name}" is below 50 KB (${formatBytes(file.size)}); higher-resolution imagery is recommended.`)
        }
        try {
          await uploadSellerProductImage(product.id, { file, altText, isPrimary })
        } catch (err) {
          const dimText = dims ? ` (${dims.width}×${dims.height} px, ${formatAspect(dims.width, dims.height)})` : ''
          const roleText = isPrimary ? 'Primary image' : 'Additional image'
          const prefix = uploadedCount > 0 ? `Uploaded ${uploadedCount} image(s) before stopping at ` : ''
          throw new Error(`${prefix}"${file.name}"${dimText} [${roleText}]: ${err.message || 'Upload rejected (HTTP 422).'}`)
        }
        uploadedCount += 1
        runningCount += 1
        runningBytes += file.size
      }
      return { count: entries.length, warnings }
    },
    onSuccess: ({ count, warnings }) => {
      onChanged()
      setAltText('')
      setPrimaryNext(false)
      setQueuedInfo([])
      const msg =
        warnings.length > 0
          ? { type: 'success', text: `Uploaded ${count} image(s). Note: ${warnings.join(' ')}` }
          : { type: 'success', text: `Uploaded ${count} product image(s) for verification.` }
      setLocalFeedback(msg)
      onBanner(msg)
    },
    onError: (err) => {
      onChanged()
      const msg = { type: 'error', text: err.message || 'Image upload failed.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
  })

  const replaceMutation = useMutation({
    mutationFn: async ({ imageId, file, alt, isPrimary }) => {
      const dims = await readImageDimensions(file)
      const preErr = validateClientCandidate(file, dims, Boolean(isPrimary))
      if (preErr) {
        throw new Error(preErr)
      }
      try {
        return await replaceSellerProductImage(product.id, imageId, { file, altText: alt })
      } catch (err) {
        const dimText = dims ? ` (${dims.width}×${dims.height} px, ${formatAspect(dims.width, dims.height)})` : ''
        const roleText = isPrimary ? 'Primary image' : 'Additional image'
        throw new Error(`"${file.name}"${dimText} [${roleText}]: ${err.message || 'Replacement upload rejected (HTTP 422).'}`)
      }
    },
    onSuccess: () => {
      onChanged()
      setReplaceTarget(null)
      const msg = { type: 'success', text: 'Replacement image uploaded and queued for verification.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
    onError: (err) => {
      setReplaceTarget(null)
      const msg = { type: 'error', text: err.message || 'Could not replace image.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
  })

  const primaryMutation = useMutation({
    mutationFn: (imageId) => updateSellerProductImage(product.id, imageId, { isPrimary: true }),
    onSuccess: () => {
      onChanged()
      const msg = { type: 'success', text: 'Primary image updated.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
    onError: (err) => {
      const msg = { type: 'error', text: err.message || 'Could not update primary image.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (imageId) => deleteSellerProductImage(product.id, imageId),
    onSuccess: () => {
      onChanged()
      const msg = { type: 'success', text: 'Product image removed.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
    onError: (err) => {
      const msg = { type: 'error', text: err.message || 'Could not remove image.' }
      setLocalFeedback(msg)
      onBanner(msg)
    },
  })

  async function handleFilesSelected(fileList) {
    const files = [...(fileList || [])].filter(Boolean)
    if (files.length === 0) return

    setLocalFeedback(null)
    const entries = await Promise.all(
      files.map(async (f) => {
        const dims = await readImageDimensions(f)
        return { file: f, name: f.name, size: f.size, dims }
      }),
    )
    setQueuedInfo(entries)
    uploadBatchMutation.mutate(entries)
  }

  return (
    <section className="dash-panel" aria-labelledby="seller-images-heading">
      <div className="dash-panel-header">
        <div>
          <h2 id="seller-images-heading">
            4. Product images ({images.length} / {MAX_IMAGES})
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--aw-grey)' }}>
            Total active size: <strong>{formatBytes(totalBytes)}</strong> / 7.50 MB · Min {MIN_IMAGES} images required for submission
          </p>
        </div>
        {images.length < MIN_IMAGES && (
          <StatusBadge status="warning" label={`Add ${MIN_IMAGES - images.length} more image(s)`} />
        )}
      </div>

      <div
        style={{
          padding: '10px 14px',
          borderRadius: 12,
          background: 'rgb(255 255 255 / 45%)',
          border: '1px solid rgb(255 255 255 / 68%)',
          fontSize: 12.5,
          color: 'var(--aw-slate)',
          lineHeight: 1.55,
        }}
      >
        <strong>Image policy:</strong> JPG, JPEG, PNG, or WebP (WebP preferred) · Max 1.5 MB per image · 7.5 MB total ·
        Primary: min 1000×1000 px (1:1 square) · Additional: min 800×800 px (1:1, 4:3, or 3:4) · Max 4000×4000 px ·
        Recommended: 1600×1600 px, 150–500 KB (warning below 50 KB).
      </div>

      <input
        ref={replaceInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        aria-label="Replacement product image file"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file && replaceTarget) {
            setLocalFeedback(null)
            replaceMutation.mutate({
              imageId: replaceTarget.id,
              file,
              alt: replaceTarget.altText || product.title,
              isPrimary: Boolean(replaceTarget.isPrimary),
            })
          }
          e.target.value = ''
        }}
      />

      {!isEditable && localFeedback && (
        <div
          className={`auth-alert ${localFeedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}
          role={localFeedback.type === 'error' ? 'alert' : 'status'}
        >
          {localFeedback.text}
        </div>
      )}

      {isEditable && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragActive(false)
            handleFilesSelected(e.dataTransfer?.files)
          }}
          style={{
            border: `2px dashed ${dragActive ? '#159A92' : 'rgb(21 154 146 / 35%)'}`,
            borderRadius: 14,
            padding: 16,
            background: dragActive ? 'rgb(21 154 146 / 10%)' : 'rgb(255 255 255 / 38%)',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              aria-label="Product image file"
              style={{ display: 'none' }}
              onChange={(e) => {
                handleFilesSelected(e.target.files)
                e.target.value = ''
              }}
            />
            <button
              className="button button-amber"
              type="button"
              disabled={uploadBatchMutation.isPending || images.length >= MAX_IMAGES}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} aria-hidden="true" />
              <span>{uploadBatchMutation.isPending ? 'Uploading…' : 'Browse Images'}</span>
            </button>
            <span style={{ fontSize: 13, color: 'var(--aw-grey)' }}>
              or drag &amp; drop up to {Math.max(0, MAX_IMAGES - images.length)} image(s) here
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              className="auth-input"
              style={{ maxWidth: 220 }}
              placeholder="Alt text (optional)"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={images.length === 0 ? true : primaryNext}
                disabled={images.length === 0}
                onChange={(e) => setPrimaryNext(e.target.checked)}
              />
              {images.length === 0
                ? 'First uploaded image is automatically set as Primary (1:1 square, ≥1000×1000 px)'
                : 'Set first uploaded as Primary (1:1, ≥1000×1000)'}
            </label>
          </div>

          {localFeedback && (
            <div
              className={`auth-alert ${localFeedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}
              role={localFeedback.type === 'error' ? 'alert' : 'status'}
            >
              {localFeedback.text}
            </div>
          )}

          {queuedInfo.length > 0 && uploadBatchMutation.isPending && (
            <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
              {queuedInfo.map((q) => (
                <div key={q.name}>
                  Uploading {q.name} ({formatBytes(q.size)}
                  {q.dims ? `, ${q.dims.width}×${q.dims.height}` : ''})…
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {images.length === 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--aw-grey)' }}>
          <ImagePlus size={16} aria-hidden="true" />
          <span>No images uploaded yet. Upload 2–5 compliant images to submit for review.</span>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {images.map((img) => {
            const contentUrl = `/api/v1/seller/products/${product.id}/images/${img.id}/content`
            return (
              <div
                key={img.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgb(255 255 255 / 45%)',
                  border: '1px solid rgb(255 255 255 / 68%)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <img
                    src={contentUrl}
                    alt={img.altText || `Product image #${img.id}`}
                    style={{
                      width: 60,
                      height: 60,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid rgb(23 43 42 / 12%)',
                      background: '#fff',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                      <strong>{img.altText || `Image #${img.id}`}</strong>
                      {img.isPrimary && <StatusBadge status="active" label="Primary" />}
                      <StatusBadge status={img.status || 'pending'} />
                      {img.version > 1 && <StatusBadge status="neutral" label={`v${img.version}`} />}
                      {img.sizeWarning && (
                        <span className="dash-status-pill is-warning" title="Image is below 50 KB">
                          <AlertTriangle size={12} style={{ marginRight: 4 }} aria-hidden="true" />
                          &lt; 50 KB
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                      {img.width && img.height ? `${img.width}×${img.height} px` : 'Dimensions pending'} ·{' '}
                      {formatBytes(img.sizeBytes)} · {img.mimeType || 'image'}
                    </div>
                    {img.status === 'rejected' && (img.rejectionReason || img.reviewNote) && (
                      <div style={{ fontSize: 12, color: '#991B1B' }}>
                        Rejection reason: {img.rejectionReason || 'Rejected'}
                        {img.reviewNote ? ` — ${img.reviewNote}` : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <a className="button button-outline" href={contentUrl} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} aria-hidden="true" /> View
                  </a>
                  {isEditable && !img.isPrimary && (
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={primaryMutation.isPending}
                      onClick={() => primaryMutation.mutate(img.id)}
                    >
                      Set primary
                    </button>
                  )}
                  {(isEditable || (product?.status === 'pending_review' && img.status === 'rejected')) && (
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={replaceMutation.isPending}
                      onClick={() => {
                        setReplaceTarget(img)
                        replaceInputRef.current?.click()
                      }}
                    >
                      <RefreshCw size={14} aria-hidden="true" /> Replace
                    </button>
                  )}
                  {isEditable && (
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={deleteMutation.isPending}
                      aria-label={`Remove image ${img.altText || img.id}`}
                      onClick={() => deleteMutation.mutate(img.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
