import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  archiveSellerProduct,
  createSellerProduct,
  deleteSellerProductSpec,
  fetchSellerCatalogOptions,
  fetchSellerProductDetail,
  proposeSellerProductSubsidy,
  publishSellerProduct,
  removeSellerProductSubsidy,
  submitSellerProduct,
  unpublishSellerProduct,
  updateSellerProduct,
  updateSellerProductStock,
  upsertSellerProductSpec,
} from '@/api/seller.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { ProductImageManager } from '@/components/seller/ProductImageManager.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'
import { formatINR, inrToPaise, paiseToInrInput } from '@/utils/format.js'

const CAPACITY_UNITS = ['', 'W', 'kW', 'kWh', 'Ah', 'V', 'A']

export function SellerProductEditorPage() {
  const { id } = useParams()
  const isNew = !id
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [banner, setBanner] = useState(() => location.state?.createdBanner || null)
  const [submissionSummary, setSubmissionSummary] = useState(null)
  const [draftForm, setDraftForm] = useState(null)
  const [specForm, setSpecForm] = useState({ specKey: '', specValue: '', unit: '' })
  const [schemeId, setSchemeId] = useState('')
  const [stockDraft, setStockDraft] = useState(null)
  const [confirmArchive, setConfirmArchive] = useState(false)

  const optionsQuery = useQuery({
    queryKey: ['seller', 'catalog-options'],
    queryFn: fetchSellerCatalogOptions,
  })

  const productQuery = useQuery({
    queryKey: ['seller', 'product', id],
    queryFn: () => fetchSellerProductDetail(id),
    enabled: !isNew,
  })

  const product = productQuery.data
  const activeBanner = banner ?? (product?.status === 'draft' ? location.state?.createdBanner : null) ?? null
  const categories = optionsQuery.data?.categories || []
  const brands = optionsQuery.data?.brands || []
  const subsidySchemes = optionsQuery.data?.subsidies || []

  const form = draftForm ?? {
    title: product?.title || '',
    sku: product?.sku || '',
    categoryId: product?.categoryId ? String(product.categoryId) : '',
    brandId: product?.brandId ? String(product.brandId) : '',
    priceInr: product?.pricePaise ? paiseToInrInput(product.pricePaise) : '',
    stockOnHand: product ? String(product.stockOnHand ?? 0) : '0',
    warrantyMonths: product ? String(product.warrantyMonths ?? 12) : '12',
    capacityValue: product?.capacityValue !== null && product?.capacityValue !== undefined ? String(product.capacityValue) : '',
    capacityUnit: product?.capacityUnit || '',
    shortSummary: product?.shortSummary || '',
    description: product?.description || '',
  }
  const setForm = setDraftForm
  const stockInput = stockDraft ?? String(product?.stockOnHand ?? 0)
  const setStockInput = setStockDraft

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['seller', 'products'] })
    queryClient.invalidateQueries({ queryKey: ['seller', 'inventory'] })
    queryClient.invalidateQueries({ queryKey: ['seller', 'dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['seller', 'dashboard', 'summary'] })
    if (!isNew) queryClient.invalidateQueries({ queryKey: ['seller', 'product', id] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload) => (isNew ? createSellerProduct(payload) : updateSellerProduct(id, payload)),
    onSuccess: (data) => {
      invalidate()
      if (isNew) {
        setDraftForm(null)
        navigate(`/seller/products/${data.id}`, {
          replace: true,
          state: {
            createdBanner: {
              type: 'success',
              text: `Draft "${data.title}" (#${data.id}) saved! Step 2: Upload 2–5 compliant product images and add at least 1 technical specification below, then click Submit for review.`,
            },
          },
        })
      } else {
        setBanner({
          type: 'success',
          text: data.reapprovalRequired
            ? 'Material changes saved. Product status reset to draft for administrator re-approval.'
            : 'Product details saved.',
        })
      }
    },
    onError: (err) => setBanner({ type: 'error', text: err.message || 'Could not save product.' }),
  })

  const stockMutation = useMutation({
    mutationFn: (stockOnHand) => updateSellerProductStock(id, { stockOnHand }),
    onSuccess: () => { invalidate(); setBanner({ type: 'success', text: 'Stock updated.' }) },
    onError: (err) => setBanner({ type: 'error', text: err.message }),
  })

  const specMutation = useMutation({
    mutationFn: (payload) => upsertSellerProductSpec(id, payload),
    onSuccess: () => {
      invalidate()
      setSpecForm({ specKey: '', specValue: '', unit: '' })
      setBanner({ type: 'success', text: 'Specification saved.' })
    },
    onError: (err) => setBanner({ type: 'error', text: err.message }),
  })

  const deleteSpecMutation = useMutation({
    mutationFn: (specId) => deleteSellerProductSpec(id, specId),
    onSuccess: () => { invalidate(); setBanner({ type: 'success', text: 'Specification removed.' }) },
    onError: (err) => setBanner({ type: 'error', text: err.message }),
  })

  const subsidyMutation = useMutation({
    mutationFn: (sid) => proposeSellerProductSubsidy(id, Number(sid)),
    onSuccess: () => { invalidate(); setSchemeId(''); setBanner({ type: 'success', text: 'Subsidy association proposed for review.' }) },
    onError: (err) => setBanner({ type: 'error', text: err.message }),
  })

  const removeSubsidyMutation = useMutation({
    mutationFn: (sid) => removeSellerProductSubsidy(id, sid),
    onSuccess: () => { invalidate(); setBanner({ type: 'success', text: 'Subsidy association removed.' }) },
    onError: (err) => setBanner({ type: 'error', text: err.message }),
  })

  const lifecycleMutation = useMutation({
    mutationFn: (action) => {
      if (action === 'submit') return submitSellerProduct(id)
      if (action === 'publish') return publishSellerProduct(id)
      if (action === 'unpublish') return unpublishSellerProduct(id)
      return archiveSellerProduct(id)
    },
    onSuccess: (data, action) => {
      if (!isNew && data) {
        queryClient.setQueryData(['seller', 'product', id], data)
      }
      invalidate()
      setConfirmArchive(false)
      if (action === 'submit') {
        setSubmissionSummary({
          status: data.status,
          title: data.title,
        })
        setBanner({
          type: 'success',
          text: `Product "${data.title}" submitted for moderation (status: ${data.status}). Next step: Image Verifier reviews uploaded images, then Super Admin approves and publishes the listing.`,
        })
      } else if (action === 'publish') {
        setBanner({
          type: 'success',
          text: `Product "${data.title}" is now published and live on the Green Hour Energy marketplace.`,
        })
      } else {
        setBanner({ type: 'success', text: `Product ${action} completed (${data.status}).` })
      }
    },
    onError: (err) => {
      setConfirmArchive(false)
      setBanner({ type: 'error', text: err.message || 'Could not complete product action.' })
    },
  })

  function handleSave(e) {
    e.preventDefault()
    if (saveMutation.isPending) return
    setBanner(null)
    if (form.title.trim().length < 3) {
      setBanner({ type: 'error', text: 'Product title must be at least 3 characters.' })
      return
    }
    if (form.sku.trim().length < 2) {
      setBanner({ type: 'error', text: 'Seller SKU must be at least 2 characters.' })
      return
    }
    if (!Number(form.categoryId)) {
      setBanner({
        type: 'error',
        text: categories.length === 0
          ? 'No approved selling categories are available for your store. Request category approval first.'
          : 'Select an approved category before saving.',
      })
      return
    }
    const pricePaise = inrToPaise(form.priceInr)
    if (!pricePaise) {
      setBanner({ type: 'error', text: 'Enter a valid positive INR price (up to 2 decimal places).' })
      return
    }
    if (form.description.trim().length < 20) {
      setBanner({ type: 'error', text: 'Detailed description must be at least 20 characters.' })
      return
    }
    const payload = {
      title: form.title.trim(),
      sku: form.sku.trim().toUpperCase(),
      categoryId: Number(form.categoryId),
      brandId: form.brandId ? Number(form.brandId) : null,
      pricePaise,
      warrantyMonths: Number(form.warrantyMonths || 0),
      capacityValue: form.capacityValue ? Number(form.capacityValue) : null,
      capacityUnit: form.capacityUnit || null,
      shortSummary: form.shortSummary.trim() || null,
      description: form.description.trim(),
    }
    if (isNew) {
      payload.stockOnHand = Number(form.stockOnHand || 0)
    }
    saveMutation.mutate(payload)
  }

  const isEditable = isNew || ['draft', 'rejected', 'approved'].includes(product?.status)

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Products', to: '/seller/products' }, { label: isNew ? 'New product' : product?.title || `Product #${id}` }]}>
      <DashboardPageHeader
        title={isNew ? 'Create product draft' : product?.title || 'Manage product'}
        description={isNew ? 'Create a draft listing, then add specifications and product images before submitting.' : `SKU: ${product?.sku || ''} · Status: ${product?.status || ''}`}
        action={<Link className="button button-outline" to="/seller/products">Back to products</Link>}
      />

      {activeBanner && (
        <div
          className={`auth-alert ${activeBanner.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}
          role={activeBanner.type === 'error' ? 'alert' : 'status'}
        >
          {activeBanner.text}
        </div>
      )}

      {submissionSummary && (
        <section className="dash-panel" role="status" aria-live="polite">
          <div className="dash-panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={20} style={{ color: '#087F78', flexShrink: 0 }} aria-hidden="true" />
              <div>
                <h2 style={{ margin: 0 }}>Submitted for moderation</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--dash-muted)' }}>
                  Current status: <span className="dash-status-pill">{submissionSummary.status}</span> · Next stage:
                  Image Verifier reviews product images, followed by final Super Admin approval.
                </p>
              </div>
            </div>
            <Link className="button button-navy" to="/seller/products">
              Return to product list
            </Link>
          </div>
        </section>
      )}

      {!isNew && productQuery.isPending ? (
        <DashboardState state="loading" title="Loading product" message="Fetching product details, specifications, and media." />
      ) : !isNew && productQuery.isError ? (
        <DashboardState state="error" title="Could not load product" message={productQuery.error?.message} onRetry={() => productQuery.refetch()} />
      ) : (
        <>
          {isNew && (
            <section className="dash-panel" aria-labelledby="draft-prereq-images">
              <div className="dash-panel-header">
                <div>
                  <h2 id="draft-prereq-images">4. Product images (Unlocks after saving draft)</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--dash-muted)' }}>
                    Save Section 1 above as a draft to assign a Product ID. Once saved, you can immediately upload 2–5
                    compliant product images (Primary: 1:1 square, ≥1000×1000 px) and add technical specifications
                    before submitting for review.
                  </p>
                </div>
                <span className="dash-status-pill is-warning">
                  <ImagePlus size={13} style={{ marginRight: 5 }} aria-hidden="true" />
                  Save draft first
                </span>
              </div>
            </section>
          )}

          {!isNew && product && (
            <section className="dash-panel">
              <div className="dash-panel-header">
                <div>
                  <h2 style={{ margin: 0 }}>Moderation & publication</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--aw-grey)' }}>
                    Moderation: <span className="dash-status-pill">{product.status}</span> · Publication: <strong>{product.isPublished ? 'Published' : 'Unpublished'}</strong> · Price: <strong>{formatINR(product.pricePaise)}</strong>
                  </p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {['draft', 'rejected'].includes(product.status) && (
                    <button
                      className="button button-amber"
                      type="button"
                      disabled={lifecycleMutation.isPending || !product.completeness?.readyToSubmit}
                      onClick={() => lifecycleMutation.mutate('submit')}
                    >
                      {lifecycleMutation.isPending ? 'Submitting…' : 'Submit for review'}
                    </button>
                  )}
                  {product.status === 'approved' && !product.isPublished && (
                    <button className="button button-amber" type="button" disabled={lifecycleMutation.isPending} onClick={() => lifecycleMutation.mutate('publish')}>
                      Publish
                    </button>
                  )}
                  {product.status === 'approved' && product.isPublished && (
                    <button className="button button-outline" type="button" disabled={lifecycleMutation.isPending} onClick={() => lifecycleMutation.mutate('unpublish')}>
                      Unpublish
                    </button>
                  )}
                  {['draft', 'approved', 'rejected'].includes(product.status) && (
                    <button className="button button-outline" type="button" onClick={() => setConfirmArchive(true)}>
                      Archive
                    </button>
                  )}
                </div>
              </div>
              {product.status === 'pending_review' && (
                <div
                  className={`auth-alert ${product.images?.some((img) => img.status === 'rejected') ? 'auth-alert-error' : 'auth-alert-success'}`}
                  role="status"
                >
                  {product.images?.some((img) => img.status === 'rejected')
                    ? 'Action required: One or more images were rejected by the Image Verifier. Replace the rejected image(s) in Section 4 below so review can continue.'
                    : `Submitted for moderation (status: ${product.status}). Next stage: Image Verifier reviews uploaded images, followed by final Super Admin approval and publication.`}
                </div>
              )}
              {product.reviewNote && (
                <div className="auth-alert auth-alert-error">Administrator note: {product.reviewNote}</div>
              )}
              {!product.completeness?.readyToSubmit && (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>
                  Missing before submission: {product.completeness?.missing?.join(', ')}
                </p>
              )}
            </section>
          )}

          <section className="dash-panel">
            <h2>1. Product details & pricing (INR, tax-inclusive)</h2>
            {product?.status === 'approved' && (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>
                Updating price keeps approval intact. Changing title, category, brand, description, specifications, or images resets status to draft for re-approval.
              </p>
            )}
            <form className="auth-form" onSubmit={handleSave}>
              <div className="auth-grid-2">
                <AuthField id="prod-title" label="Product title" required>
                  {({ id: fid }) => <input id={fid} className="auth-input" value={form.title} disabled={!isEditable} onChange={(e) => setForm({ ...form, title: e.target.value })} required />}
                </AuthField>
                <AuthField id="prod-sku" label="Seller SKU" required>
                  {({ id: fid }) => <input id={fid} className="auth-input" value={form.sku} disabled={!isEditable} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />}
                </AuthField>
              </div>
              <div className="auth-grid-2">
                <AuthField id="prod-category" label="Category" required>
                  {({ id: fid }) => (
                    <div style={{ display: 'grid', gap: 6 }}>
                      <select
                        id={fid}
                        className="auth-input"
                        value={form.categoryId}
                        disabled={!isEditable || optionsQuery.isPending || categories.length === 0}
                        onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                        required
                      >
                        <option value="">
                          {optionsQuery.isPending
                            ? 'Loading approved categories…'
                            : categories.length === 0
                              ? 'No approved categories available'
                              : 'Select approved category'}
                        </option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      {optionsQuery.isError && (
                        <div className="auth-alert auth-alert-error" role="alert">
                          <span>Could not load categories ({optionsQuery.error?.message}). </span>
                          <button type="button" className="button button-outline text-xs" onClick={() => optionsQuery.refetch()}>
                            Retry
                          </button>
                        </div>
                      )}
                      {!optionsQuery.isPending && !optionsQuery.isError && categories.length === 0 && (
                        <div className="auth-alert auth-alert-error" role="status">
                          <span>
                            No approved selling categories are assigned to your store yet. Complete KYC verification and
                            request category approval before creating a product.{' '}
                          </span>
                          <Link className="font-semibold underline" to="/seller/categories">
                            Request category approval
                          </Link>
                          {' · '}
                          <Link className="font-semibold underline" to="/seller/verification">
                            Check KYC status
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </AuthField>
                <AuthField id="prod-brand" label="Brand (optional)">
                  {({ id: fid }) => (
                    <select id={fid} className="auth-input" value={form.brandId} disabled={!isEditable} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
                      <option value="">No brand</option>
                      {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  )}
                </AuthField>
              </div>
              <div className="auth-grid-2">
                <AuthField id="prod-price" label="Selling price (INR)" required>
                  {({ id: fid }) => <input id={fid} className="auth-input" inputMode="decimal" placeholder="14500.00" value={form.priceInr} disabled={!isEditable} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} required />}
                </AuthField>
                {isNew ? (
                  <AuthField id="prod-stock" label="Initial stock on hand" required>
                    {({ id: fid }) => <input id={fid} type="number" min="0" className="auth-input" value={form.stockOnHand} onChange={(e) => setForm({ ...form, stockOnHand: e.target.value })} required />}
                  </AuthField>
                ) : (
                  <AuthField id="prod-warranty" label="Warranty (months)" required>
                    {({ id: fid }) => <input id={fid} type="number" min="0" max="600" className="auth-input" value={form.warrantyMonths} disabled={!isEditable} onChange={(e) => setForm({ ...form, warrantyMonths: e.target.value })} required />}
                  </AuthField>
                )}
              </div>
              <div className="auth-grid-2">
                <AuthField id="prod-cap-val" label="Rated capacity value (optional)">
                  {({ id: fid }) => <input id={fid} type="number" step="0.01" min="0" className="auth-input" value={form.capacityValue} disabled={!isEditable} onChange={(e) => setForm({ ...form, capacityValue: e.target.value })} />}
                </AuthField>
                <AuthField id="prod-cap-unit" label="Capacity unit">
                  {({ id: fid }) => (
                    <select id={fid} className="auth-input" value={form.capacityUnit} disabled={!isEditable} onChange={(e) => setForm({ ...form, capacityUnit: e.target.value })}>
                      {CAPACITY_UNITS.map((u) => <option key={u || 'none'} value={u}>{u || 'None'}</option>)}
                    </select>
                  )}
                </AuthField>
              </div>
              <AuthField id="prod-summary" label="Short summary (optional)">
                {({ id: fid }) => <input id={fid} className="auth-input" value={form.shortSummary} disabled={!isEditable} onChange={(e) => setForm({ ...form, shortSummary: e.target.value })} />}
              </AuthField>
              <AuthField id="prod-desc" label="Detailed description (min 20 characters)" required>
                {({ id: fid }) => <textarea id={fid} className="auth-input" rows={4} value={form.description} disabled={!isEditable} onChange={(e) => setForm({ ...form, description: e.target.value })} required />}
              </AuthField>
              {isEditable && (
                <button className="button button-amber" type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? 'Saving…' : isNew ? 'Create draft' : 'Save product details'}
                </button>
              )}
            </form>
          </section>

          {isNew && (
            <section className="dash-panel" aria-labelledby="draft-prereq-images">
              <div className="dash-panel-header">
                <div>
                  <h2 id="draft-prereq-images">4. Product images (Unlocks after saving draft)</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--dash-muted)' }}>
                    Save Section 1 above as a draft to assign a Product ID. Once saved, you can immediately upload 2–5
                    compliant product images (Primary: 1:1 square, ≥1000×1000 px) and add technical specifications
                    before submitting for review.
                  </p>
                </div>
                <span className="dash-status-pill is-warning">
                  <ImagePlus size={13} style={{ marginRight: 5 }} aria-hidden="true" />
                  Save draft first
                </span>
              </div>
            </section>
          )}

          {!isNew && product && (
            <>
              <section className="dash-panel">
                <h2>2. Stock & inventory</h2>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>
                  Reserved: <strong>{product.reservedQty}</strong> · Available: <strong>{product.availableQty}</strong>
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <input type="number" min="0" className="auth-input" style={{ maxWidth: 160 }} aria-label="Stock on hand" value={stockInput} onChange={(e) => setStockInput(e.target.value)} disabled={product.status === 'archived'} />
                  <button className="button button-outline" type="button" disabled={stockMutation.isPending || product.status === 'archived'} onClick={() => stockMutation.mutate(Number(stockInput))}>
                    Update stock
                  </button>
                </div>
              </section>

              <section className="dash-panel">
                <h2>3. Technical specifications ({product.specifications?.length || 0})</h2>
                {isEditable && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <input className="auth-input" style={{ maxWidth: 180 }} placeholder="Spec (e.g. Rated Power)" value={specForm.specKey} onChange={(e) => setSpecForm({ ...specForm, specKey: e.target.value })} />
                    <input className="auth-input" style={{ maxWidth: 160 }} placeholder="Value (e.g. 550)" value={specForm.specValue} onChange={(e) => setSpecForm({ ...specForm, specValue: e.target.value })} />
                    <input className="auth-input" style={{ maxWidth: 110 }} placeholder="Unit (W)" value={specForm.unit} onChange={(e) => setSpecForm({ ...specForm, unit: e.target.value })} />
                    <button className="button button-outline" type="button" disabled={specMutation.isPending || !specForm.specKey || !specForm.specValue} onClick={() => specMutation.mutate(specForm)}>
                      <Plus size={14} /> Add spec
                    </button>
                  </div>
                )}
                {(product.specifications || []).map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--aw-border)', padding: '6px 0' }}>
                    <span><strong>{s.specKey}:</strong> {s.specValue} {s.unit || ''}</span>
                    {isEditable && (
                      <button className="button button-outline" type="button" onClick={() => deleteSpecMutation.mutate(s.id)}><Trash2 size={14} /></button>
                    )}
                  </div>
                ))}
              </section>

              <ProductImageManager
                product={product}
                isEditable={isEditable}
                onChanged={invalidate}
                onBanner={setBanner}
              />

              <section className="dash-panel">
                <h2>5. Subsidy scheme associations</h2>
                {isEditable && subsidySchemes.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <select className="auth-input" style={{ width: 'auto', maxWidth: '100%' }} value={schemeId} onChange={(e) => setSchemeId(e.target.value)} aria-label="Subsidy scheme">
                      <option value="">Select administrator-approved scheme</option>
                      {subsidySchemes.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.authority})</option>)}
                    </select>
                    <button className="button button-outline" type="button" disabled={!schemeId || subsidyMutation.isPending} onClick={() => subsidyMutation.mutate(schemeId)}>
                      Propose association
                    </button>
                  </div>
                )}
                {(product.subsidies || []).map((sub) => (
                  <div key={sub.schemeId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span>{sub.schemeName} · <span className="dash-status-pill">{sub.reviewStatus}</span></span>
                    {isEditable && (
                      <button className="button button-outline" type="button" onClick={() => removeSubsidyMutation.mutate(sub.schemeId)}>Remove</button>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmArchive}
        title="Archive product?"
        tone="danger"
        description="Archiving removes this product from active selling and publication while preserving historical order and reservation records."
        confirmLabel="Archive product"
        onCancel={() => setConfirmArchive(false)}
        onConfirm={() => lifecycleMutation.mutate('archive')}
      />
    </SellerDashboardLayout>
  )
}
