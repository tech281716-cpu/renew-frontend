import { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, confirmEmailOtp, requestEmailOtp } from '@/api/auth.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { OtpInput } from '@/components/auth/OtpInput.jsx'
import { isValidEmail } from '@/features/auth/authValidation.js'
import { sanitizeSafeRedirectPath } from '@/features/auth/redirectSafety.js'
import { useCountdown } from '@/hooks/useCountdown.js'
import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'

function maskEmail(email) {
  const trimmed = String(email || '').trim()
  const atIndex = trimmed.indexOf('@')
  if (atIndex <= 0) return trimmed
  const local = trimmed.slice(0, atIndex)
  const domain = trimmed.slice(atIndex + 1)
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`
  }
  return `${local[0]}${'*'.repeat(Math.min(5, local.length - 2))}${local[local.length - 1]}@${domain}`
}

export function VerifyEmailPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const stateEmail = typeof location.state?.email === 'string' ? location.state.email.trim() : ''
  const portal = location.state?.portal === 'seller' ? 'seller' : 'buyer'
  const safeNext = portal === 'buyer' ? sanitizeSafeRedirectPath(location.state?.next) : null

  const [email, setEmail] = useState(stateEmail)
  const [otp, setOtp] = useState('')
  const [emailError, setEmailError] = useState('')
  const [otpError, setOtpError] = useState('')
  const [formError, setFormError] = useState('')
  const [statusNotice, setStatusNotice] = useState(
    stateEmail ? `We sent a 6-digit verification code to ${maskEmail(stateEmail)}.` : '',
  )
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  const countdown = useCountdown(stateEmail ? 60 : 0)

  const loginPath = portal === 'seller'
    ? '/seller/login'
    : safeNext
      ? `/login?next=${encodeURIComponent(safeNext)}`
      : '/login'

  async function handleResend() {
    setFormError('')
    setEmailError('')
    const trimmed = email.trim()
    if (!isValidEmail(trimmed)) {
      setEmailError('Enter a valid email address.')
      return
    }
    setResending(true)
    try {
      await requestEmailOtp({ email: trimmed })
      countdown.start(60)
      setStatusNotice(`If an unverified account exists for ${maskEmail(trimmed)}, a fresh 6-digit code has been sent.`)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Unable to resend the verification code right now.')
      }
    } finally {
      setResending(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setEmailError('')
    setOtpError('')

    const trimmedEmail = email.trim()
    if (!isValidEmail(trimmedEmail)) {
      setEmailError('Enter a valid email address.')
      return
    }
    if (!/^\d{6}$/.test(otp)) {
      setOtpError('Enter the 6-digit verification code.')
      return
    }

    setSubmitting(true)
    try {
      await confirmEmailOtp({ email: trimmedEmail, otp })
      navigate(loginPath, {
        replace: true,
        state: {
          email: trimmedEmail,
          notice: 'Email verified, please sign in.',
        },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError('Unable to verify the code. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Email verification"
      title="Verify your email address"
      subtitle="Enter the 6-digit code sent to your inbox to activate your Green Hour Energy account."
      portalBadge={portal === 'seller' ? 'Seller Verification' : 'Customer Verification'}
      asideTitle="One quick check before you begin."
      asideBody="Email verification protects your account, orders, and seller onboarding against unauthorized access."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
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

        {stateEmail ? (
          <div className="auth-banner is-info" role="note">
            <MailCheck size={17} aria-hidden="true" />
            <span>
              Verifying <strong>{maskEmail(stateEmail)}</strong>. Check your spam or junk folder if the email does not arrive within a minute.
            </span>
          </div>
        ) : (
          <AuthField id="verify-email-input" label="Email address" error={emailError} required>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="email"
                type="email"
                className={`auth-input${emailError ? ' is-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                required
                aria-invalid={Boolean(emailError)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>
        )}

        <div className="auth-field">
          <span id="verify-otp-label" className="auth-label">
            6-digit verification code <span className="auth-required" aria-hidden="true">*</span>
          </span>
          <OtpInput
            id="verify-otp"
            value={otp}
            onChange={setOtp}
            disabled={submitting}
            hasError={Boolean(otpError)}
            autoFocus={Boolean(stateEmail)}
            describedBy={otpError ? 'verify-otp-error' : 'verify-otp-hint'}
          />
          <p id="verify-otp-hint" className="auth-hint">
            Codes expire after 10 minutes. Check your spam folder if you do not see the email.
          </p>
          {otpError && (
            <p id="verify-otp-error" className="auth-field-error" role="alert">
              {otpError}
            </p>
          )}
        </div>

        <div className="auth-resend-row">
          <span>Didn&apos;t receive a code?</span>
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
          <span>{submitting ? 'Verifying…' : 'Verify email'}</span>
        </button>

        <p className="auth-switch">
          Already verified? <Link to={loginPath}>Return to sign in</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
