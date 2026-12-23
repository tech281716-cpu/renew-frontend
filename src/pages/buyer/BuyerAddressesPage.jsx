import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import {
  createBuyerAddress,
  deleteBuyerAddress,
  fetchBuyerAddresses,
  updateBuyerAddress,
} from '@/api/buyer.js'
import { ApiError } from '@/api/client.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'

const EMPTY_FORM = {
  label: '',
  recipientName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  stateCode: '',
  pincode: '',
  isDefault: false,
}

export function BuyerAddressesPage() {
  const queryClient = useQueryClient()
  const addressesQuery = useQuery({ queryKey: ['buyer', 'addresses'], queryFn: fetchBuyerAddresses })

  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [touched, setTouched] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.adr-entrance', {
        y: 12,
        opacity: 0,
        duration: MOTION_DURATIONS.normal,
        ease: MOTION_EASINGS.smooth,
        stagger: 0.05,
        clearProps: 'transform,opacity',
      })
    },
    { scope: pageRef },
  )

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['buyer', 'addresses'] })
    await queryClient.invalidateQueries({ queryKey: ['buyer', 'dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => (id ? updateBuyerAddress(id, payload) : createBuyerAddress(payload)),
    onSuccess: async (_, vars) => {
      setFormOpen(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      setFieldErrors({})
      setFormError('')
      setStatusMessage(vars?.id ? 'Delivery address updated.' : 'Delivery address saved.')
      await invalidate()
    },
    onError: (err) => {
      setStatusMessage('')
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to save address.')
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteBuyerAddress,
    onSuccess: async () => {
      setDeleteTarget(null)
      setStatusMessage('Delivery address removed.')
      await invalidate()
    },
  })

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError('')
    setStatusMessage('')
    setFormOpen(true)
  }

  const openEdit = (addr) => {
    setEditingId(addr.id)
    setForm({
      label: addr.label || '',
      recipientName: addr.recipientName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      stateCode: addr.stateCode,
      pincode: addr.pincode,
      isDefault: Boolean(addr.isDefault),
    })
    setFieldErrors({})
    setFormError('')
    setStatusMessage('')
    setFormOpen(true)
  }

  function validateAddressField(key, val) {
    const trimmed = String(val || '').trim()
    if (key === 'recipientName' && trimmed.length < 2) {
      return 'Enter the recipient’s full name (at least 2 characters).'
    }
    if (key === 'phone' && !/^[+0-9\-\s]{7,20}$/.test(trimmed)) {
      return 'Enter a valid 7–20 digit phone number (e.g. +91 98765 43210).'
    }
    if (key === 'line1' && trimmed.length < 4) {
      return 'Enter house/flat, street, and area (at least 4 characters).'
    }
    if (key === 'city' && trimmed.length < 2) {
      return 'Enter a city name (at least 2 characters).'
    }
    if (key === 'stateCode' && trimmed.length < 2) {
      return 'Enter a 2-letter state code (e.g. MH, KA, DL).'
    }
    if (key === 'pincode' && !/^[1-9][0-9]{5}$/.test(trimmed)) {
      return 'Enter a 6-digit PIN code starting with 1–9 (e.g. 411001).'
    }
    return ''
  }

  function updateAddressField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
    if (touched[key] || fieldErrors[key]) {
      const err = validateAddressField(key, value)
      setFieldErrors((prev) => ({ ...prev, [key]: err || undefined }))
    }
  }

  function blurAddressField(key) {
    setTouched((prev) => ({ ...prev, [key]: true }))
    const err = validateAddressField(key, form[key])
    setFieldErrors((prev) => ({ ...prev, [key]: err || undefined }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (saveMutation.isPending) return
    setFormError('')
    setStatusMessage('')
    const requiredKeys = ['recipientName', 'phone', 'pincode', 'line1', 'city', 'stateCode']
    const idMap = {
      recipientName: 'addr-recipient',
      phone: 'addr-phone',
      pincode: 'addr-pincode',
      line1: 'addr-line1',
      city: 'addr-city',
      stateCode: 'addr-state',
    }
    const errors = {}
    for (const k of requiredKeys) {
      const err = validateAddressField(k, form[k])
      if (err) errors[k] = err
    }
    setTouched({ recipientName: true, phone: true, pincode: true, line1: true, city: true, stateCode: true })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      const firstKey = requiredKeys.find((k) => errors[k])
      const el = firstKey ? document.getElementById(idMap[firstKey]) : null
      el?.focus()
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      return
    }

    saveMutation.mutate({
      id: editingId,
      payload: {
        label: form.label.trim() || null,
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim() || null,
        city: form.city.trim(),
        stateCode: form.stateCode.trim().toUpperCase(),
        pincode: form.pincode.trim(),
        isDefault: Boolean(form.isDefault),
      },
    })
  }

  const addresses = addressesQuery.data?.items || []

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Addresses' }]}>
      <div className="acc-page" ref={pageRef}>
        <div className="adr-entrance">
          <DashboardPageHeader
            title="Saved addresses"
            description="Manage Indian delivery addresses for checkout. Past orders retain their historical address snapshot."
            action={
              <button className="button button-amber" type="button" onClick={openCreate}>
                <Plus size={16} aria-hidden="true" />
                <span>Add address</span>
              </button>
            }
          />
        </div>

        {statusMessage && (
          <div className="auth-banner is-success" role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {formOpen && (
          <section className="adr-card adr-entrance" aria-labelledby="address-form-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="address-form-title" className="m-0 text-base font-extrabold text-[var(--aw-navy)]">
                {editingId ? 'Edit address' : 'Add delivery address'}
              </h2>
              <button className="button button-outline text-xs" type="button" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="auth-banner is-error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="auth-grid-2">
                <AuthField id="addr-label" label="Label (optional)" error={fieldErrors.label}>
                  {({ id }) => (
                    <input
                      id={id}
                      name="label"
                      type="text"
                      autoComplete="off"
                      className="auth-input"
                      value={form.label}
                      onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                      placeholder="Home / Office"
                    />
                  )}
                </AuthField>
                <AuthField
                  id="addr-recipient"
                  label="Recipient name"
                  error={fieldErrors.recipientName}
                  valid={Boolean(touched.recipientName && !fieldErrors.recipientName && form.recipientName.trim())}
                  required
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="recipientName"
                      type="text"
                      autoComplete="name"
                      placeholder="Aarav Sharma"
                      className={`auth-input${fieldErrors.recipientName ? ' is-error' : ''}`}
                      value={form.recipientName}
                      onChange={(e) => updateAddressField('recipientName', e.target.value)}
                      onBlur={() => blurAddressField('recipientName')}
                      required
                      aria-invalid={Boolean(fieldErrors.recipientName)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>
              </div>

              <div className="auth-grid-2">
                <AuthField
                  id="addr-phone"
                  label="Phone number"
                  error={fieldErrors.phone}
                  valid={Boolean(touched.phone && !fieldErrors.phone && form.phone.trim())}
                  required
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      className={`auth-input${fieldErrors.phone ? ' is-error' : ''}`}
                      value={form.phone}
                      onChange={(e) => updateAddressField('phone', e.target.value)}
                      onBlur={() => blurAddressField('phone')}
                      placeholder="+91 98765 43210"
                      required
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>
                <AuthField
                  id="addr-pincode"
                  label="PIN code"
                  error={fieldErrors.pincode}
                  valid={Boolean(touched.pincode && !fieldErrors.pincode && form.pincode.trim())}
                  required
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="pincode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      className={`auth-input${fieldErrors.pincode ? ' is-error' : ''}`}
                      value={form.pincode}
                      onChange={(e) => updateAddressField('pincode', e.target.value)}
                      onBlur={() => blurAddressField('pincode')}
                      placeholder="411001"
                      maxLength={6}
                      required
                      aria-invalid={Boolean(fieldErrors.pincode)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>
              </div>

              <AuthField
                id="addr-line1"
                label="Address line 1"
                error={fieldErrors.line1}
                valid={Boolean(touched.line1 && !fieldErrors.line1 && form.line1.trim())}
                required
              >
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    name="line1"
                    type="text"
                    autoComplete="street-address"
                    className={`auth-input${fieldErrors.line1 ? ' is-error' : ''}`}
                    value={form.line1}
                    onChange={(e) => updateAddressField('line1', e.target.value)}
                    onBlur={() => blurAddressField('line1')}
                    placeholder="House / Flat, Street, Area"
                    required
                    aria-invalid={Boolean(fieldErrors.line1)}
                    aria-describedby={describedBy}
                  />
                )}
              </AuthField>

              <AuthField id="addr-line2" label="Address line 2 (optional)" error={fieldErrors.line2}>
                {({ id }) => (
                  <input
                    id={id}
                    name="line2"
                    type="text"
                    autoComplete="address-line2"
                    className="auth-input"
                    value={form.line2}
                    onChange={(e) => setForm((f) => ({ ...f, line2: e.target.value }))}
                    placeholder="Landmark"
                  />
                )}
              </AuthField>

              <div className="auth-grid-2">
                <AuthField
                  id="addr-city"
                  label="City"
                  error={fieldErrors.city}
                  valid={Boolean(touched.city && !fieldErrors.city && form.city.trim())}
                  required
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      placeholder="Pune"
                      className={`auth-input${fieldErrors.city ? ' is-error' : ''}`}
                      value={form.city}
                      onChange={(e) => updateAddressField('city', e.target.value)}
                      onBlur={() => blurAddressField('city')}
                      required
                      aria-invalid={Boolean(fieldErrors.city)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>
                <AuthField
                  id="addr-state"
                  label="State code"
                  error={fieldErrors.stateCode}
                  valid={Boolean(touched.stateCode && !fieldErrors.stateCode && form.stateCode.trim())}
                  required
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="stateCode"
                      type="text"
                      autoComplete="address-level1"
                      className={`auth-input${fieldErrors.stateCode ? ' is-error' : ''}`}
                      value={form.stateCode}
                      onChange={(e) => updateAddressField('stateCode', e.target.value)}
                      onBlur={() => blurAddressField('stateCode')}
                      placeholder="MH"
                      maxLength={10}
                      required
                      aria-invalid={Boolean(fieldErrors.stateCode)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[var(--aw-navy)]">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                />
                <span>Set as default delivery address</span>
              </label>

              <button className="button button-amber auth-submit" type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
                <span>{saveMutation.isPending ? 'Saving…' : editingId ? 'Update address' : 'Save address'}</span>
              </button>
            </form>
          </section>
        )}

        {addressesQuery.isPending ? (
          <DashboardState state="loading" title="Loading addresses" message="Fetching your saved delivery addresses." />
        ) : addressesQuery.isError ? (
          <DashboardState
            state="error"
            title="Could not load addresses"
            message={addressesQuery.error?.message}
            onRetry={() => addressesQuery.refetch()}
          />
        ) : addresses.length === 0 ? (
          <DashboardState
            state="empty"
            title="No saved addresses yet"
            message="Add a delivery address so it is ready when you proceed to checkout."
          />
        ) : (
          <div className="adr-grid adr-entrance">
            {addresses.map((addr) => (
              <article className={`adr-card ${addr.isDefault ? 'is-default' : ''}`} key={addr.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin size={15} className="text-teal-700 shrink-0" aria-hidden="true" />
                    <strong className="text-sm text-[var(--aw-navy)] truncate">
                      {addr.label || addr.recipientName}
                    </strong>
                  </div>
                  {addr.isDefault && (
                    <span className="ord-badge is-success">
                      <Star size={11} aria-hidden="true" /> Default
                    </span>
                  )}
                </div>

                <p className="adr-body">
                  <strong className="text-[var(--aw-navy)]">{addr.recipientName}</strong> · {addr.phone}
                  <br />
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}
                  <br />
                  {addr.city}, {addr.stateCode} — {addr.pincode}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button className="button button-outline text-xs" type="button" onClick={() => openEdit(addr)}>
                    <Pencil size={13} aria-hidden="true" /> <span>Edit</span>
                  </button>
                  {!addr.isDefault && (
                    <button
                      className="button button-outline text-xs"
                      type="button"
                      disabled={saveMutation.isPending}
                      onClick={() => saveMutation.mutate({ id: addr.id, payload: { isDefault: true } })}
                    >
                      Set default
                    </button>
                  )}
                  <button
                    className="button button-outline text-xs"
                    type="button"
                    onClick={() => setDeleteTarget(addr)}
                  >
                    <Trash2 size={13} aria-hidden="true" /> <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete delivery address?"
          tone="danger"
          description={`Remove ${deleteTarget?.label || deleteTarget?.recipientName}'s address in ${deleteTarget?.city}?`}
          confirmLabel="Delete address"
          busy={deleteMutation.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        />
      </div>
    </BuyerDashboardLayout>
  )
}
