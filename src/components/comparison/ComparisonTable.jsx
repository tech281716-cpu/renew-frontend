import { ArrowRight, Scale } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { buildSpecificationMatrix, formatCapacity, formatWarranty } from '@/features/comparison/comparison.utils.js'
import { formatINR } from '@/utils/format.js'
import { ComparisonProductHeader } from './ComparisonProductHeader.jsx'
import { ComparisonSection } from './ComparisonSection.jsx'

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

function buildStaticRow(key, label, items, getValue) {
  const cells = items.map((item) => {
    if (!item.product) {
      return {
        display: item.isLoading ? 'Loading…' : 'Not specified',
        isMissing: !item.isLoading,
        comparable: null,
      }
    }
    const raw = getValue(item.product)
    if (raw === null || raw === undefined || raw === '' || raw === '—') {
      return {
        display: 'Not specified',
        isMissing: true,
        comparable: null,
      }
    }
    return {
      display: String(raw),
      isMissing: false,
      comparable: normalizeText(raw),
    }
  })

  const loadedCells = cells.filter((c) => c.comparable !== null)
  const hasAnyValue = cells.some((c) => !c.isMissing)
  let hasDifference = false
  if (loadedCells.length > 0 && loadedCells.length < items.filter((i) => i.product).length) {
    hasDifference = true
  } else if (loadedCells.length >= 2) {
    const first = loadedCells[0].comparable
    hasDifference = loadedCells.some((c) => c.comparable !== first)
  }

  return {
    key,
    label,
    cells,
    hasDifference,
    hasAnyValue,
  }
}

function getAvailabilityText(product) {
  const isOut =
    product.isPurchasable === false ||
    Number(product.availableQty ?? 1) <= 0 ||
    product.availability?.kind === 'out_of_stock'
  if (isOut) return 'Out of stock'
  if (typeof product.availableQty === 'number' && product.availableQty > 0) {
    return `${product.availableQty} available`
  }
  return 'In stock'
}

function getVerificationText(product) {
  const status = product.seller?.verificationStatus || product.sellerVerificationStatus
  if (status) return String(status).replace(/_/g, ' ')
  if (product.sellerVerified === true || product.seller?.isVerified === true || product.isVerifiedSeller === true) {
    return 'Verified seller'
  }
  if (product.sellerVerified === false) return 'Unverified'
  return null
}

