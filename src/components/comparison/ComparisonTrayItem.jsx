import { Plus, RefreshCw, Scale, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatINR } from '@/utils/format.js'

export function ComparisonTrayItem({ item, selectedCategory, onRemove, onRetry }) {
  if (!item) {
    const addDest = selectedCategory ? `/category/${encodeURIComponent(selectedCategory)}` : '/products'
    return (
      <Link to={addDest} className="cmp-slot cmp-slot--empty">
        <Plus size={16} aria-hidden="true" />
        <span>Add product</span>
      </Link>
    )
  }

  const product = item.product
  const title = product?.title || item.slug.replace(/-/g, ' ')
  const thumb = product?.images?.[0]?.url || product?.primaryImageUrl || null

  if (item.isLoading && !product) {
    return (
      <div className="cmp-slot cmp-slot--loading" aria-busy="true" aria-label="Loading comparison product">
        <div className="cmp-slot-skel-thumb" />
        <div className="cmp-slot-skel-lines">
          <span />
          <span />
        </div>
        <button
          type="button"
          className="cmp-slot-remove"
          aria-label={`Remove ${title} from comparison`}
          onClick={() => onRemove(item.id)}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    )
  }

  return (
    <div className="cmp-slot cmp-slot--filled">
      <Link to={`/products/${item.slug}`} className="cmp-slot-media" aria-label={title}>
        {thumb ? (
          <img src={thumb} alt={title} width={48} height={48} loading="lazy" />
        ) : (
          <Scale size={18} aria-hidden="true" />
        )}
      </Link>
      <div className="cmp-slot-info">
        <Link to={`/products/${item.slug}`} className="cmp-slot-title" title={title}>
          {title}
        </Link>
        {item.isError && !product ? (
          <button type="button" className="cmp-slot-retry" onClick={onRetry}>
            <RefreshCw size={12} aria-hidden="true" />
            <span>Unable to refresh · Retry</span>
          </button>
        ) : (
          <span className="cmp-slot-price">{formatINR(product?.pricePaise)}</span>
        )}
      </div>
      <button
        type="button"
        className="cmp-slot-remove"
        aria-label={`Remove ${title} from comparison`}
        onClick={() => onRemove(item.id)}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
