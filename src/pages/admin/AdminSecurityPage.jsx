import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api/client.js'
import { changeAdminPassword } from '@/api/admin.js'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { DashboardPageHeader } from '@/components/shared/DashboardPrimitives.jsx'
import { AUTH_QUERY_KEY } from '@/context/AuthContext.jsx'
import { validateStrongPassword } from '@/features/auth/authValidation.js'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminSecurityPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')

  const mutation = useMutation({
    mutationFn: changeAdminPassword,
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
      navigate('/admin/login', {
        replace: true,
        state: { notice: 'Administrator password updated. Sign in again.' },
      })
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
    <AdminDashboardLayout breadcrumbs={[{ label: 'Security' }]}>
      <DashboardPageHeader
        title="Administrator security"
        description="Update your administrator password. Changing your password revokes all active sessions."
      />

      <section className="dash-panel" style={{ maxWidth: 600 }}>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{formError}</span></div>}

          <PasswordInput id="admin-sec-current" name="currentPassword" label="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} error={fieldErrors.currentPassword} />
          <PasswordInput id="admin-sec-new" name="newPassword" label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} error={fieldErrors.newPassword} autoComplete="new-password" hint="Use 10–128 characters with uppercase, lowercase, a digit, and a special character." />
          <PasswordInput id="admin-sec-confirm" name="confirmPassword" label="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={fieldErrors.confirmPassword} autoComplete="new-password" />

          <button className="button button-amber auth-submit" type="submit" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
            <span>{mutation.isPending ? 'Updating…' : 'Update password'}</span>
          </button>
        </form>
      </section>
    </AdminDashboardLayout>
  )
}
