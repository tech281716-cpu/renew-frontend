import { Check, Scale } from 'lucide-react'
import { useContext } from 'react'
import { useInRouterContext, useLocation } from 'react-router-dom'
import { ComparisonContext } from '@/features/comparison/comparison.context.js'
import { isComparisonControlsRoute } from '@/features/comparison/comparison.utils.js'

function CompareToggleButton({ comparison, product, variant, className }) {
  const { isCompared, toggleProduct, canAddProduct } = comparison
  if (!product?.id || !product?.slug || !product?.categorySlug) return null
  if (product.isVisible === false) return null

  const checked = isCompared(product.id)
  const addCheck = checked ? null : canAddProduct(product)
  const title = product.title || product.name || 'product'
  const showLabel = variant !== 'compact'
  const hint = !checked && addCheck && !addCheck.ok ? addCheck.message : undefined

  function handleClick(event) {
    event.preventDefault()
    event.stopPropagation()
    toggleProduct(product)
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? `Remove ${title} from comparison` : `Compare ${title}`}
      title={hint || (checked ? 'Remove from comparison' : 'Add to comparison')}
      data-compare-toggle="true"
      data-compare-product-id={product.id}
      className={`cmp-toggle cmp-toggle--${variant}${checked ? ' is-selected' : ''}${addCheck && !addCheck.ok ? ' is-restricted' : ''}${className ? ` ${className}` : ''}`}
      onClick={handleClick}
    >
      <span className="cmp-toggle-box" aria-hidden="true">
        {checked ? <Check size={13} strokeWidth={2.75} /> : <Scale size={13} />}
      </span>
      {showLabel && <span className="cmp-toggle-label">{checked ? 'Comparing' : 'Compare'}</span>}
    </button>
  )
}

function RouterAwareCompareToggle({ comparison, product, variant, className }) {
  const { pathname } = useLocation()
  if (!isComparisonControlsRoute(pathname)) return null
  return <CompareToggleButton comparison={comparison} product={product} variant={variant} className={className} />
}

export function CompareToggle({ product, variant = 'card', className = '' }) {
  const comparison = useContext(ComparisonContext)
  const inRouter = useInRouterContext()

  if (!comparison) {
    if (import.meta.env.DEV) {
      console.warn('[CompareToggle] Rendered outside ComparisonProvider; comparison toggle hidden.')
    }
    return null
  }

  if (!inRouter) {
    if (import.meta.env.DEV) {
      console.warn('[CompareToggle] Rendered outside Router context; comparison toggle hidden.')
    }
    return null
  }

  return <RouterAwareCompareToggle comparison={comparison} product={product} variant={variant} className={className} />
}
