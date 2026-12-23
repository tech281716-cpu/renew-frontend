import { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '@/api/auth.js'
import { sanitizeSafeRedirectPath } from '@/features/auth/redirectSafety.js'
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext.jsx'
import { AuthField } from './AuthField.jsx'
import { PasswordInput } from './PasswordInput.jsx'

export function LoginForm({
  portal,
  submitLabel = 'Sign in',
  registerLink,
  alternatePortalLinks = [],
}) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const successNotice = location.state?.notice || ''
  const nextParam = new URLSearchParams(location.search).get('next')
  const safeNext =
    portal === 'buyer'
      ? sanitizeSafeRedirectPath(nextParam) || sanitizeSafeRedirectPath(location.state?.from)
      : null

  const [email, setEmail] = useState(() => (typeof location.state?.email === 'string' ? location.state.email : ''))
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validateField(key, val) {
    if (key === 'email') {
      const trimmedEmail = String(val || '').trim()
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return 'Enter an email address like name@example.com.'
      }
    }
    if (key === 'password' && !val) {
      return 'Enter your account password.'
    }
    return ''
  }

  function validateClient() {
    const nextErrors = {}
    const emailErr = validateField('email', email)
    const pwdErr = validateField('password', password)
    if (emailErr) nextErrors.email = emailErr
    if (pwdErr) nextErrors.password = pwdErr
    setTouched({ email: true, password: true })
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstId = nextErrors.email ? `${portal}-email` : `${portal}-password`
      const el = document.getElementById(firstId)
      el?.focus()
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      return false
    }
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!validateClient()) return

    setSubmitting(true)
    try {
      const data = await login({ email: email.trim(), password, portal })
    const defaultTarget =
        data.user.role === 'image_verifier' && data.user.mustChangePassword
          ? '/image-verifier/security'
          : data.user.role === 'buyer'
            ? '/products'
            : getDashboardPathForRole(data.user.role)
      const target = safeNext || defaultTarget
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_not_verified') {
        navigate('/verify-email', {
          replace: true,
          state: {
            email: email.trim(),
            portal,
            ...(safeNext ? { next: safeNext } : {}),
          },
        })
        return
      }
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to sign in right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {successNotice && (
        <div className="auth-banner is-success" role="status">
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>{successNotice}</span>
        </div>
      )}

      {formError && (
        <div className="auth-banner is-error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <AuthField
        id={`${portal}-email`}
        label="Email address"
        error={fieldErrors.email}
        valid={Boolean(touched.email && !fieldErrors.email && email.trim())}
        required
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            name="email"
            type="email"
            className={`auth-input${fieldErrors.email ? ' is-error' : ''}`}
            value={email}
            onChange={(e) => {
              const v = e.target.value
              setEmail(v)
              if (touched.email || fieldErrors.email) {
                const err = validateField('email', v)
                setFieldErrors((prev) => ({ ...prev, email: err || undefined }))
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, email: true }))
              const err = validateField('email', email)
              setFieldErrors((prev) => ({ ...prev, email: err || undefined }))
            }}
            autoComplete="email"
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={describedBy}
          />
        )}
      </AuthField>

      <PasswordInput
        id={`${portal}-password`}
        name="password"
        label="Password"
        value={password}
        onChange={(e) => {
          const v = e.target.value
          setPassword(v)
          if (touched.password || fieldErrors.password) {
            const err = validateField('password', v)
            setFieldErrors((prev) => ({ ...prev, password: err || undefined }))
          }
        }}
        error={fieldErrors.password}
        autoComplete="current-password"
      />

      {(portal === 'buyer' || portal === 'seller') && (
        <div className="auth-link-row">
          <Link
            className="auth-inline-link"
            to={portal === 'seller' ? '/forgot-password?portal=seller' : '/forgot-password'}
            state={{ email: email.trim() || undefined, portal }}
          >
            Forgot password?
          </Link>
        </div>
      )}

      <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
        {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
        <span>{submitting ? 'Signing in…' : submitLabel}</span>
      </button>

      {registerLink && (
        <p className="auth-switch">
          {registerLink.prompt}{' '}
          <Link to={safeNext ? `${registerLink.to}?next=${encodeURIComponent(safeNext)}` : registerLink.to}>
            {registerLink.label}
          </Link>
        </p>
      )}

      {alternatePortalLinks.length > 0 && (
        <div className="auth-alt-portals">
          {alternatePortalLinks.map((item) => (
            <Link key={item.to} to={item.to}>{item.label}</Link>
          ))}
        </div>
      )}
    </form>
  )
}
