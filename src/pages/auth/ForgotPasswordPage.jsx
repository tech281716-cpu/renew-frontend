import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, forgotPassword, resetPassword, verifyResetOtp } from '@/api/auth.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { OtpInput } from '@/components/auth/OtpInput.jsx'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { isValidEmail, validateStrongPassword } from '@/features/auth/authValidation.js'
import { useCountdown } from '@/hooks/useCountdown.js'
import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'

export function ForgotPasswordPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const queryPortal = new URLSearchParams(location.search).get('portal')
  const portal = queryPortal === 'seller' || location.state?.portal === 'seller' ? 'seller' : 'buyer'
  const loginPath = portal === 'seller' ? '/seller/login' : '/login'

  const [step, setStep] = useState(1)
  const [email, setEmail] = useState(() => (typeof location.state?.email === 'string' ? location.state.email : ''))
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  const newPasswordRef = useRef(null)
  const countdown = useCountdown(0)

  useEffect(() => {
    if (step === 3) {
      newPasswordRef.current?.focus()
    }
  }, [step])

  async function handleRequestSubmit(event) {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setFieldErrors({ email: 'Enter a valid email address.' })
      return
    }

    setSubmitting(true)
    try {
      await forgotPassword({ email: trimmedEmail })
      setEmail(trimmedEmail)
      setStatusNotice('If an active account exists for that email address, a 6-digit reset code has been sent.')
      countdown.start(60)
      setStep(2)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Unable to process your request right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    setFormError('')
    setResending(true)
    try {
      await forgotPassword({ email: email.trim() })
      countdown.start(60)
      setStatusNotice('If an active account exists for that email address, a new 6-digit reset code has been sent.')
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Unable to resend the reset code right now.')
      }
    } finally {
      setResending(false)
    }
  }

  async function handleVerifySubmit(event) {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    if (!/^\d{6}$/.test(otp)) {
      setFieldErrors({ otp: 'Enter the 6-digit verification code.' })
      return
    }

    setSubmitting(true)
    try {
      const data = await verifyResetOtp({ email: email.trim(), otp })
      setResetToken(data.resetToken)
      setStatusNotice('Code verified. Choose a strong new password below.')
      setStep(3)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Unable to verify the reset code. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetSubmit(event) {
    event.preventDefault()
    setFormError('')
    const nextErrors = {}
    const pwdError = validateStrongPassword(newPassword)
    if (pwdError) nextErrors.newPassword = pwdError
    if (confirmPassword !== newPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }
    setFieldErrors({})

    setSubmitting(true)
    try {
      await resetPassword({ resetToken, newPassword, confirmPassword })
      navigate(loginPath, {
        replace: true,
        state: {
          email: email.trim(),
          notice: 'Password updated. Sign in with your new password.',
        },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to update password. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const strengthHint = newPassword ? validateStrongPassword(newPassword) || 'Strong password.' : 'Use 10–128 characters with uppercase, lowercase, digit, and special character.'

  return (
    <AuthLayout
      eyebrow="Password recovery"
      title="Reset your password"
      subtitle="Verify your email with a one-time code, then set a new password for your Green Hour Energy account."
      portalBadge={portal === 'seller' ? 'Seller Recovery' : 'Customer Recovery'}
      asideTitle="Secure account recovery."
      asideBody="Resetting your password signs out all existing sessions so your account stays protected."
    >
      <div className="auth-step-indicator" aria-live="polite">
        <span>Step {step} of 3</span>
        <span>·</span>
        <span>{step === 1 ? 'Enter email' : step === 2 ? 'Verify code' : 'New password'}</span>
      </div>

      {statusNotice && (
        <div className="auth-banner is-success" role="status" aria-live="polite">
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {formError && (
        <div className="auth-banner is-error" role="alert" aria-live="assertive">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {step === 1 && (
        <form className="auth-form" onSubmit={handleRequestSubmit} noValidate>
          <AuthField id="forgot-email" label="Account email address" error={fieldErrors.email} required>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="email"
                type="email"
                className={`auth-input${fieldErrors.email ? ' is-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                required
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>

          <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
            {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
            <span>{submitting ? 'Sending code…' : 'Send reset code'}</span>
          </button>
        </form>
      )}

      {step === 2 && (
        <form className="auth-form" onSubmit={handleVerifySubmit} noValidate>
          <div className="auth-field">
            <span id="forgot-otp-label" className="auth-label">
              6-digit reset code <span className="auth-required" aria-hidden="true">*</span>
            </span>
            <OtpInput
              id="forgot-otp"
              value={otp}
              onChange={setOtp}
              disabled={submitting}
              hasError={Boolean(fieldErrors.otp)}
              autoFocus
              describedBy={fieldErrors.otp ? 'forgot-otp-error' : 'forgot-otp-hint'}
            />
            <p id="forgot-otp-hint" className="auth-hint">
              Enter the code sent to your email. Check your spam folder if it does not appear.
            </p>
            {fieldErrors.otp && (
              <p id="forgot-otp-error" className="auth-field-error" role="alert">
                {fieldErrors.otp}
              </p>
            )}
          </div>

          <div className="auth-resend-row">
            <span>Need another code?</span>
            <button
              type="button"
              className="auth-inline-link"
              disabled={countdown.isActive || resending || submitting}
              onClick={handleResend}
            >
              {resending
                ? 'Sending…'
                : countdown.isActive
                  ? `Resend available in ${countdown.secondsLeft}s`
                  : 'Resend code'}
            </button>
          </div>

          <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
            {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
            <span>{submitting ? 'Verifying…' : 'Verify code'}</span>
          </button>
        </form>
      )}

      {step === 3 && (
        <form className="auth-form" onSubmit={handleResetSubmit} noValidate>
          <PasswordInput
            ref={newPasswordRef}
            id="reset-new-password"
            name="newPassword"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
            hint={strengthHint}
            autoComplete="new-password"
          />

          <PasswordInput
            id="reset-confirm-password"
            name="confirmPassword"
            label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            autoComplete="new-password"
          />

          <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
            {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
            <span>{submitting ? 'Updating password…' : 'Update password'}</span>
          </button>
        </form>
      )}

      <p className="auth-switch">
        Remembered your password? <Link to={loginPath}>Back to sign in</Link>
      </p>
    </AuthLayout>
  )
}
