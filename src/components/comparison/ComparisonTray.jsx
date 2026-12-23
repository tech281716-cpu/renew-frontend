import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Scale, Trash2, X } from 'lucide-react'
import { useContext, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MAX_COMPARE_PRODUCTS, MIN_COMPARE_PRODUCTS } from '@/features/comparison/comparison.constants.js'
import { isComparisonControlsRoute } from '@/features/comparison/comparison.utils.js'
import { ComparisonContext } from '@/features/comparison/comparison.context.js'
import { ComparisonFeedback } from './ComparisonFeedback.jsx'
import { ComparisonTrayItem } from './ComparisonTrayItem.jsx'

export function ComparisonTray() {
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const comparison = useContext(ComparisonContext)
  const selectedProducts = comparison?.selectedProducts || []
  const selectedCount = comparison?.selectedCount || 0
  const selectedCategory = comparison?.selectedCategory || null
  const canCompare = Boolean(comparison?.canCompare)
  const removeProduct = comparison?.removeProduct
  const clearComparison = comparison?.clearComparison

  const [minimized, setMinimized] = useState(false)
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const sheetRef = useRef(null)
  const expandBtnRef = useRef(null)

  const visibleOnRoute = isComparisonControlsRoute(pathname)
  const isProductDetail = pathname.startsWith('/products/')

  // Reuse SiteHeader's focus-trap + body-scroll-lock + Escape + focus restoration pattern for mobile sheet
  useEffect(() => {
    if (!mobileExpanded || !visibleOnRoute || selectedCount === 0) return undefined
    const sheet = sheetRef.current
    const opener = expandBtnRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusable = () => [...(sheet?.querySelectorAll('a[href], button:not(:disabled)') ?? [])]
    focusable()[0]?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMobileExpanded(false)
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) return
      const first = items[0]
      const last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      opener?.focus()
    }
  }, [mobileExpanded, visibleOnRoute, selectedCount])

  if (!comparison) {
    if (import.meta.env.DEV) {
      console.warn('[ComparisonTray] Rendered outside ComparisonProvider; comparison tray hidden.')
    }
    return null
  }
  if (!visibleOnRoute || selectedCount === 0) return null

  const firstLoadedCategoryName = selectedProducts.find((p) => p.product?.categoryName)?.product?.categoryName
  const categoryLabel =
    firstLoadedCategoryName || (selectedCategory ? selectedCategory.replace(/-/g, ' ') : 'Selected category')

  const slots = Array.from({ length: MAX_COMPARE_PRODUCTS }, (_, idx) => selectedProducts[idx] || null)

  function handleRetry(slug) {
    queryClient.invalidateQueries({ queryKey: ['catalog', 'product', slug] })
  }

  return (
    <>
      {/* Desktop / Tablet Expanded or Minimized Tray */}
      <aside
        className={`cmp-tray${minimized ? ' is-minimized' : ''}${isProductDetail ? ' is-pdp-offset' : ''}`}
        aria-label="Product comparison tray"
      >
        {minimized ? (
          <div className="cmp-minimized-pill">
            <button
              type="button"
              className="cmp-minimized-expand"
              onClick={() => setMinimized(false)}
              aria-expanded="false"
            >
              <Scale size={16} aria-hidden="true" />
              <span>Compare products ({selectedCount})</span>
              <ChevronUp size={15} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="cmp-tray-surface">
            <div className="cmp-tray-head">
              <div className="cmp-tray-title-wrap">
                <Scale size={16} className="cmp-tray-icon" aria-hidden="true" />
                <span className="cmp-tray-title">
                  Compare ({selectedCount}/{MAX_COMPARE_PRODUCTS})
                </span>
                <span className="cmp-tray-category">{categoryLabel}</span>
              </div>

              <ComparisonFeedback className="cmp-tray-feedback" />

              <div className="cmp-tray-actions">
                <button
                  type="button"
                  className="cmp-btn-ghost"
                  onClick={clearComparison}
                  aria-label="Clear all compared products"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Clear all</span>
                </button>
                <button
                  type="button"
                  className="cmp-btn-ghost"
                  onClick={() => setMinimized(true)}
                  aria-label="Minimize comparison tray"
                  aria-expanded="true"
                >
                  <ChevronDown size={15} aria-hidden="true" />
                  <span className="cmp-hide-tablet">Minimize</span>
                </button>
                {canCompare ? (
                  <Link to="/compare" className="button button-amber cmp-compare-cta">
                    Compare now ({selectedCount})
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="button button-outline cmp-compare-cta"
                    disabled
                    title={`Select at least ${MIN_COMPARE_PRODUCTS} products to compare`}
                  >
                    Compare now ({selectedCount})
                  </button>
                )}
              </div>
            </div>

            <div className="cmp-slots-grid">
              {slots.map((item, idx) => (
                <ComparisonTrayItem
                  key={item ? item.id : `empty-${idx}`}
                  item={item}
                  selectedCategory={selectedCategory}
                  onRemove={removeProduct}
                  onRetry={() => item && handleRetry(item.slug)}
                />
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Compact Bar */}
      <div
        className={`cmp-mobile-bar${isProductDetail ? ' is-pdp-offset' : ''}`}
        role="region"
        aria-label="Product comparison bar"
      >
        <button
          ref={expandBtnRef}
          type="button"
          className="cmp-mobile-expand"
          aria-expanded={mobileExpanded}
          onClick={() => setMobileExpanded(true)}
        >
          <Scale size={16} aria-hidden="true" />
          <span>Compare ({selectedCount})</span>
          <ChevronUp size={15} aria-hidden="true" />
        </button>
        {canCompare ? (
          <Link to="/compare" className="button button-amber cmp-mobile-cta">
            Compare now ({selectedCount})
          </Link>
        ) : (
          <button
            type="button"
            className="button button-outline cmp-mobile-cta"
            onClick={() => setMobileExpanded(true)}
          >
            Add {MIN_COMPARE_PRODUCTS - selectedCount} more
          </button>
        )}
      </div>

      {/* Mobile Modal Bottom Sheet */}
      {mobileExpanded && (
        <div className="cmp-sheet-layer" role="dialog" aria-modal="true" aria-label="Selected products for comparison">
          <button
            type="button"
            className="cmp-sheet-scrim"
            aria-label="Close comparison sheet"
            onClick={() => setMobileExpanded(false)}
          />
          <div className="cmp-sheet-panel" ref={sheetRef}>
            <div className="cmp-sheet-head">
              <div className="cmp-tray-title-wrap">
                <Scale size={16} className="cmp-tray-icon" aria-hidden="true" />
                <span className="cmp-tray-title">
                  Compare ({selectedCount}/{MAX_COMPARE_PRODUCTS})
                </span>
              </div>
              <button
                type="button"
                className="cmp-slot-remove"
                aria-label="Close comparison sheet"
                onClick={() => setMobileExpanded(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <ComparisonFeedback />
            <div className="cmp-sheet-slots">
              {slots.map((item, idx) => (
                <ComparisonTrayItem
                  key={item ? item.id : `m-empty-${idx}`}
                  item={item}
                  selectedCategory={selectedCategory}
                  onRemove={removeProduct}
                  onRetry={() => item && handleRetry(item.slug)}
                />
              ))}
            </div>
            <div className="cmp-sheet-foot">
              <button type="button" className="button button-outline" onClick={clearComparison}>
                Clear all
              </button>
              {canCompare ? (
                <Link to="/compare" className="button button-amber" onClick={() => setMobileExpanded(false)}>
                  Compare now ({selectedCount})
                </Link>
              ) : (
                <button type="button" className="button button-outline" disabled>
                  Select at least 2 products
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
