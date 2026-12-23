import { ApiError, apiRequest } from './client.js'

export { ApiError }

export async function fetchCurrentUser() {
  try {
    return await apiRequest('/api/v1/auth/me', { method: 'GET' })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null
    }
    throw err
  }
}

export function loginAccount({ email, password, portal }) {
  return apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, portal }),
  })
}

export function registerBuyer({ email, fullName, phone, password }) {
  return apiRequest('/api/v1/auth/buyer/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      fullName,
      ...(phone ? { phone } : {}),
      password,
    }),
  })
}

export function registerSeller(payload) {
  return apiRequest('/api/v1/auth/seller/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function logoutAccount() {
  return apiRequest('/api/v1/auth/logout', {
    method: 'POST',
  })
}

export function changeAuthPassword(payload) {
  return apiRequest('/api/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function requestEmailOtp({ email }) {
  return apiRequest('/api/v1/auth/verify-email/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function confirmEmailOtp({ email, otp }) {
  return apiRequest('/api/v1/auth/verify-email/confirm', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  })
}

export function forgotPassword({ email }) {
  return apiRequest('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function verifyResetOtp({ email, otp }) {
  return apiRequest('/api/v1/auth/forgot-password/verify', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  })
}

export function resetPassword({ resetToken, newPassword, confirmPassword }) {
  return apiRequest('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ resetToken, newPassword, confirmPassword }),
  })
}
