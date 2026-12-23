import { COMPARE_FEEDBACK, MAX_COMPARE_PRODUCTS } from './comparison.constants.js'

export function extractCompareReference(product) {
  if (!product || typeof product !== 'object') return null
  if (product.isVisible === false) return null
  if (product.status && product.status !== 'approved') return null

  const id = Number(product.id)
  const slug = typeof product.slug === 'string' ? product.slug.trim() : ''
  const categorySlug = typeof product.categorySlug === 'string' ? product.categorySlug.trim() : ''

  if (!Number.isSafeInteger(id) || id <= 0 || !slug || !categorySlug) {
    return null
  }
  return { id, slug, categorySlug }
}

export function evaluateAddProduct(currentRefs, product) {
  const ref = extractCompareReference(product)
  if (!ref) {
    return { ok: false, ...COMPARE_FEEDBACK.invalid_product, ref: null }
  }
  if (currentRefs.some((item) => item.id === ref.id || item.slug === ref.slug)) {
    return { ok: false, ...COMPARE_FEEDBACK.already_selected, ref }
  }
  if (currentRefs.length > 0 && currentRefs[0].categorySlug !== ref.categorySlug) {
    return { ok: false, ...COMPARE_FEEDBACK.category_mismatch, ref }
  }
  if (currentRefs.length >= MAX_COMPARE_PRODUCTS) {
    return { ok: false, ...COMPARE_FEEDBACK.max_reached, ref }
  }
  return { ok: true, ...COMPARE_FEEDBACK.added, ref }
}

