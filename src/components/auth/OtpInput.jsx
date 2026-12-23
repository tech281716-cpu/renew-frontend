import { useEffect, useRef } from 'react'

const OTP_LENGTH = 6

export function OtpInput({
  id = 'otp-code',
  value = '',
  onChange,
  disabled = false,
  hasError = false,
  autoFocus = false,
  describedBy,
}) {
  const inputRefs = useRef([])
  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] || '')

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus()
    }
  }, [autoFocus, disabled])

  function focusIndex(index) {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index))
    inputRefs.current[clamped]?.focus()
    inputRefs.current[clamped]?.select?.()
  }

  function updateAt(index, digitChar) {
    const next = [...digits]
    next[index] = digitChar
    onChange(next.join(''))
  }

  function handleChange(index, event) {
    const raw = event.target.value.replace(/\D/g, '')
    if (!raw) {
      updateAt(index, '')
      return
    }
    if (raw.length > 1) {
      const next = [...digits]
      for (let offset = 0; offset < raw.length && index + offset < OTP_LENGTH; offset += 1) {
        next[index + offset] = raw[offset]
      }
      onChange(next.join(''))
      focusIndex(Math.min(index + raw.length, OTP_LENGTH - 1))
      return
    }
    updateAt(index, raw)
    if (index < OTP_LENGTH - 1) {
      focusIndex(index + 1)
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        event.preventDefault()
        updateAt(index, '')
        return
      }
      if (index > 0) {
        event.preventDefault()
        updateAt(index - 1, '')
        focusIndex(index - 1)
      }
      return
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusIndex(index - 1)
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault()
      focusIndex(index + 1)
    }
  }

  function handlePaste(index, event) {
    const pasted = event.clipboardData?.getData('text')?.replace(/\D/g, '') || ''
    if (!pasted) return
    event.preventDefault()
    const startIdx = pasted.length >= OTP_LENGTH ? 0 : index
    const next = [...digits]
    for (let offset = 0; offset < pasted.length && startIdx + offset < OTP_LENGTH; offset += 1) {
      next[startIdx + offset] = pasted[offset]
    }
    onChange(next.join(''))
    focusIndex(Math.min(startIdx + pasted.length, OTP_LENGTH - 1))
  }

  return (
    <div className="auth-otp-grid" role="group" aria-labelledby={`${id}-label`}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el
          }}
          id={index === 0 ? id : `${id}-${index}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={OTP_LENGTH}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Verification digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          className={`auth-input auth-otp-box${hasError ? ' is-error' : ''}`}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  )
}
