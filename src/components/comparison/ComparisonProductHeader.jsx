import { RefreshCw, Scale, Star, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCapacity } from '@/features/comparison/comparison.utils.js'
import { formatINR } from '@/utils/format.js'

export function ComparisonProductHeader({ item, onRemove, onRetry, actionsSlot = null }) {
  const product = item.product
  const title = product?.title || product?.name || item.slug.replace(/-/g, ' ')
  const primaryImage =
    product?.images?.find((img) => img?.isPrimary)?.url ||
    product?.images?.[0]?.url ||
    product?.primaryImageUrl ||
    product?.imageUrl ||
    null
  const imageAlt =
    product?.images?.find((img) => img?.isPrimary)?.altText ||
    product?.images?.[0]?.altText ||
    product?.primaryImageAlt ||
    title

  const isOutOfStock = product
    ? product.isPurchasable === false ||
      Number(product.availableQty ?? 1) <= 0 ||
      product.availability?.kind === 'out_of_stock'
    : false
  const availabilityLabel = !product
    ? ''
    : isOutOfStock
      ? 'Out of stock'
      : typeof product.availableQty === 'number' && product.availableQty > 0 && product.availableQty <= 5
        ? `Only ${product.availableQty} left`
        : 'In stock'

  const avgRating = Number(product?.avgRating ?? product?.reviewSummary?.avgRating ?? 0)
  const reviewCount = Number(product?.reviewCount ?? product?.reviewSummary?.reviewCount ?? 0)
  const capacityText = product ? formatCapacity(product.capacityValue, product.capacityUnit) : '—'

  return (
    <th scope="col" className="cmp-col-head">
      <div className="cmp-col-card">
        <div className="cmp-col-top">
          <Link to={`/products/${item.slug}`} className="cmp-col-thumb" aria-label={title}>
            {primaryImage ? (
              <img src={primaryImage} alt={imageAlt} width={96} height={96} loading="lazy" />
            ) : (
              <span className="cmp-col-thumb-fallback" aria-hidden="true">
                <Scale size={24} />
              </span>
            )}
          </Link>
          <button
            type="button"
            className="cmp-col-remove"
            aria-label={`Remove ${title} from comparison`}
            onClick={() => onRemove(item.id)}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="cmp-col-meta">
          {product?.brandName && <span className="cmp-col-brand">{product.brandName}</span>}
          <Link to={`/products/${item.slug}`} className="cmp-col-title">
            {title}
          </Link>

          {item.isLoading && !product ? (
            <p className="cmp-col-status-note">Loading product details…</p>
          ) : item.isError && !product ? (
            <div className="cmp-col-error">
              <p className="cmp-col-status-note">Unable to load product details.</p>
              <button type="button" className="cmp-col-retry" onClick={onRetry}>
                <RefreshCw size={13} aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <>
              <div className="cmp-col-price-row">
                <span className="cmp-col-price">{formatINR(product.pricePaise)}</span>
                {capacityText !== '—' && <span className="cmp-col-cap">{capacityText}</span>}
              </div>

              <div className="cmp-col-submeta">
                <span className={`cmp-col-stock ${isOutOfStock ? 'is-out' : 'is-in'}`}>{availabilityLabel}</span>
                <span className="cmp-col-rating">
                  {reviewCount > 0 ? (
                    <>
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                      <span>{avgRating.toFixed(1)}</span>
                      <span className="cmp-col-reviews">({reviewCount})</span>
                    </>
                  ) : (
                    <span className="cmp-col-reviews">No reviews yet</span>
                  )}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="cmp-col-actions">
          <Link to={`/products/${item.slug}`} className="button button-outline cmp-col-view-link">
            View product
          </Link>
          {actionsSlot}
        </div>
      </div>
    </th>
  )
}