export function normalizeSpecKey(key) {
  return String(key ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

export function formatCapacity(capacityValue, capacityUnit) {
  if (capacityValue === null || capacityValue === undefined || capacityValue === '') return '—'
  const num = Number(capacityValue)
  if (!Number.isFinite(num)) return String(capacityValue)
  const unit = capacityUnit ? String(capacityUnit).trim() : ''
  return unit ? `${num} ${unit}` : String(num)
}

export function formatWarranty(warrantyMonths) {
  const months = Number(warrantyMonths)
  if (!Number.isFinite(months) || months <= 0) return '—'
  if (months >= 12 && months % 12 === 0) {
    const years = months / 12
    return `${years} ${years === 1 ? 'Year' : 'Years'}`
  }
  return `${months} ${months === 1 ? 'Month' : 'Months'}`
}

/**
 * Only W/kW and Wh/kWh are convertible.
 * All other units (V, VA, Ah, %, etc.) are compared strictly as raw normalized text.
 */
export function parseComparableSpecValue(specValue, specUnit = '') {
  const rawValue = String(specValue ?? '').trim()
  const rawUnit = String(specUnit ?? '').trim()
  if (!rawValue) {
    return {
      display: '—',
      comparable: false,
      status: 'missing',
      dimension: null,
      canonicalNumber: null,
      rawNormalized: '',
    }
  }

  const display = rawUnit && !rawValue.toLowerCase().endsWith(rawUnit.toLowerCase())
    ? `${rawValue} ${rawUnit}`
    : rawValue

  const match = display.match(/^([+-]?\d+(?:\.\d+)?)\s*([a-zA-Z%°/]+)?$/)
  if (!match) {
    return {
      display,
      comparable: false,
      status: 'not_comparable',
      dimension: null,
      canonicalNumber: null,
      rawNormalized: display.replace(/\s+/g, ' ').toLowerCase(),
    }
  }

  const num = Number(match[1])
  const unit = (match[2] || rawUnit || '').trim()
  const unitLower = unit.toLowerCase()

  if (!Number.isFinite(num)) {
    return {
      display,
      comparable: false,
      status: 'not_comparable',
      dimension: null,
      canonicalNumber: null,
      rawNormalized: display.replace(/\s+/g, ' ').toLowerCase(),
    }
  }

  if (unitLower === 'w') {
    return { display, comparable: true, status: 'convertible', dimension: 'power', canonicalNumber: num, rawNormalized: `${num} w` }
  }
  if (unitLower === 'kw') {
    return { display, comparable: true, status: 'convertible', dimension: 'power', canonicalNumber: num * 1000, rawNormalized: `${num * 1000} w` }
  }
  if (unitLower === 'wh') {
    return { display, comparable: true, status: 'convertible', dimension: 'energy', canonicalNumber: num, rawNormalized: `${num} wh` }
  }
  if (unitLower === 'kwh') {
    return { display, comparable: true, status: 'convertible', dimension: 'energy', canonicalNumber: num * 1000, rawNormalized: `${num * 1000} wh` }
  }

  return {
    display,
    comparable: true,
    status: 'raw',
    dimension: unitLower || 'scalar',
    canonicalNumber: null,
    rawNormalized: `${num}${unitLower ? ` ${unitLower}` : ''}`,
  }
}

export function areSpecValuesEqual(parsedA, parsedB) {
  if (!parsedA || !parsedB) return false
  if (parsedA.status === 'missing' && parsedB.status === 'missing') return true
  if (parsedA.status === 'missing' || parsedB.status === 'missing') return false

  if (
    parsedA.status === 'convertible' &&
    parsedB.status === 'convertible' &&
    parsedA.dimension === parsedB.dimension
  ) {
    return Math.abs(parsedA.canonicalNumber - parsedB.canonicalNumber) < 1e-6
  }

  if (parsedA.status === 'convertible' || parsedB.status === 'convertible') {
    if (parsedA.dimension !== parsedB.dimension) return false
  }

  return parsedA.rawNormalized === parsedB.rawNormalized
}

function getProductSpecList(product) {
  if (Array.isArray(product?.specifications)) return product.specifications
  if (Array.isArray(product?.specs)) return product.specs
  return []
}

export function buildSpecificationMatrix(products = []) {
  const rowOrder = []
  const rowLabels = new Map()
  const perProductCells = products.map(() => new Map())

  products.forEach((product, productIdx) => {
    const specs = getProductSpecList(product)
    for (const spec of specs) {
      const rawKey = spec?.specKey ?? spec?.key ?? ''
      const normKey = normalizeSpecKey(rawKey)
      if (!normKey) continue

      if (!rowLabels.has(normKey)) {
        rowLabels.set(normKey, String(rawKey).trim().replace(/\s+/g, ' '))
        rowOrder.push(normKey)
      }

      if (!perProductCells[productIdx].has(normKey)) {
        const parsed = parseComparableSpecValue(spec?.specValue ?? spec?.value, spec?.unit)
        perProductCells[productIdx].set(normKey, parsed)
      }
    }
  })

  return rowOrder.map((normKey) => {
    const cells = perProductCells.map(
      (cellMap) =>
        cellMap.get(normKey) || {
          display: '—',
          comparable: false,
          status: 'missing',
          dimension: null,
          canonicalNumber: null,
          rawNormalized: '',
        },
    )

    const nonMissing = cells.filter((c) => c.status !== 'missing')
    let hasDifference = false
    if (nonMissing.length > 0 && nonMissing.length < cells.length) {
      hasDifference = true
    } else if (nonMissing.length >= 2) {
      const first = nonMissing[0]
      hasDifference = nonMissing.some((cell) => !areSpecValuesEqual(first, cell))
    }

    return {
      key: normKey,
      label: rowLabels.get(normKey),
      cells,
      hasDifference,
    }
  })
}

export function isComparisonControlsRoute(pathname) {
  if (!pathname) return false
  if (pathname === '/products') return true
  if (pathname.startsWith('/category/')) return true
  if (pathname.startsWith('/products/')) return true
  return false
}

export function isComparisonTrayRoute(pathname) {
  return isComparisonControlsRoute(pathname)
}

export function isComparisonFetchRoute(pathname) {
  return isComparisonControlsRoute(pathname) || pathname === '/compare'
}
