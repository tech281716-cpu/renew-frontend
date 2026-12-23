import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, Heart, ShoppingCart, Star } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { addCartItem } from '@/api/cart.js'
import { addProductToWishlist, fetchBuyerWishlist, removeProductFromWishlist } from '@/api/wishlist.js'
import { CompareToggle } from '@/components/comparison/CompareToggle.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'
import { formatINR } from '@/utils/format.js'

export function ProductCard({ product, variant = 'default' }) {
  const isCompact = variant === 'compact'
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [quickCartState, setQuickCartState] = useState(null)
  const [wishlistConfirmed, setWishlistConfirmed] = useState(false)

  useEffect(() => {
    if (quickCartState?.type !== 'success') return undefined
    const timer = window.setTimeout(() => setQuickCartState(null), 1500)
    return () => window.clearTimeout(timer)
  }, [quickCartState])

  useEffect(() => {
    if (!wishlistConfirmed) return undefined
    const timer = window.setTimeout(() => setWishlistConfirmed(false), 1500)
    return () => window.clearTimeout(timer)
  }, [wishlistConfirmed])

  const addCartMutation = useMutation({
    mutationFn: () => addCartItem({ productId: product.id, quantity: 1 }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data)
      setQuickCartState({ type: 'success', text: 'Added' })
    },
    onError: (err) => {
      setQuickCartState({ type: 'error', text: err.message || 'Failed' })
    },
  })

  function handleQuickAddToCart(event) {
    event.preventDefault()
    event.stopPropagation()
    if (!isBuyer) {
      const dest = product.slug ? `/products/${product.slug}` : '/products'
      navigate(buildBuyerLoginPath(dest), { state: { from: dest, notice: 'Sign in to add items to your cart.' } })
      return
    }
    if (product.id && !addCartMutation.isPending) {
      setQuickCartState(null)
      addCartMutation.mutate()
    }
  }

  const wishlistQuery = useQuery({
    queryKey: ['buyer-wishlist'],
    queryFn: fetchBuyerWishlist,
    enabled: isBuyer,
    staleTime: 30_000,
  })
  const wishlistedIds = wishlistQuery.data?.productIds || []
  const isWishlisted = isBuyer && Boolean(product.id && wishlistedIds.includes(product.id))

  const toggleWishlistMutation = useMutation({
    mutationFn: () => (isWishlisted ? removeProductFromWishlist(product.id) : addProductToWishlist(product.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buyer-wishlist'] })
      if (!isWishlisted) {
        setWishlistConfirmed(true)
      }
    },
  })

  function handleWishlistClick(event) {
    event.preventDefault()
    event.stopPropagation()
    if (!isBuyer) {
      const dest = product.slug ? `/products/${product.slug}` : '/products'
      navigate(buildBuyerLoginPath(dest), { state: { from: dest, notice: 'Sign in to save items to your wishlist.' } })
      return
    }
    if (product.id && !toggleWishlistMutation.isPending) {
      toggleWishlistMutation.mutate()
    }
  }

  const title = product.title || product.name
  const imageUrl = product.primaryImageUrl || product.imageUrl
  const imageAlt = product.primaryImageAlt || product.imageAlt || title
  const categoryLabel = product.categoryName || product.brandName || product.brand || 'Renewable Energy'
  const capacity = product.capacityValue
    ? `${product.capacityValue} ${product.capacityUnit || ''}`.trim()
    : product.capacity || ''
  const specs = product.specs || []
  const compactSpec = capacity || specs[0] || ''
  const defaultSpecs = capacity
    ? [capacity, ...specs.filter((spec) => spec && spec !== capacity)].slice(0, 2)
    : specs.slice(0, 2)
  const sellerName = product.storeName || product.seller?.name || 'Verified Seller'
  const availability = product.availability || { kind: 'in_stock', label: 'Available' }
  const isOutOfStock = availability.kind !== 'in_stock'
  const availQty = typeof product.availableQty === 'number' ? product.availableQty : null
  const stockText = isOutOfStock
    ? 'Out of stock'
    : availQty !== null && availQty > 0 && availQty <= 5
      ? `Only ${availQty} left`
      : '● In stock'
  const avgRating = Number(product.avgRating || 0)
  const reviewCount = Number(product.reviewCount || 0)

  const dest = product.slug ? `/products/${product.slug}` : null

  return (
    <article className={`product-card${isCompact ? ' product-card--compact' : ''}`} data-product-id={product.id || undefined}>
      <div className="product-card-eyebrow">
        <span className="product-card-category">{categoryLabel}</span>
        <span className={`product-card-stock ${isOutOfStock ? 'is-out' : 'is-in'}`}>{stockText}</span>
      </div>
      <div className="product-card-media">
        {dest ? (
          <Link to={dest} className="product-card-media-link block w-full h-full" aria-label={title}>
            {imageUrl ? (
              <img src={imageUrl} alt={imageAlt} width={400} height={300} loading="lazy" />
            ) : (
              <div className="product-card-empty-media">No image</div>
            )}
          </Link>
        ) : imageUrl ? (
          <img src={imageUrl} alt={imageAlt} width={400} height={300} loading="lazy" />
        ) : (
          <div className="product-card-empty-media">No image</div>
        )}
        {product.id && (
          <button
            type="button"
            className={`product-wishlist-btn${isWishlisted ? ' is-active' : ''}${wishlistConfirmed ? ' is-confirmed' : ''}`}
            aria-label={isWishlisted ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
            aria-pressed={isWishlisted}
            onClick={handleWishlistClick}
          >
            <span className="icon-swap" key={isWishlisted ? 'saved' : 'unsaved'}>
              <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
      <div className="product-card-body">
        <h3 className="product-card-title" title={title}>
          {dest ? (
            <Link to={dest} className="hover:underline" style={{ color: 'inherit', textDecoration: 'none' }}>
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {isCompact && compactSpec && (
          <p className="product-card-spec-line" title={compactSpec}>
            {compactSpec}
          </p>
        )}
        <p className="product-seller">by {sellerName}</p>
        {reviewCount > 0 && (
          <p className="product-rating-row" aria-label={`Rated ${avgRating} out of 5 from ${reviewCount} reviews`}>
            <Star size={14} fill="currentColor" aria-hidden="true" />
            <span>{avgRating.toFixed(1)}</span>
            <span className="product-rating-count">({reviewCount})</span>
          </p>
        )}
        {!isCompact && defaultSpecs.length > 0 && (
          <ul className="product-specs">
            {defaultSpecs.map((spec) => (
              <li key={spec}>{spec}</li>
            ))}
          </ul>
        )}
        <div className="product-card-footer">
          <p className="product-price">{formatINR(product.pricePaise)}</p>
          <div className="product-card-actions">
            {dest ? (
              <Link to={dest} className="product-card-cta">
                <span>View product</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : (
              <span className="product-card-cta">
                <span>View product</span>
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            )}
            {product.id && <CompareToggle product={product} variant={isCompact ? 'compact' : 'card'} />}
            {product.id && !isOutOfStock && (
              <button
                type="button"
                className={`button button-amber product-card-quick-add${isCompact ? ' is-icon-only' : ''}${quickCartState?.type === 'success' ? ' is-confirmed' : ''}`}
                disabled={addCartMutation.isPending}
                onClick={handleQuickAddToCart}
                aria-label={`Add ${title} to cart`}
              >
                {quickCartState?.type === 'success' ? <Check size={15} aria-hidden="true" /> : <ShoppingCart size={15} aria-hidden="true" />}
                {!isCompact && (
                  <span>{addCartMutation.isPending ? 'Adding…' : quickCartState?.type === 'success' ? 'Added' : 'Add to cart'}</span>
                )}
              </button>
            )}
          </div>
          {quickCartState?.type === 'error' && (
            <p className="product-card-error" role="status">{quickCartState.text}</p>
          )}
        </div>
      </div>
    </article>
  )
}
