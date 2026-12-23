export class ApiError extends Error {
  constructor(message, { status = 0, code = 'request_error', fieldErrors = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export async function apiRequest(url, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  let response
  try {
    response = await fetch(url, {
      credentials: 'include',
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection and try again.', {
      status: 0,
      code: 'network_error',
    })
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok || body?.success !== true) {
    const errorInfo = body?.error || {}
    const fallbackMessage =
      response.status === 429
        ? 'Too many attempts. Please wait a few minutes and try again.'
        : response.status >= 500
          ? 'The server encountered an unexpected error. Please try again.'
          : 'The request could not be completed.'

    throw new ApiError(errorInfo.message || fallbackMessage, {
      status: response.status,
      code: errorInfo.code || 'request_error',
      fieldErrors: errorInfo.fieldErrors || null,
    })
  }

  return body.data
}
