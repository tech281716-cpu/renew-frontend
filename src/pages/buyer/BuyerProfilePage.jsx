import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail, Phone, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchBuyerProfile, updateBuyerProfile } from '@/api/buyer.js'
import { ApiError } from '@/api/client.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'

function getInitials(name, email) {
  const source = String(name || email || 'C').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function BuyerProfilePage() {
  const queryClient = useQueryClient()
  const { refreshSession } = useAuth()
  const profileQuery = useQuery({ queryKey: ['buyer', 'profile'], queryFn: fetchBuyerProfile })

  const [draft, setDraft] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.prf-entrance', {
        y: 12,
        opacity: 0,
        duration: MOTION_DURATIONS.normal,
        ease: MOTION_EASINGS.smooth,
        stagger: 0.06,
        clearProps: 'transform,opacity',
      })
    },
    { scope: pageRef },
  )

  const profile = profileQuery.data?.profile
  const fullName = draft?.fullName ?? (profile?.fullName || '')
  const phone = draft?.phone ?? (profile?.phone || '')

  const mutation = useMutation({
    mutationFn: updateBuyerProfile,
    onSuccess: async () => {
      setDraft(null)
      setErrorMessage('')
      setFieldErrors({})
      setStatusMessage('Profile updated successfully.')
      await queryClient.invalidateQueries({ queryKey: ['buyer'] })
      await refreshSession()
    },
    onError: (err) => {
      setStatusMessage('')
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setErrorMessage(err.message)
      } else {
        setErrorMessage('Unable to update profile.')
      }
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (mutation.isPending) return
    setStatusMessage('')
    setErrorMessage('')
    const errors = {}
    if (fullName.trim().length < 2) errors.fullName = 'Full name must be at least 2 characters.'
    if (phone.trim() && !/^[+0-9\-\s]{7,20}$/.test(phone.trim())) errors.phone = 'Enter a valid phone number.'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate({
      fullName: fullName.trim(),
      phone: phone.trim() || null,
    })
  }

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Profile' }]}>
      <div className="acc-page" ref={pageRef}>
        <div className="prf-entrance">
          <DashboardPageHeader
            title="Profile information"
            description="Manage your contact details. Email changes are disabled until verification is introduced."
          />
        </div>

        {profileQuery.isPending ? (
          <DashboardState state="loading" title="Loading profile" message="Fetching your personal details." />
        ) : profileQuery.isError ? (
          <DashboardState
            state="error"
            title="Could not load profile"
            message={profileQuery.error?.message}
            onRetry={() => profileQuery.refetch()}
          />
        ) : (
          <div className="prf-layout prf-entrance">
            <aside className="prf-card" aria-label="Account summary">
              <div className="flex items-center gap-3">
                <div className="acc-avatar" aria-hidden="true">
                  {getInitials(profile?.fullName, profile?.email)}
                </div>
                <div className="min-w-0">
                  <strong className="block text-base text-[var(--aw-navy)] truncate">
                    {profile?.fullName || 'Customer'}
                  </strong>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                    <ShieldCheck size={13} aria-hidden="true" />
                    {profile?.status ? `Account: ${profile.status}` : 'Active Buyer Account'}
                  </span>
                </div>
              </div>

              <div className="grid gap-2 text-xs text-[var(--aw-slate)] border-t border-[var(--mkt-border)] pt-3">
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-teal-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">{profile?.email || '—'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-teal-700 shrink-0" aria-hidden="true" />
                  <span>{profile?.phone || 'No phone number added'}</span>
                </div>
                <div className="flex items-start gap-2 text-[var(--aw-grey)]">
                  <Lock size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Registered email is read-only. To change your password, visit Account Security.</span>
                </div>
              </div>

              <div>
                <Link className="button button-outline text-xs" to="/account/security">
                  Manage password &amp; security
                </Link>
              </div>
            </aside>

            <section className="prf-card" aria-label="Edit profile form">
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

                <AuthField id="profile-email" label="Registered email (read-only)" hint="Email cannot be edited here.">
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      type="email"
                      className="auth-input"
                      value={profile?.email || ''}
                      readOnly
                      disabled
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>

                <AuthField id="profile-full-name" label="Full name" error={fieldErrors.fullName} required>
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="fullName"
                      type="text"
                      className={`auth-input${fieldErrors.fullName ? ' is-error' : ''}`}
                      value={fullName}
                      onChange={(e) => setDraft({ fullName: e.target.value, phone })}
                      required
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>

                <AuthField
                  id="profile-phone"
                  label="Phone number"
                  error={fieldErrors.phone}
                  hint="Optional contact number for order and delivery updates."
                >
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      name="phone"
                      type="tel"
                      className={`auth-input${fieldErrors.phone ? ' is-error' : ''}`}
                      value={phone}
                      onChange={(e) => setDraft({ fullName, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={describedBy}
                    />
                  )}
                </AuthField>

                <button className="button button-amber auth-submit" type="submit" disabled={mutation.isPending}>
                  {mutation.isPending && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
                  <span>{mutation.isPending ? 'Saving changes…' : 'Save changes'}</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </BuyerDashboardLayout>
  )
}
