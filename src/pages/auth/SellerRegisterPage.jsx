import { useState } from 'react'
import { AlertCircle, Info, Loader2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, registerSeller } from '@/api/auth.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { isValidEmail, validateStrongPassword } from '@/features/auth/authValidation.js'
import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'

const BUSINESS_TYPES = [
  ['proprietorship', 'Proprietorship'],
  ['partnership', 'Partnership'],
  ['llp', 'LLP'],
  ['private_limited', 'Private Limited'],
  ['public_limited', 'Public Limited'],
  ['other', 'Other'],
]

export function SellerRegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    storeName: '',
    businessName: '',
    businessType: 'proprietorship',
    gstin: '',
    stateCode: '',
    serviceRegion: '',
    supportEmail: '',
    supportPhone: '',
    password: '',
    confirmPassword: '',
  })
  const [touched, setTouched] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validateField(key, val, nextForm = form) {
    const trimmed = String(val || '').trim()
    if (key === 'fullName' && trimmed.length < 2) return 'Enter the owner’s full name (at least 2 characters).'
    if (key === 'email' && !isValidEmail(trimmed)) return 'Enter a work email address like ops@company.in.'
    if (key === 'phone' && trimmed && !/^[+0-9\-\s]{7,20}$/.test(trimmed)) return 'Enter a valid 7–20 digit phone number (e.g. +91 98765 43210).'
    if (key === 'storeName' && trimmed.length < 2) return 'Enter a storefront name (at least 2 characters).'
    if (key === 'businessName' && trimmed.length < 2) return 'Enter your legal business name (at least 2 characters).'
    if (key === 'gstin' && trimmed && !/^[0-9A-Za-z]{15}$/.test(trimmed)) return 'GSTIN must be 15 letters/digits (e.g. 27ABCDE1234F1Z5).'
    if (key === 'stateCode' && (trimmed.length < 2 || trimmed.length > 10)) return 'Enter a 2-letter state code (e.g. MH, KA, DL).'
    if (key === 'supportEmail' && trimmed && !isValidEmail(trimmed)) return 'Enter a valid support email like support@company.in.'
    if (key === 'supportPhone' && trimmed && !/^[+0-9\-\s]{7,20}$/.test(trimmed)) return 'Enter a valid 7–20 digit support phone number.'
    if (key === 'password') return validateStrongPassword(val)
    if (key === 'confirmPassword' && val !== nextForm.password) return 'Confirm password must match the password above.'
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
    const keys = ['fullName', 'phone', 'email', 'storeName', 'businessName', 'stateCode', 'gstin', 'supportEmail', 'supportPhone', 'password', 'confirmPassword']
    const idMap = {
      fullName: 'seller-full-name',
      phone: 'seller-phone',
      email: 'seller-reg-email',
      storeName: 'seller-store-name',
      businessName: 'seller-business-name',
      stateCode: 'seller-state-code',
      gstin: 'seller-gstin',
      supportEmail: 'seller-support-email',
      supportPhone: 'seller-support-phone',
      password: 'seller-reg-password',
      confirmPassword: 'seller-confirm-password',
    }
    const errors = {}
    for (const k of keys) {
      const err = validateField(k, form[k], form)
      if (err) errors[k] = err
    }
    setTouched(Object.fromEntries(keys.map((k) => [k, true])))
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
      await registerSeller({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        password: form.password,
        storeName: form.storeName.trim(),
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        ...(form.gstin.trim() ? { gstin: form.gstin.trim().toUpperCase() } : {}),
        stateCode: form.stateCode.trim().toUpperCase(),
        ...(form.serviceRegion.trim() ? { serviceRegion: form.serviceRegion.trim() } : {}),
        ...(form.supportEmail.trim() ? { supportEmail: form.supportEmail.trim() } : {}),
        ...(form.supportPhone.trim() ? { supportPhone: form.supportPhone.trim() } : {}),
      })
      navigate('/verify-email', {
        replace: true,
        state: {
          email: form.email.trim(),
          portal: 'seller',
        },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors)
        setFormError(err.message)
      } else {
        setFormError('Unable to complete seller registration. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Seller onboarding"
      title="Register your business on Green Hour Energy"
      subtitle="Create your seller account and business profile. Selling privileges activate only after admin verification."
      portalBadge="Seller Onboarding"
      asideTitle="Start your verified renewable energy storefront."
      asideBody="New seller accounts start in draft verification status. Business details and sample KYC review are required before publishing listings."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-banner is-info" role="note">
          <Info size={17} aria-hidden="true" />
          <span>
            New seller accounts start as <strong>draft</strong>. Business verification and Super Admin approval are required before selling privileges are enabled.
          </span>
        </div>

        {formError && (
          <div className="auth-banner is-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="auth-grid-2">
          <AuthField id="seller-full-name" label="Owner full name" error={fieldErrors.fullName} required>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="fullName"
                type="text"
                className={`auth-input${fieldErrors.fullName ? ' is-error' : ''}`}
                value={form.fullName}
                onChange={updateField('fullName')}
                autoComplete="name"
                placeholder="Meera Nair"
                required
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>

          <AuthField id="seller-phone" label="Phone (optional)" error={fieldErrors.phone}>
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
        </div>

        <AuthField id="seller-reg-email" label="Work email address" error={fieldErrors.email} required>
          {({ id, describedBy }) => (
            <input
              id={id}
              name="email"
              type="email"
              className={`auth-input${fieldErrors.email ? ' is-error' : ''}`}
              value={form.email}
              onChange={updateField('email')}
              autoComplete="email"
              placeholder="ops@sunvolt.in"
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={describedBy}
            />
          )}
        </AuthField>

        <div className="auth-grid-2">
          <AuthField id="seller-store-name" label="Store name" error={fieldErrors.storeName} required>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="storeName"
                type="text"
                className={`auth-input${fieldErrors.storeName ? ' is-error' : ''}`}
                value={form.storeName}
                onChange={updateField('storeName')}
                placeholder="SunVolt Energy"
                required
                aria-invalid={Boolean(fieldErrors.storeName)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>

          <AuthField id="seller-business-name" label="Legal business name" error={fieldErrors.businessName} required>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="businessName"
                type="text"
                className={`auth-input${fieldErrors.businessName ? ' is-error' : ''}`}
                value={form.businessName}
                onChange={updateField('businessName')}
                placeholder="SunVolt Energy Pvt Ltd"
                required
                aria-invalid={Boolean(fieldErrors.businessName)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>
        </div>

        <div className="auth-grid-2">
          <AuthField id="seller-business-type" label="Business type" error={fieldErrors.businessType} required>
            {({ id, describedBy }) => (
              <select
                id={id}
                name="businessType"
                className="auth-input"
                value={form.businessType}
                onChange={updateField('businessType')}
                aria-describedby={describedBy}
              >
                {BUSINESS_TYPES.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            )}
          </AuthField>

          <AuthField
            id="seller-state-code"
            label="State code"
            error={fieldErrors.stateCode}
            valid={Boolean(touched.stateCode && !fieldErrors.stateCode && form.stateCode.trim())}
            required
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                name="stateCode"
                type="text"
                autoComplete="address-level1"
                className={`auth-input${fieldErrors.stateCode ? ' is-error' : ''}`}
                value={form.stateCode}
                onChange={updateField('stateCode')}
                onBlur={blurField('stateCode')}
                placeholder="MH"
                maxLength={10}
                required
                aria-invalid={Boolean(fieldErrors.stateCode)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>
        </div>

        <div className="auth-grid-2">
          <AuthField id="seller-gstin" label="GSTIN (optional)" error={fieldErrors.gstin}>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="gstin"
                type="text"
                className={`auth-input${fieldErrors.gstin ? ' is-error' : ''}`}
                value={form.gstin}
                onChange={updateField('gstin')}
                placeholder="15-character GSTIN"
                maxLength={15}
                aria-invalid={Boolean(fieldErrors.gstin)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>

          <AuthField id="seller-service-region" label="Service region (optional)" error={fieldErrors.serviceRegion}>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="serviceRegion"
                type="text"
                className={`auth-input${fieldErrors.serviceRegion ? ' is-error' : ''}`}
                value={form.serviceRegion}
                onChange={updateField('serviceRegion')}
                placeholder="Maharashtra & Gujarat"
                aria-invalid={Boolean(fieldErrors.serviceRegion)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>
        </div>

        <div className="auth-grid-2">
          <AuthField id="seller-support-email" label="Support email (optional)" error={fieldErrors.supportEmail}>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="supportEmail"
                type="email"
                className={`auth-input${fieldErrors.supportEmail ? ' is-error' : ''}`}
                value={form.supportEmail}
                onChange={updateField('supportEmail')}
                placeholder="support@sunvolt.in"
                aria-invalid={Boolean(fieldErrors.supportEmail)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>

          <AuthField id="seller-support-phone" label="Support phone (optional)" error={fieldErrors.supportPhone}>
            {({ id, describedBy }) => (
              <input
                id={id}
                name="supportPhone"
                type="tel"
                className={`auth-input${fieldErrors.supportPhone ? ' is-error' : ''}`}
                value={form.supportPhone}
                onChange={updateField('supportPhone')}
                placeholder="+91 22 4000 1234"
                aria-invalid={Boolean(fieldErrors.supportPhone)}
                aria-describedby={describedBy}
              />
            )}
          </AuthField>
        </div>

        <PasswordInput
          id="seller-reg-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={updateField('password')}
          autoComplete="new-password"
          placeholder="Minimum 10 characters"
          hint="Use 10–128 characters with uppercase, lowercase, a digit, and a special character."
          error={fieldErrors.password}
        />

        <PasswordInput
          id="seller-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={updateField('confirmPassword')}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={fieldErrors.confirmPassword}
        />

        <button className="button button-amber auth-submit" type="submit" disabled={submitting}>
          {submitting && <Loader2 size={16} className="auth-spinner" aria-hidden="true" />}
          <span>{submitting ? 'Submitting registration…' : 'Register seller account'}</span>
        </button>

        <p className="auth-switch">
          Already registered as a seller? <Link to="/seller/login">Sign in to seller portal</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
