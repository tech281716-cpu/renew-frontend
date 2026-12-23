import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2, Lock, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { changeBuyerPassword } from '@/api/buyer.js'
import { ApiError } from '@/api/client.js'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { DashboardPageHeader } from '@/components/shared/DashboardPrimitives.jsx'
import { AUTH_QUERY_KEY } from '@/context/AuthContext.jsx'
import { validateStrongPassword } from '@/features/auth/authValidation.js'
import { BuyerDashboardLayout } from '@/layouts/Dashboard/BuyerDashboardLayout.jsx'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'

export function BuyerSecurityPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')

  const pageRef = useRef(null)
  const hasAnimated = useRef(false)

  useGSAP(
    () => {
      if (hasAnimated.current || prefersReducedMotion() || !pageRef.current) return
      hasAnimated.current = true
      gsap.from('.sec-entrance', {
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

  const mutation = useMutation({
    mutationFn: changeBuyerPassword,
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
      navigate('/login', {
        replace: true,
        state: { notice: 'Password updated. Sign in again with your new password.' },
      })
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to change password right now.')
      }
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (mutation.isPending) return
    setFormError('')
    const errors = {}
    if (!currentPassword) errors.currentPassword = 'Current password is required.'
    const pwdErr = validateStrongPassword(newPassword)
    if (pwdErr) errors.newPassword = pwdErr
    if (confirmPassword !== newPassword) errors.confirmPassword = 'Passwords do not match.'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    mutation.mutate({ currentPassword, newPassword })
  }

  return (
    <BuyerDashboardLayout breadcrumbs={[{ label: 'Security' }]}>
      <div className="acc-page" ref={pageRef}>
        <div className="sec-entrance">
          <DashboardPageHeader
            title="Account security"
            description="Update your password. Changing your password revokes all active sessions and signs you out."
          />
        </div>

        <div className="sec-layout sec-entrance">
          <section className="sec-card" aria-label="Change password form">
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="auth-banner is-error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <PasswordInput
                id="sec-current-password"
                name="currentPassword"
                label="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={fieldErrors.currentPassword}
                autoComplete="current-password"
              />

              <PasswordInput
                id="sec-new-password"
                name="newPassword"
                label="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={fieldErrors.newPassword}
                autoComplete="new-password"
                hint="Use 10–128 characters with uppercase, lowercase, a digit, and a special character."
              />

              <PasswordInput
                id="sec-confirm-password"
                name="confirmPassword"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={fieldErrors.confirmPassword}
                autoComplete="new-password"
              />

              <button className="button button-amber auth-submit" type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
                <span>{mutation.isPending ? 'Updating password…' : 'Update password'}</span>
              </button>
            </form>
          </section>

          <aside className="sec-card" aria-label="Password and session security guidance">
            <div className="flex items-center gap-2 text-[var(--aw-navy)]">
              <ShieldCheck size={18} className="text-teal-700 shrink-0" aria-hidden="true" />
              <strong className="text-sm">Password &amp; session policy</strong>
            </div>
            <ul className="sec-rule-list">
              <li>10 to 128 characters in length.</li>
              <li>At least one uppercase letter and one lowercase letter.</li>
              <li>At least one numeric digit and one special character.</li>
            </ul>
            <div className="flex items-start gap-2 rounded-lg border border-teal-200/70 bg-teal-50/60 p-3 text-xs text-[var(--aw-slate)]">
              <Lock size={14} className="text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                For your protection, updating your password immediately revokes all active sessions and redirects you to
                sign in again.
              </span>
            </div>
          </aside>
        </div>
      </div>
    </BuyerDashboardLayout>
  )
}