export function ComparisonTable({
  selectedProducts,
  showOnlyDifferences = false,
  onShowAllSpecifications,
  onRemoveProduct,
  onRetryProduct,
  renderProductActions,
}) {
  const loadedProducts = selectedProducts.map((item) => item.product)
  const validProducts = loadedProducts.filter(Boolean)

  // A. Product Overview
  const overviewRows = [
    buildStaticRow('overview-brand', 'Brand', selectedProducts, (p) => p.brandName || p.brand),
    buildStaticRow('overview-category', 'Category', selectedProducts, (p) => p.categoryName),
    buildStaticRow('overview-summary', 'Product summary', selectedProducts, (p) => p.shortSummary),
    buildStaticRow('overview-capacity', 'Rated capacity', selectedProducts, (p) => {
      const cap = formatCapacity(p.capacityValue, p.capacityUnit)
      return cap === '—' ? null : cap
    }),
    buildStaticRow('overview-price', 'Price', selectedProducts, (p) =>
      typeof p.pricePaise === 'number' ? formatINR(p.pricePaise) : null,
    ),
    buildStaticRow('overview-availability', 'Availability', selectedProducts, getAvailabilityText),
  ].filter((r) => r.hasAnyValue)

  // B. Technical Specifications (dynamic via buildSpecificationMatrix)
  const matrixInput = selectedProducts.map((item) => item.product || { specifications: [] })
  const dynamicSpecRows = buildSpecificationMatrix(matrixInput).map((row) => ({
    key: `spec-${row.key}`,
    label: row.label,
    hasDifference: row.hasDifference,
    cells: row.cells.map((cell, idx) => {
      const item = selectedProducts[idx]
      if (!item?.product && item?.isLoading) {
        return { display: 'Loading…', isMissing: false }
      }
      return {
        display: cell.status === 'missing' ? 'Not specified' : cell.display,
        isMissing: cell.status === 'missing',
      }
    }),
  }))

  // C. Warranty and Benefits
  const hasAnySubsidy = validProducts.some((p) => Array.isArray(p.approvedSubsidies) && p.approvedSubsidies.length > 0)
  const warrantyRows = [
    buildStaticRow('warranty-duration', 'Warranty duration', selectedProducts, (p) => {
      const w = formatWarranty(p.warrantyMonths)
      return w === '—' ? null : w
    }),
    buildStaticRow('warranty-subsidy-avail', 'Approved subsidy', selectedProducts, (p) =>
      Array.isArray(p.approvedSubsidies) && p.approvedSubsidies.length > 0
        ? `Available (${p.approvedSubsidies.length})`
        : 'No approved subsidies',
    ),
    ...(hasAnySubsidy
      ? [
          buildStaticRow('warranty-subsidy-schemes', 'Applicable schemes', selectedProducts, (p) =>
            Array.isArray(p.approvedSubsidies) && p.approvedSubsidies.length > 0
              ? p.approvedSubsidies.map((s) => s.name).filter(Boolean).join(', ')
              : null,
          ),
          buildStaticRow('warranty-subsidy-note', 'Subsidy note', selectedProducts, (p) => p.subsidyDisclaimer || null),
        ]
      : []),
  ].filter((r) => r.hasAnyValue)

  // D. Seller Information
  const sellerRows = [
    buildStaticRow('seller-store', 'Store name', selectedProducts, (p) => p.storeName || p.seller?.storeName || p.seller?.name),
    buildStaticRow('seller-verified', 'Verification status', selectedProducts, getVerificationText),
    buildStaticRow('seller-state', 'Seller state', selectedProducts, (p) => p.seller?.state || p.sellerStateCode || p.sellerState),
    buildStaticRow(
      'seller-region',
      'Service region',
      selectedProducts,
      (p) => p.seller?.serviceRegion || p.sellerServiceRegion || p.serviceRegion,
    ),
  ].filter((r) => r.hasAnyValue)

  // E. Customer Feedback
  const feedbackRows = [
    buildStaticRow('feedback-rating', 'Average rating', selectedProducts, (p) => {
      const count = Number(p.reviewCount ?? p.reviewSummary?.reviewCount ?? 0)
      const avg = Number(p.avgRating ?? p.reviewSummary?.avgRating ?? 0)
      return count > 0 ? `${avg.toFixed(1)} / 5` : 'No reviews yet'
    }),
    buildStaticRow('feedback-count', 'Review count', selectedProducts, (p) => {
      const count = Number(p.reviewCount ?? p.reviewSummary?.reviewCount ?? 0)
      return count > 0 ? `${count} ${count === 1 ? 'review' : 'reviews'}` : '0 reviews'
    }),
  ]

  const sections = [
    { id: 'overview', title: 'Product Overview', rows: overviewRows },
    { id: 'specs', title: 'Technical Specifications', rows: dynamicSpecRows },
    { id: 'warranty', title: 'Warranty & Benefits', rows: warrantyRows },
    { id: 'seller', title: 'Seller Information', rows: sellerRows },
    { id: 'feedback', title: 'Customer Feedback', rows: feedbackRows },
  ]
    .map((sec) => ({
      ...sec,
      rows: showOnlyDifferences ? sec.rows.filter((r) => r.hasDifference) : sec.rows,
    }))
    .filter((sec) => sec.rows.length > 0)

  const colCount = selectedProducts.length
  const scrollRef = useRef(null)
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false)
  const [hasScrolled, setHasScrolled] = useState(false)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined

    const updateOverflow = () => {
      setHasHorizontalOverflow(el.scrollWidth - el.clientWidth > 4)
    }
    updateOverflow()

    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateOverflow)
      ro.observe(el)
    }
    window.addEventListener('resize', updateOverflow)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', updateOverflow)
    }
  }, [colCount])

  function handleTableScroll(event) {
    if (!hasScrolled && event.currentTarget.scrollLeft > 4) {
      setHasScrolled(true)
    }
  }

  return (
    <div className="cmp-table-shell">
      {hasHorizontalOverflow && !hasScrolled && (
        <div className="cmp-scroll-hint" aria-hidden="true">
          <span>Swipe to compare more products</span>
          <ArrowRight size={14} aria-hidden="true" />
        </div>
      )}
      <div
        ref={scrollRef}
        className="cmp-table-scroll"
        role="region"
        aria-label="Product comparison table"
        tabIndex={0}
        onScroll={handleTableScroll}
      >
        <table className={`cmp-table cmp-table--cols-${colCount}`}>
          <caption className="sr-only">
            Side-by-side comparison of {colCount} selected products across overview, technical specifications, warranty, seller details, and customer feedback.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="cmp-corner-head">
                <span className="cmp-corner-label">
                  <Scale size={16} aria-hidden="true" />
                  <span>Specification</span>
                </span>
              </th>
              {selectedProducts.map((item) => (
                <ComparisonProductHeader
                  key={item.id}
                  item={item}
                  onRemove={onRemoveProduct}
                  onRetry={() => onRetryProduct?.(item.slug)}
                  actionsSlot={renderProductActions ? renderProductActions(item) : null}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.length > 0 ? (
              sections.map((sec) => (
                <ComparisonSection key={sec.id} title={sec.title} colCount={colCount} rows={sec.rows} />
              ))
            ) : (
              <tr>
                <td colSpan={colCount + 1} className="cmp-no-diff-cell">
                  <div className="cmp-no-diff-box" role="status">
                    <p>No differences found in the available specifications.</p>
                    {onShowAllSpecifications && (
                      <button type="button" className="button button-outline" onClick={onShowAllSpecifications}>
                        Show all specifications
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
