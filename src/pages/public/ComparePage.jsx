import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Scale, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ComparisonFeedback } from '@/components/comparison/ComparisonFeedback.jsx'
import { ComparisonPurchaseActions } from '@/components/comparison/ComparisonPurchaseActions.jsx'
import { ComparisonTable } from '@/components/comparison/ComparisonTable.jsx'
import {
  MarketplaceBreadcrumbs,
  MarketplaceHeader,
  MarketplaceShell,
} from '@/components/marketplace/MarketplaceLayout.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { MAX_COMPARE_PRODUCTS } from '@/features/comparison/comparison.constants.js'
import { useComparison } from '@/features/comparison/useComparison.js'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import { useProductCartAction } from '@/hooks/useProductCartAction.js'
import { useProductWishlistAction } from '@/hooks/useProductWishlistAction.js'
import { formatINR } from '@/utils/format.js'

function formatCategoryLabel(slug, loadedProducts) {
  const fromProduct = loadedProducts.find((p) => p?.categoryName)?.categoryName
  if (fromProduct) return fromProduct
  if (!slug) return 'All categories'
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function ComparePage() {
  useDocumentTitle(
    'Compare Products',
    'Compare specifications, prices, warranties and seller details to find the right energy solution.',
  )
  const queryClient = useQueryClient()
  const [showOnlyDifferences, setShowOnlyDifferences] = useState(false)
  const cartAction = useProductCartAction({ redirectTo: '/compare' })
  const wishlistAction = useProductWishlistAction({ redirectTo: '/compare' })
  const {
    selectedProducts,
    selectedCount,
    selectedCategory,
    isFull,
    removeProduct,
    clearComparison,
  } = useComparison()

  const loadedProducts = selectedProducts.map((item) => item.product).filter(Boolean)
  const categoryLabel = formatCategoryLabel(selectedCategory, loadedProducts)
  const addProductHref = selectedCategory ? `/category/${encodeURIComponent(selectedCategory)}` : '/products'

  function handleRetryProduct(slug) {
    if (!slug) return
    queryClient.invalidateQueries({ queryKey: ['catalog', 'product', slug] })
  }

  const singleItem = selectedCount === 1 ? selectedProducts[0] : null
  const singleProduct = singleItem?.product
  const singleImage =
    singleProduct?.images?.find((img) => img?.isPrimary)?.url ||
    singleProduct?.images?.[0]?.url ||
    singleProduct?.primaryImageUrl ||
    null

  return (
    <MarketplaceShell>
      <MarketplaceBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Marketplace', to: '/products' },
          { label: 'Compare Products' },
        ]}
      />

      <MarketplaceHeader
        title="Compare Products"
        description="Compare specifications, prices, warranties and seller details to find the right energy solution."
        rightSlot={
          <div className="cmp-page-header-actions">
            <Link to="/products" className="button button-outline">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Continue shopping</span>
            </Link>
            {selectedCount > 0 && (
              <button type="button" className="button button-outline" onClick={clearComparison}>
                <Trash2 size={15} aria-hidden="true" />
                <span>Clear all</span>
              </button>
            )}
          </div>
        }
      />

      {selectedCount > 0 && (
        <section className="cmp-toolbar" aria-label="Comparison controls">
          <div className="cmp-toolbar-meta">
            <span className="cmp-toolbar-pill">{categoryLabel}</span>
            <span className="cmp-toolbar-count">
              {selectedCount} of {MAX_COMPARE_PRODUCTS} selected
            </span>
            {isFull && (
              <span className="cmp-toolbar-limit" role="note">
                Maximum 4 products reached — remove a product to add another.
              </span>
            )}
          </div>

          <ComparisonFeedback className="cmp-toolbar-feedback" />

          <div className="cmp-toolbar-actions">
            {selectedCount >= 2 && (
              <button
                type="button"
                role="switch"
                aria-checked={showOnlyDifferences}
                className={`cmp-diff-switch${showOnlyDifferences ? ' is-active' : ''}`}
                onClick={() => setShowOnlyDifferences((prev) => !prev)}
              >
                <span className="cmp-diff-switch-track" aria-hidden="true">
                  <span className="cmp-diff-switch-thumb" />
                </span>
                <span>Show only differences</span>
              </button>
            )}

            {!isFull && (
              <Link to={addProductHref} className="button button-outline cmp-add-link">
                <Plus size={15} aria-hidden="true" />
                <span>Add product</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {selectedCount === 0 ? (
        <CatalogueState
          state="empty"
          title="No products selected for comparison"
          message="Choose at least two products from the same category to compare their specifications and prices."
          actionLabel="Browse products"
          actionHref="/products"
        />
      ) : selectedCount === 1 && singleItem ? (
        <section className="cmp-single-state" aria-label="Single product selected">
          <div className="cmp-single-card">
            <div className="cmp-single-media">
              {singleImage ? (
                <img
                  src={singleImage}
                  alt={singleProduct?.title || singleItem.slug}
                  width={88}
                  height={88}
                  loading="lazy"
                />
              ) : (
                <Scale size={24} aria-hidden="true" />
              )}
            </div>
            <div className="cmp-single-body">
              <span className="cmp-toolbar-pill">{categoryLabel}</span>
              <h2 className="cmp-single-title">
                <Link to={`/products/${singleItem.slug}`}>
                  {singleProduct?.title || singleItem.slug.replace(/-/g, ' ')}
                </Link>
              </h2>
              {singleProduct && <p className="cmp-single-price">{formatINR(singleProduct.pricePaise)}</p>}
              <p className="cmp-single-hint">
                Select at least one more product from {categoryLabel} to view a side-by-side comparison.
              </p>
              <div className="cmp-single-actions">
                <Link to={addProductHref} className="button button-amber">
                  <Plus size={15} aria-hidden="true" />
                  <span>Add product</span>
                </Link>
                <button
                  type="button"
                  className="button button-outline"
                  aria-label={`Remove ${singleProduct?.title || singleItem.slug} from comparison`}
                  onClick={() => removeProduct(singleItem.id)}
                >
                  <X size={15} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <ComparisonTable
          selectedProducts={selectedProducts}
          showOnlyDifferences={showOnlyDifferences}
          onShowAllSpecifications={() => setShowOnlyDifferences(false)}
          onRemoveProduct={removeProduct}
          onRetryProduct={handleRetryProduct}
          renderProductActions={(item) => (
            <ComparisonPurchaseActions
              product={item.product}
              cartAction={cartAction}
              wishlistAction={wishlistAction}
            />
          )}
        />
      )}
    </MarketplaceShell>
  )
}
