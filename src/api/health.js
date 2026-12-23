export async function fetchHealth() {
  const response = await fetch('/api/v1/health', { headers: { Accept: 'application/json' } })
  const body = await response.json()
  if (!response.ok || body.success !== true) {
    throw new Error('Health check is unavailable')
  }
  return body.data
}
