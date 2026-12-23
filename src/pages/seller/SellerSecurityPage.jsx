import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api/client.js'
import { changeSellerPassword } from '@/api/seller.js'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { DashboardPageHeader } from '@/components/shared/DashboardPrimitives.jsx'
import { AUTH_QUERY_KEY } from '@/context/AuthContext.jsx'
import { validateStrongPassword } from '@/features/auth/authValidation.js'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

export function SellerSecurityPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')

  const mutation = useMutation({
    mutationFn: changeSellerPassword,
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
      navigate('/seller/login', {
        replace: true,
        state: { notice: 'Password updated. Sign in again to your seller workspace.' },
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
    <SellerDashboardLayout breadcrumbs={[{ label: 'Security' }]}>
      <DashboardPageHeader
        title="Account security"
        description="Update your seller password. Changing your password revokes all active sessions and signs you out."
      />

      <section className="dash-panel" style={{ maxWidth: 600 }}>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="auth-banner is-error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <PasswordInput
            id="seller-sec-current-password"
            name="currentPassword"
            label="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            error={fieldErrors.currentPassword}
            autoComplete="current-password"
          />

          <PasswordInput
            id="seller-sec-new-password"
            name="newPassword"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
            autoComplete="new-password"
            hint="Use 10–128 characters with uppercase, lowercase, a digit, and a special character."
          />

          <PasswordInput
            id="seller-sec-confirm-password"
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
    </SellerDashboardLayout>
  )
}
