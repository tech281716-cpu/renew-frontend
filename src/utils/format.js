export function formatINR(pricePaise) {
  if (!Number.isSafeInteger(pricePaise) || pricePaise < 0) return 'Price unavailable'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(pricePaise / 100)
}

export function inrToPaise(value) {
  const raw = String(value ?? '').trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null
  const [whole, frac = ''] = raw.split('.')
  const paise = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return Number.isSafeInteger(paise) && paise > 0 ? paise : null
}

export function paiseToInrInput(pricePaise) {
  if (!Number.isSafeInteger(pricePaise) || pricePaise <= 0) return ''
  const whole = Math.floor(pricePaise / 100)
  const frac = pricePaise % 100
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}
