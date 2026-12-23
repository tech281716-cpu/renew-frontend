export function sanitizeSafeRedirectPath(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/')) return null
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null
  if (trimmed.includes('\\') || trimmed.includes('://')) return null
  return trimmed
}

export function buildBuyerLoginPath(destinationPath = '/products') {
  const safe = sanitizeSafeRedirectPath(destinationPath)
  return safe ? `/login?next=${encodeURIComponent(safe)}` : '/login'
}
