import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { changeAuthPassword } from '@/api/auth.js'
import { ApiError } from '@/api/client.js'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { DashboardPageHeader } from '@/components/shared/DashboardPrimitives.jsx'
import { AUTH_QUERY_KEY, useAuth } from '@/context/AuthContext.jsx'
import { validateStrongPassword } from '@/features/auth/authValidation.js'
import { BlogManagerDashboardLayout } from '@/layouts/Dashboard/BlogManagerDashboardLayout.jsx'

export function BlogManagerSecurityPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const mustChange = Boolean(user?.mustChangePassword)

  const mutation = useMutation({
    mutationFn: changeAuthPassword,
    onSuccess: (data) => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
      queryClient.setQueryData(AUTH_QUERY_KEY, {
        user: data.user,
        sellerProfile: null,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setFieldErrors({})
      setFormError('')
      setSuccessMsg('Password updated successfully.')
      if (mustChange) {
        navigate('/blog-manager/dashboard', { replace: true })
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to update password right now.')
      }
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSuccessMsg('')
    const next = {}
    if (!currentPassword) next.currentPassword = 'Enter your current password.'
    const pwErr = validateStrongPassword(newPassword)
    if (pwErr) next.newPassword = pwErr
    if (newPassword !== confirmPassword) next.confirmPassword = 'Passwords do not match.'
    setFieldErrors(next)
    if (Object.keys(next).length > 0) return
    mutation.mutate({ currentPassword, newPassword, confirmPassword })
  }

  return (
    <BlogManagerDashboardLayout breadcrumbs={[{ label: 'Account security' }]}>
      <DashboardPageHeader
        title="Account security"
        description={`Signed in as ${user?.fullName || 'Blog Manager'} (${user?.email || '—'})`}
      />

      {mustChange && (
        <div className="dash-banner" role="alert">
          <div className="dash-banner-text">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>Temporary password change required</strong>
              <p>You must update your temporary password before accessing the Blog Manager dashboard.</p>
            </div>
          </div>
        </div>
      )}

      <section className="dash-panel" style={{ maxWidth: 600 }}>
        <h2>{mustChange ? 'Set your new password' : 'Change password'}</h2>
        {formError && (
          <div className="auth-alert is-error" role="alert">
            <AlertCircle size={17} />
            <span>{formError}</span>
          </div>
        )}
        {successMsg && (
          <div className="auth-alert is-success" role="status">
            <CheckCircle2 size={17} />
            <span>{successMsg}</span>
          </div>
        )}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <PasswordInput
            id="bm-cur-pw"
            label="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            error={fieldErrors.currentPassword}
            autoComplete="current-password"
            required
          />
          <PasswordInput
            id="bm-new-pw"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
            autoComplete="new-password"
            hint="At least 8 characters with uppercase, lowercase, number, and symbol."
            required
          />
          <PasswordInput
            id="bm-conf-pw"
            label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            autoComplete="new-password"
            required
          />
          <div>
            <button className="button button-amber" type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 size={15} className="auth-spin" />}
              <span>{mutation.isPending ? 'Updating password…' : 'Update password'}</span>
            </button>
          </div>
        </form>
      </section>
    </BlogManagerDashboardLayout>
  )
}
