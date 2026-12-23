import { useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, registerBuyer } from '@/api/auth.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { isValidEmail, validateStrongPassword } from '@/features/auth/authValidation.js'
import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'

export function BuyerRegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const nextParam = new URLSearchParams(location.search).get('next')
  const safeNext = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : null
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [touched, setTouched] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validateField(key, val, nextForm = form) {
    if (key === 'fullName' && String(val || '').trim().length < 2) {
      return 'Enter your full name (at least 2 characters).'
    }
    if (key === 'email' && !isValidEmail(String(val || ''))) {
      return 'Enter an email address like name@example.com.'
    }
    if (key === 'phone' && String(val || '').trim() && !/^[+0-9\-\s]{7,20}$/.test(String(val || '').trim())) {
      return 'Enter a valid 7–20 digit phone number (e.g. +91 98765 43210).'
    }
    if (key === 'password') {
      return validateStrongPassword(val)
    }
    if (key === 'confirmPassword' && val !== nextForm.password) {
      return 'Confirm password must match the password above.'
    }
    return ''
  }

  const updateField = (key) => (e) => {
    const val = e.target.value
    const nextForm = { ...form, [key]: val }
    setForm(nextForm)
    if (touched[key] || fieldErrors[key]) {
      const err = validateField(key, val, nextForm)
      setFieldErrors((prev) => ({ ...prev, [key]: err || undefined }))
    }
  }

  const blurField = (key) => () => {
    setTouched((prev) => ({ ...prev, [key]: true }))
    const err = validateField(key, form[key], form)
    setFieldErrors((prev) => ({ ...prev, [key]: err || undefined }))
  }

  function validate() {
    const keys = ['fullName', 'email', 'phone', 'password', 'confirmPassword']
    const idMap = {
      fullName: 'buyer-full-name',
      email: 'buyer-reg-email',
      phone: 'buyer-phone',
      password: 'buyer-reg-password',
      confirmPassword: 'buyer-confirm-password',
    }
    const errors = {}
    for (const k of keys) {
      const err = validateField(k, form[k], form)
      if (err) errors[k] = err
    }
    setTouched({ fullName: true, email: true, phone: true, password: true, confirmPassword: true })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      const firstKey = keys.find((k) => errors[k])
      const el = firstKey ? document.getElementById(idMap[firstKey]) : null
      el?.focus()
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      return false
    }
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await registerBuyer({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      })
      navigate('/verify-email', {
        replace: true,
        state: {
          email: form.email.trim(),
          portal: 'buyer',
          ...(safeNext ? { next: safeNext } : {}),
        },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to complete registration. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Customer registration"
      title="Create your Green Hour Energy account"
      subtitle="Join Green Hour Energy to explore solar panels, inverters, batteries, and verified sellers."
      portalBadge="Customer Account"
      asideTitle="Clean energy hardware, clearly presented."
      asideBody="Create a customer account to save delivery addresses and prepare for multi-seller checkout."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="auth-banner is-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <AuthField
          id="buyer-full-name"
          label="Full name"
          error={fieldErrors.fullName}
          valid={Boolean(touched.fullName && !fieldErrors.fullName && form.fullName.trim())}
          required
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              name="fullName"
              type="text"
              className={`auth-input${fieldErrors.fullName ? ' is-error' : ''}`}
              value={form.fullName}
              onChange={updateField('fullName')}
              onBlur={blurField('fullName')}
              autoComplete="name"
              placeholder="Aarav Sharma"
              required
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={describedBy}
            />
          )}
        </AuthField>

        <AuthField
          id="buyer-reg-email"
          label="Email address"
          error={fieldErrors.email}
          valid={Boolean(touched.email && !fieldErrors.email && form.email.trim())}
          required
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              name="email"
              type="email"
              className={`auth-input${fieldErrors.email ? ' is-error' : ''}`}
              value={form.email}
              onChange={updateField('email')}
              onBlur={blurField('email')}
              autoComplete="email"
              placeholder="aarav@example.com"
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={describedBy}
            />
          )}
        </AuthField>

        <AuthField
          id="buyer-phone"
          label="Phone number (optional)"
          error={fieldErrors.phone}
          valid={Boolean(touched.phone && !fieldErrors.phone && form.phone.trim())}
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              name="phone"
              type="tel"
              inputMode="numeric"
              className={`auth-input${fieldErrors.phone ? ' is-error' : ''}`}
              value={form.phone}
              onChange={updateField('phone')}
              onBlur={blurField('phone')}
              autoComplete="tel"
              placeholder="+91 98765 43210"
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={describedBy}
            />
          )}
        </AuthField>

        <PasswordInput
          id="buyer-reg-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={updateField('password')}
          onBlur={blurField('password')}
          valid={Boolean(touched.password && !fieldErrors.password && form.password)}
          autoComplete="new-password"
          placeholder="Minimum 10 characters"
          hint="Use 10–128 characters with uppercase, lowercase, a digit, and a special character."
          error={fieldErrors.password}
        />

        <PasswordInput
          id="buyer-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={updateField('confirmPassword')}
          onBlur={blurField('confirmPassword')}
          valid={Boolean(touched.confirmPassword && !fieldErrors.confirmPassword && form.confirmPassword)}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={fieldErrors.confirmPassword}
        />

        <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
          {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
          <span>{submitting ? 'Creating account…' : 'Create customer account'}</span>
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
