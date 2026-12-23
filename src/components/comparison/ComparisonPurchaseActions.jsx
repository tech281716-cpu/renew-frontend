import { Check, Heart, ShoppingCart } from 'lucide-react'

export function ComparisonPurchaseActions({ product, cartAction, wishlistAction }) {
  if (!product?.id) return null

  const title = product.title || product.name || 'product'
  const isOutOfStock =
    product.isPurchasable === false ||
    Number(product.availableQty ?? 1) <= 0 ||
    product.availability?.kind === 'out_of_stock'

  const isRestricted = cartAction.isRestrictedRole || wishlistAction.isRestrictedRole
  const cartPending = cartAction.isPending(product.id)
  const cartFeedback = cartAction.getFeedback(product.id)
  const wishlisted = wishlistAction.isWishlisted(product.id)
  const wishlistPending = wishlistAction.isPending(product.id)
  const wishlistConfirmed = wishlistAction.isConfirmed(product.id)
  const wishlistError = wishlistAction.getError(product.id)

  if (isRestricted) {
    return (
      <div className="cmp-col-purchase">
        <button type="button" className="button button-outline cmp-col-cart-btn" disabled>
          <ShoppingCart size={15} aria-hidden="true" />
          <span>Add to cart</span>
        </button>
        <p className="cmp-col-restricted-note">Buyer account required to purchase or save items.</p>
      </div>
    )
  }

  return (
    <div className="cmp-col-purchase">
      <div className="cmp-col-purchase-row">
        <button
          type="button"
          className={`button button-amber cmp-col-cart-btn${cartFeedback?.type === 'success' ? ' is-confirmed' : ''}`}
          disabled={isOutOfStock || cartPending}
          aria-label={isOutOfStock ? `${title} is out of stock` : `Add ${title} to cart`}
          onClick={() => cartAction.addToCart(product)}
        >
          {cartFeedback?.type === 'success' ? (
            <Check size={15} aria-hidden="true" />
          ) : (
            <ShoppingCart size={15} aria-hidden="true" />
          )}
          <span>
            {isOutOfStock
              ? 'Out of stock'
              : cartPending
                ? 'Adding…'
                : cartFeedback?.type === 'success'
                  ? 'Added'
                  : 'Add to cart'}
          </span>
        </button>

        <button
          type="button"
          className={`cmp-col-wish-btn${wishlisted ? ' is-active' : ''}${wishlistConfirmed ? ' is-confirmed' : ''}`}
          disabled={wishlistPending}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
          onClick={() => wishlistAction.toggleWishlist(product)}
        >
          {wishlistConfirmed ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} aria-hidden="true" />
          )}
        </button>
      </div>

      <div aria-live="polite" className="cmp-col-live-region">
        {cartFeedback?.type === 'error' && <p className="cmp-col-action-error">{cartFeedback.text}</p>}
        {wishlistError && <p className="cmp-col-action-error">{wishlistError}</p>}
      </div>
    </div>
  )
}
