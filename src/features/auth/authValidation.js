export function validateStrongPassword(password) {
  if (!password || password.length < 10 || password.length > 128) {
    return 'Password must be between 10 and 128 characters.'
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return 'Include uppercase, lowercase, digit, and special character.'
  }
  return ''
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}
