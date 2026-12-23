import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { ApiError } from '@/api/client.js'
import { fetchSellerProfile, updateSellerProfile } from '@/api/seller.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

export function SellerProfilePage() {
  const queryClient = useQueryClient()
  const { refreshSession } = useAuth()
  const profileQuery = useQuery({ queryKey: ['seller', 'profile'], queryFn: fetchSellerProfile })

  const [draft, setDraft] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const p = profileQuery.data?.profile
  const storeName = draft?.storeName ?? (p?.storeName || '')
  const serviceRegion = draft?.serviceRegion ?? (p?.serviceRegion || '')
  const supportEmail = draft?.supportEmail ?? (p?.supportEmail || '')
  const supportPhone = draft?.supportPhone ?? (p?.supportPhone || '')

  const mutation = useMutation({
    mutationFn: updateSellerProfile,
    onSuccess: async () => {
      setDraft(null)
      setFieldErrors({})
      setErrorMessage('')
      setStatusMessage('Business contact profile updated.')
      await queryClient.invalidateQueries({ queryKey: ['seller'] })
      await refreshSession()
    },
    onError: (err) => {
      setStatusMessage('')
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setErrorMessage(err.message)
      } else {
        setErrorMessage('Unable to update seller profile.')
      }
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    setStatusMessage('')
    setErrorMessage('')
    const errors = {}
    if (storeName.trim().length < 2) errors.storeName = 'Store name must be at least 2 characters.'
    if (supportEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) {
      errors.supportEmail = 'Enter a valid support email address.'
    }
    if (supportPhone.trim() && !/^[+0-9\-\s]{7,20}$/.test(supportPhone.trim())) {
      errors.supportPhone = 'Enter a valid support phone number.'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate({
      storeName: storeName.trim(),
      serviceRegion: serviceRegion.trim() || null,
      supportEmail: supportEmail.trim() || null,
      supportPhone: supportPhone.trim() || null,
    })
  }

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Business profile' }]}>
      <DashboardPageHeader
        title="Business profile"
        description="Update store display and support contact details. Legal entity and verification fields are read-only."
      />

      {profileQuery.isPending ? (
        <DashboardState state="loading" title="Loading business profile" message="Fetching your seller profile." />
      ) : profileQuery.isError ? (
        <DashboardState state="error" title="Could not load business profile" message={profileQuery.error?.message} onRetry={() => profileQuery.refetch()} />
      ) : (
        <section className="dash-panel" style={{ maxWidth: 680 }}>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {statusMessage && (
              <div className="auth-banner is-success" role="status">
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="auth-banner is-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="auth-grid-2">
              <AuthField id="sp-business-name" label="Legal business name (read-only)">
                {({ id }) => <input id={id} className="auth-input" value={p?.businessName || ''} readOnly disabled />}
              </AuthField>
              <AuthField id="sp-kyc-status" label="KYC status (read-only)">
                {({ id }) => <input id={id} className="auth-input" value={p?.kycStatus || 'draft'} readOnly disabled />}
              </AuthField>
            </div>

            <div className="auth-grid-2">
              <AuthField id="sp-state-code" label="State code (read-only)">
                {({ id }) => <input id={id} className="auth-input" value={p?.stateCode || ''} readOnly disabled />}
              </AuthField>
              <AuthField id="sp-gstin" label="GSTIN (read-only)">
                {({ id }) => <input id={id} className="auth-input" value={p?.gstin || 'Not provided'} readOnly disabled />}
              </AuthField>
            </div>

            <AuthField id="sp-store-name" label="Store name" error={fieldErrors.storeName} required>
              {({ id, describedBy }) => (
                <input
                  id={id}
                  className={`auth-input${fieldErrors.storeName ? ' is-error' : ''}`}
                  value={storeName}
                  onChange={(e) => setDraft({ storeName: e.target.value, serviceRegion, supportEmail, supportPhone })}
                  required
                  aria-describedby={describedBy}
                />
              )}
            </AuthField>

            <AuthField id="sp-service-region" label="Service region" error={fieldErrors.serviceRegion}>
              {({ id }) => (
                <input
                  id={id}
                  className="auth-input"
                  value={serviceRegion}
                  onChange={(e) => setDraft({ storeName, serviceRegion: e.target.value, supportEmail, supportPhone })}
                  placeholder="e.g. Maharashtra & Gujarat"
                />
              )}
            </AuthField>

            <div className="auth-grid-2">
              <AuthField id="sp-support-email" label="Support email" error={fieldErrors.supportEmail}>
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    type="email"
                    className={`auth-input${fieldErrors.supportEmail ? ' is-error' : ''}`}
                    value={supportEmail}
                    onChange={(e) => setDraft({ storeName, serviceRegion, supportEmail: e.target.value, supportPhone })}
                    aria-describedby={describedBy}
                  />
                )}
              </AuthField>
              <AuthField id="sp-support-phone" label="Support phone" error={fieldErrors.supportPhone}>
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    type="tel"
                    className={`auth-input${fieldErrors.supportPhone ? ' is-error' : ''}`}
                    value={supportPhone}
                    onChange={(e) => setDraft({ storeName, serviceRegion, supportEmail, supportPhone: e.target.value })}
                    aria-describedby={describedBy}
                  />
                )}
              </AuthField>
            </div>

            <button className="button button-amber auth-submit" type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
              <span>{mutation.isPending ? 'Saving…' : 'Save business profile'}</span>
            </button>
          </form>
        </section>
      )}
    </SellerDashboardLayout>
  )
}
