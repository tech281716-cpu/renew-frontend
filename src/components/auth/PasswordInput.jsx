import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { AuthField } from './AuthField.jsx'

export function PasswordInput({
  ref,
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  autoComplete = 'current-password',
  placeholder = 'Enter your password',
  required = true,
  error,
  valid = false,
  hint,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <AuthField id={id} label={label} error={error} valid={valid} hint={hint} required={required}>
      {({ describedBy }) => (
        <div className="auth-password-wrap">
          <input
            ref={ref}
            id={id}
            name={name || id}
            type={visible ? 'text' : 'password'}
            className={`auth-input${error ? ' is-error' : ''}`}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            autoComplete={autoComplete}
            placeholder={placeholder}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
          />
          <button
            type="button"
            className="auth-password-toggle"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onClick={() => setVisible((prev) => !prev)}
          >
            <span className="icon-swap" key={visible ? 'hide' : 'show'}>
              {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </span>
          </button>
        </div>
      )}
    </AuthField>
  )
}
