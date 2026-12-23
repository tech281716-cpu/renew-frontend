import { AlertCircle, Check } from 'lucide-react'

export function AuthField({
  id,
  label,
  error,
  valid = false,
  hint,
  required = false,
  children,
}) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        <span>{label}</span>
        {required && <span className="auth-required" aria-hidden="true">*</span>}
        {!error && valid && (
          <span className="auth-valid-check" aria-label="Valid">
            <Check size={13} aria-hidden="true" />
          </span>
        )}
      </label>
      {children({ id, errorId, hintId, describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined })}
      {hint && <p className="auth-hint" id={hintId}>{hint}</p>}
      {error && (
        <p className="auth-field-error" id={errorId} role="alert">
          <AlertCircle size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
