import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleAlert, Expand, Heart, ShieldCheck, Star, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { addCartItem } from '@/api/cart.js'
import { fetchCatalogProductBySlug } from '@/api/catalog.js'
import {
  createBuyerReview,
  fetchBuyerReviewEligibility,
  fetchProductReviews,
  updateBuyerReview,
} from '@/api/reviews.js'
import { addProductToWishlist, fetchBuyerWishlist, removeProductFromWishlist } from '@/api/wishlist.js'
import { CompareToggle } from '@/components/comparison/CompareToggle.jsx'
import { MarketplaceBreadcrumbs, MarketplaceShell } from '@/components/marketplace/MarketplaceLayout.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { StatusIndicator } from '@/components/shared/StatusIndicator.jsx'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { RecentlyViewedRow } from '@/components/shop/RecentlyViewedRow.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed.js'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatDate, formatINR } from '@/utils/format.js'

export function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'

  const containerRef = useRef(null)
  const galleryImgRef = useRef(null)
  const hasSwitchedImageRef = useRef(false)
  const mainCtaRef = useRef(null)
  const zoomBtnRef = useRef(null)
  const lightboxDialogRef = useRef(null)
  const tabRefs = useRef({})
  const [mainCtaVisible, setMainCtaVisible] = useState(true)

  const [slugState, setSlugState] = useState({ slug, activeImageIdx: 0, activeTab: 'overview', qty: 1, cartFeedback: null, lightboxOpen: false })
  const activeImageIdx = slugState.slug === slug ? slugState.activeImageIdx : 0
  const activeTab = slugState.slug === slug ? slugState.activeTab : 'overview'
  const qty = slugState.slug === slug ? slugState.qty : 1
  const cartFeedback = slugState.slug === slug ? slugState.cartFeedback : null
  const lightboxOpen = slugState.slug === slug ? slugState.lightboxOpen : false

  const patchSlugState = (patch) =>
    setSlugState((prev) => {
      const base = prev.slug === slug ? prev : { slug, activeImageIdx: 0, activeTab: 'overview', qty: 1, cartFeedback: null, lightboxOpen: false }
      return { ...base, ...patch }
    })
  const setActiveImageIdx = (idx) => patchSlugState({ activeImageIdx: idx })
  const setActiveTab = (tab) => patchSlugState({ activeTab: tab })
  const setQty = (nextQty) =>
    setSlugState((prev) => {
      const base = prev.slug === slug ? prev : { slug, activeImageIdx: 0, activeTab: 'overview', qty: 1, cartFeedback: null, lightboxOpen: false }
      const val = typeof nextQty === 'function' ? nextQty(base.qty) : nextQty
      return { ...base, qty: val }
    })
  const setCartFeedback = (fb) => patchSlugState({ cartFeedback: fb })
  const setLightboxOpen = (open) => patchSlugState({ lightboxOpen: open })
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [editingReview, setEditingReview] = useState(false)
  const [reviewFeedback, setReviewFeedback] = useState(null)

  const query = useQuery({
    queryKey: ['catalog', 'product', slug],
    queryFn: () => fetchCatalogProductBySlug(slug),
  })

  const reviewsQuery = useQuery({
    queryKey: ['catalog', 'product', slug, 'reviews'],
    queryFn: () => fetchProductReviews(slug),
    enabled: Boolean(query.data?.slug),
  })

  const wishlistQuery = useQuery({
    queryKey: ['buyer-wishlist'],
    queryFn: fetchBuyerWishlist,
    enabled: isBuyer,
    staleTime: 30_000,
  })

  const eligibilityQuery = useQuery({
    queryKey: ['buyer-review-eligibility', query.data?.id],
    queryFn: () => fetchBuyerReviewEligibility(query.data.id),
    enabled: isBuyer && Boolean(query.data?.id),
  })

  const [cartAddedPulse, setCartAddedPulse] = useState(false)
  const [wishlistAddedPulse, setWishlistAddedPulse] = useState(false)

  useEffect(() => {
    if (!cartAddedPulse) return undefined
    const timer = window.setTimeout(() => setCartAddedPulse(false), 1500)
    return () => window.clearTimeout(timer)
  }, [cartAddedPulse])

  useEffect(() => {
    if (!wishlistAddedPulse) return undefined
    const timer = window.setTimeout(() => setWishlistAddedPulse(false), 1500)
    return () => window.clearTimeout(timer)
  }, [wishlistAddedPulse])

  useEffect(() => {
    if (!lightboxOpen) return undefined
    document.body.classList.add('aw-focus-staged')
    return () => document.body.classList.remove('aw-focus-staged')
  }, [lightboxOpen])

  const addMutation = useMutation({
    mutationFn: ({ productId, quantity }) => addCartItem({ productId, quantity }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data)
      setCartFeedback({ type: 'success', text: 'Added to your shopping cart.' })
      setCartAddedPulse(true)
    },
    onError: (err) => setCartFeedback({ type: 'error', text: err.message || 'Could not add item to cart.' }),
  })

  const product = query.data
  const { recordSlug } = useRecentlyViewed()
  const recordedSlugRef = useRef(null)

  useEffect(() => {
    if (!query.isSuccess || !product?.slug) return
    const inStock = product.isPurchasable !== false && Number(product.availableQty ?? 1) > 0
    if (!inStock) return
    if (recordedSlugRef.current === product.slug) return
    recordedSlugRef.current = product.slug
    recordSlug(product.slug)
  }, [query.isSuccess, product?.slug, product?.isPurchasable, product?.availableQty, recordSlug])
  useDocumentTitle(
    product?.title || 'Product Details',
    product?.shortSummary || product?.description?.slice(0, 155) || 'Renewable energy product specifications and pricing.',
  )
  const wishlistedIds = wishlistQuery.data?.productIds || []
  const isWishlisted = isBuyer && Boolean(product?.id && wishlistedIds.includes(product.id))

  const wishlistMutation = useMutation({
    mutationFn: () => (isWishlisted ? removeProductFromWishlist(product.id) : addProductToWishlist(product.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buyer-wishlist'] })
      if (!isWishlisted) {
        setWishlistAddedPulse(true)
      }
    },
  })

  const submitReviewMutation = useMutation({
    mutationFn: (payload) =>
      editingReview && eligibilityQuery.data?.myReview?.id
        ? updateBuyerReview(eligibilityQuery.data.myReview.id, payload)
        : createBuyerReview(product.id, payload),
    onSuccess: () => {
      setReviewFeedback({ type: 'success', text: editingReview ? 'Review updated.' : 'Thank you! Your verified review is published.' })
      setEditingReview(false)
      queryClient.invalidateQueries({ queryKey: ['catalog', 'product', slug, 'reviews'] })
      queryClient.invalidateQueries({ queryKey: ['catalog', 'product', slug] })
      queryClient.invalidateQueries({ queryKey: ['buyer-review-eligibility', product?.id] })
    },
    onError: (err) => setReviewFeedback({ type: 'error', text: err.message || 'Could not save review.' }),
  })

  const images = product?.images || []
  const safeImageIdx = images.length > 0 ? Math.min(activeImageIdx, images.length - 1) : 0
  const activeImage = images[safeImageIdx] || null

  useEffect(() => {
    const el = mainCtaRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        setMainCtaVisible(entry.isIntersecting)
      },
      { threshold: 0.1 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [product?.id, product?.isPurchasable])

  useEffect(() => {
    if (!lightboxOpen) return undefined
    const dialogEl = lightboxDialogRef.current
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      [...(dialogEl?.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])') ?? [])]
    focusables()[0]?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        patchSlugState({ lightboxOpen: false })
        return
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        e.preventDefault()
        setActiveImageIdx((i) => (i - 1 + images.length) % images.length)
        return
      }
      if (e.key === 'ArrowRight' && images.length > 1) {
        e.preventDefault()
        setActiveImageIdx((i) => (i + 1) % images.length)
        return
      }
      if (e.key === 'Tab') {
        const items = focusables()
        if (!items.length) return
        const first = items[0]
        const last = items.at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      zoomBtnRef.current?.focus()
    }
  }, [lightboxOpen, images.length])

  useGSAP(
    () => {
      if (prefersReducedMotion() || !containerRef.current || !product) return
      const heroGrid = containerRef.current.querySelector('.pdp-hero-grid')
      if (heroGrid) {
        gsap.from(heroGrid, {
          opacity: 0,
          y: 10,
          duration: MOTION_DURATIONS.functional,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'transform,opacity',
        })
      }
    },
    { scope: containerRef, dependencies: [product?.id] }
  )

  useGSAP(
    () => {
      if (!hasSwitchedImageRef.current) {
        hasSwitchedImageRef.current = true
        return
      }
      if (prefersReducedMotion() || !galleryImgRef.current) return
      gsap.fromTo(
        galleryImgRef.current,
        { opacity: 0.68, scale: 1.015 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.24,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'transform,opacity',
        }
      )
    },
    { dependencies: [safeImageIdx] }
  )

  function handleAddToCart() {
    if (addMutation.isPending) return
    setCartFeedback(null)
    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/products/${slug}`)}`)
      return
    }
    if (role !== 'buyer') {
      setCartFeedback({ type: 'error', text: 'Sign in with a Customer account to add items to a cart.' })
      return
    }
    addMutation.mutate({ productId: product.id, quantity: qty })
  }

  function handleToggleWishlist() {
    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/products/${slug}`)}`)
      return
    }
    if (role !== 'buyer') {
      setCartFeedback({ type: 'error', text: 'Sign in with a Customer account to save items to a wishlist.' })
      return
    }
    if (product?.id && !wishlistMutation.isPending) {
      wishlistMutation.mutate()
    }
  }

  function startEditReview(existing) {
    setReviewRating(existing.rating)
    setReviewTitle(existing.title || '')
    setReviewComment(existing.comment || '')
    setEditingReview(true)
    setReviewFeedback(null)
  }

  const reviewSummary = reviewsQuery.data?.summary || {
    avgRating: product?.avgRating || 0,
    reviewCount: product?.reviewCount || 0,
  }
  const reviewsList = reviewsQuery.data?.items || []
  const eligibility = eligibilityQuery.data

  const specsCount = product?.specifications?.length || 0
  const subsidiesCount = product?.approvedSubsidies?.length || 0

  const tabs = useMemo(() => {
    const list = [
      { id: 'overview', label: 'Overview' },
      { id: 'specs', label: `Technical Specifications (${specsCount})` },
      { id: 'reviews', label: `Reviews (${reviewSummary.reviewCount || 0})` },
    ]
    if (subsidiesCount > 0) {
      list.push({ id: 'subsidies', label: `Subsidies (${subsidiesCount})` })
    }
    return list
  }, [specsCount, subsidiesCount, reviewSummary.reviewCount])

  const breadcrumbs = product
    ? [
        { label: 'Home', to: '/' },
        { label: 'Marketplace', to: '/products' },
        { label: product.categoryName, to: `/category/${product.categorySlug}` },
        { label: product.title },
      ]
    : [
        { label: 'Home', to: '/' },
        { label: 'Marketplace', to: '/products' },
      ]

  return (
    <MarketplaceShell containerRef={containerRef}>
      {query.isPending ? (
        <CatalogueState state="loading" title="Loading product details" message="Fetching verified product specifications and availability." />
      ) : query.isError ? (
        <CatalogueState
          state="error"
          title="Product unavailable"
          message={query.error?.message || 'This product could not be loaded or is not publicly available.'}
          actionLabel="Browse marketplace"
          actionHref="/products"
        />
      ) : product ? (
        <>
          <MarketplaceBreadcrumbs items={breadcrumbs} />

          <div className="pdp-hero-grid">
            {/* Gallery */}
            <div className="pdp-gallery-card">
              <div className="pdp-stage">
                {activeImage ? (
                  <img
                    ref={galleryImgRef}
                    src={activeImage.url}
                    alt={activeImage.altText || product.title}
                    width={800}
                    height={600}
                  />
                ) : (
                  <span style={{ color: 'var(--aw-grey)', fontSize: 14 }}>No product image available</span>
                )}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="pdp-stage-nav pdp-stage-nav--prev"
                      aria-label="Previous product image"
                      onClick={() => setActiveImageIdx((i) => (i - 1 + images.length) % images.length)}
                    >
                      <ChevronLeft size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pdp-stage-nav pdp-stage-nav--next"
                      aria-label="Next product image"
                      onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                    >
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </>
                )}
                {activeImage && (
                  <div className="pdp-stage-badge-row">
                    <span className="pdp-stage-count">{safeImageIdx + 1} / {images.length}</span>
                    <button
                      ref={zoomBtnRef}
                      type="button"
                      className="pdp-zoom-btn"
                      aria-label="Open full-screen image preview"
                      onClick={() => setLightboxOpen(true)}
                    >
                      <Expand size={13} aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="pdp-thumbs" role="group" aria-label="Product image thumbnails">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      className={`pdp-thumb-btn${idx === safeImageIdx ? ' is-active' : ''}`}
                      aria-label={`View image ${idx + 1}: ${img.altText || product.title}`}
                      aria-pressed={idx === safeImageIdx}
                      onClick={() => setActiveImageIdx(idx)}
                    >
                      <img src={img.url} alt={img.altText || product.title} loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Information & Purchasing */}
            <div className="pdp-info-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {product.brandName && <span className="dash-status-pill">{product.brandName}</span>}
                <StatusIndicator tone={product.isPurchasable ? 'verified' : 'warning'}>
                  {product.isPurchasable ? `${product.availableQty} available` : 'Out of stock'}
                </StatusIndicator>
              </div>

              <h1 className="pdp-title">{product.title}</h1>

              {reviewSummary.reviewCount > 0 && (
                <button
                  type="button"
                  className="product-rating-row"
                  style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', width: 'fit-content' }}
                  onClick={() => setActiveTab('reviews')}
                >
                  <Star size={16} fill="currentColor" aria-hidden="true" />
                  <strong>{Number(reviewSummary.avgRating).toFixed(1)}</strong>
                  <span className="product-rating-count">
                    ({reviewSummary.reviewCount} verified {reviewSummary.reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </button>
              )}

              {product.shortSummary && (
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--aw-slate)' }}>{product.shortSummary}</p>
              )}

              <div className="pdp-price-block">
                <p className="pdp-price-row">
                  <span>{formatINR(product.pricePaise)}</span>
                  <span className="pdp-price-note">Tax-inclusive price</span>
                </p>
                {qty > 1 && (
                  <p className="pdp-line-total">
                    Total for {qty}: <strong>{formatINR(product.pricePaise * qty)}</strong>
                  </p>
                )}
                {subsidiesCount > 0 && (
                  <p className="pdp-subsidy-note">
                    Eligible for {subsidiesCount} approved {subsidiesCount === 1 ? 'subsidy' : 'subsidies'}
                  </p>
                )}
              </div>

              <div className="pdp-meta-grid">
                <div>
                  Seller
                  <strong>
                    {product.storeName} {product.sellerStateCode ? `(${product.sellerStateCode})` : ''}
                  </strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#14532d', fontWeight: 600, fontSize: 12, marginTop: 2 }}>
                    <ShieldCheck size={13} aria-hidden="true" /> Verified seller
                  </span>
                </div>
                <div>
                  Warranty
                  <strong>{product.warrantyMonths} months</strong>
                </div>
                {product.capacityValue && (
                  <div>
                    Rated capacity
                    <strong>{product.capacityValue} {product.capacityUnit}</strong>
                  </div>
                )}
                {product.sku && (
                  <div>
                    Model / SKU
                    <strong>{product.sku}</strong>
                  </div>
                )}
              </div>

              {product.isPurchasable ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="pdp-actions-row" ref={mainCtaRef}>
                    <div className="product-qty-stepper" aria-label="Quantity selector">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={addMutation.isPending || qty <= 1}
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        aria-label="Quantity"
                        min={1}
                        max={product.availableQty}
                        value={qty}
                        onChange={(e) => setQty(Math.max(1, Math.min(product.availableQty, Number(e.target.value || 1))))}
                      />
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={addMutation.isPending || qty >= product.availableQty}
                        onClick={() => setQty((q) => Math.min(product.availableQty, q + 1))}
                      >
                        +
                      </button>
                    </div>
                    <button
                      className={`button button-amber${cartAddedPulse ? ' is-confirmed' : ''}`}
                      type="button"
                      disabled={addMutation.isPending || product.availableQty < 1}
                      onClick={handleAddToCart}
                    >
                      {cartAddedPulse ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Check size={16} aria-hidden="true" /> Added
                        </span>
                      ) : addMutation.isPending ? (
                        'Adding to cart…'
                      ) : (
                        'Add to cart'
                      )}
                    </button>
                    <button
                      className={`button button-outline${wishlistAddedPulse ? ' is-confirmed' : ''}`}
                      type="button"
                      disabled={wishlistMutation.isPending}
                      onClick={handleToggleWishlist}
                      aria-pressed={isWishlisted}
                    >
                      <span className="icon-swap" key={isWishlisted ? 'saved' : 'unsaved'}>
                        <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} aria-hidden="true" />
                      </span>
                      {wishlistAddedPulse ? 'Saved' : isWishlisted ? 'Saved in wishlist' : 'Save to wishlist'}
                    </button>
                    <CompareToggle product={product} variant="detail" />
                  </div>
                  {cartFeedback && (
                    <div className={`auth-alert ${cartFeedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`} role="status">
                      {cartFeedback.text}{' '}
                      {cartFeedback.type === 'success' && (
                        <span className="inline-flex flex-wrap gap-3 ml-1">
                          <Link to="/cart" style={{ fontWeight: 600 }}>View cart</Link>
                          <Link to="/checkout" style={{ fontWeight: 600 }}>Proceed to checkout</Link>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="pdp-oos-actions" ref={mainCtaRef} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                  <div className="auth-alert auth-alert-error" style={{ flex: '1 1 240px', margin: 0 }}>
                    Currently out of stock. This listing remains visible for specification reference.
                  </div>
                  <CompareToggle product={product} variant="detail" />
                </div>
              )}

              <div className="pdp-trust-row" aria-label="Seller and warranty details">
                {product.storeName && <span>Sold by <strong>{product.storeName}</strong></span>}
                {product.sellerVerified && (
                  <span className="pdp-trust-verified">
                    <ShieldCheck size={13} aria-hidden="true" /> Verified seller
                  </span>
                )}
                {product.sellerServiceRegion && <span>Service: {product.sellerServiceRegion}</span>}
                {product.warrantyMonths > 0 && <span>{product.warrantyMonths}-month warranty</span>}
              </div>

              <p style={{ margin: 0, fontSize: 12, color: 'var(--aw-grey)' }}>
                {product.isPurchasable
                  ? 'Adding to cart does not reserve stock; final availability is revalidated at checkout.'
                  : 'Unavailable until seller replenishes stock.'}
              </p>
            </div>
          </div>

          {/* Structured Product Details Tabs */}
          <section className="pdp-tabs-card" aria-label="Product details">
            <div className="pdp-tablist" role="tablist" aria-label="Product sections">
              {tabs.map((tab, tabIdx) => (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el
                  }}
                  id={`pdp-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`pdp-panel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  className={`pdp-tab-btn${activeTab === tab.id ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => {
                    let nextIdx = null
                    if (e.key === 'ArrowRight') nextIdx = (tabIdx + 1) % tabs.length
                    else if (e.key === 'ArrowLeft') nextIdx = (tabIdx - 1 + tabs.length) % tabs.length
                    else if (e.key === 'Home') nextIdx = 0
                    else if (e.key === 'End') nextIdx = tabs.length - 1
                    else if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setActiveTab(tab.id)
                      return
                    }
                    if (nextIdx !== null) {
                      e.preventDefault()
                      const targetTab = tabs[nextIdx]
                      setActiveTab(targetTab.id)
                      tabRefs.current[targetTab.id]?.focus()
                    }
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <div id="pdp-panel-overview" role="tabpanel" aria-labelledby="pdp-tab-overview" style={{ display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Product Overview</h2>
                <p style={{ margin: 0, lineHeight: 1.7, color: 'var(--aw-slate)' }}>{product.description}</p>
              </div>
            )}

            {activeTab === 'specs' && (
              <div id="pdp-panel-specs" role="tabpanel" aria-labelledby="pdp-tab-specs" style={{ display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Technical Specifications</h2>
                {product.specifications?.length ? (
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <tbody>
                        {product.specifications.map((s) => (
                          <tr key={s.id}>
                            <th style={{ textAlign: 'left', width: '40%' }}>{s.specKey}</th>
                            <td>{s.specValue} {s.unit || ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ margin: 0, color: 'var(--aw-grey)', fontSize: 14 }}>No specifications listed.</p>
                )}
              </div>
            )}

            {activeTab === 'subsidies' && product.approvedSubsidies?.length > 0 && (
              <div role="tabpanel" aria-label="Available Subsidies" style={{ display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                  <CircleAlert size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Government Subsidy Information
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>{product.subsidyDisclaimer}</p>
                <div style={{ display: 'grid', gap: 12 }}>
                  {product.approvedSubsidies.map((sub) => (
                    <div key={sub.id} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--aw-border)', display: 'grid', gap: 6 }}>
                      <strong>{sub.name} — {sub.authority}</strong>
                      <span style={{ fontSize: 14 }}>{sub.summary}</span>
                      <span style={{ fontSize: 13, color: 'var(--aw-grey)' }}>Indicative benefit: {sub.amountText} · Eligibility: {sub.eligibility}</span>
                      <a className="button-text-link" href={sub.officialUrl} target="_blank" rel="noreferrer">
                        Official source <ArrowUpRight size={14} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div role="tabpanel" aria-label="Customer Reviews" style={{ display: 'grid', gap: 14 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Verified Customer Reviews</h2>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--aw-grey)' }}>
                    {reviewSummary.reviewCount > 0
                      ? `${Number(reviewSummary.avgRating).toFixed(1)} out of 5 stars (${reviewSummary.reviewCount} verified ${reviewSummary.reviewCount === 1 ? 'review' : 'reviews'})`
                      : 'No verified reviews yet for this product.'}
                  </p>
                </div>

                {reviewFeedback && (
                  <div className={`auth-alert ${reviewFeedback.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`} role="status">
                    {reviewFeedback.text}
                  </div>
                )}

                {isBuyer && eligibility && (
                  <div className="review-eligibility-box">
                    {eligibility.eligible || editingReview ? (
                      <form
                        className="review-form"
                        onSubmit={(e) => {
                          e.preventDefault()
                          submitReviewMutation.mutate({
                            rating: Number(reviewRating),
                            title: reviewTitle.trim(),
                            comment: reviewComment.trim(),
                          })
                        }}
                      >
                        <h3 style={{ margin: 0, fontSize: 16 }}>
                          {editingReview ? 'Edit your review' : 'Write a verified purchase review'}
                        </h3>
                        <label className="dash-field">
                          <span>Rating</span>
                          <select
                            className="auth-input"
                            style={{ maxWidth: 180 }}
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                          >
                            <option value={5}>5 ★ — Excellent</option>
                            <option value={4}>4 ★ — Very Good</option>
                            <option value={3}>3 ★ — Good</option>
                            <option value={2}>2 ★ — Fair</option>
                            <option value={1}>1 ★ — Poor</option>
                          </select>
                        </label>
                        <label className="dash-field">
                          <span>Review title</span>
                          <input
                            type="text"
                            className="auth-input"
                            maxLength={160}
                            placeholder="Summarize your experience"
                            value={reviewTitle}
                            onChange={(e) => setReviewTitle(e.target.value)}
                          />
                        </label>
                        <label className="dash-field">
                          <span>Feedback</span>
                          <textarea
                            className="auth-input"
                            rows={3}
                            maxLength={1500}
                            placeholder="Share build quality, performance, and installation notes"
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                          />
                        </label>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <button type="submit" className="button button-navy" disabled={submitReviewMutation.isPending}>
                            {submitReviewMutation.isPending ? 'Saving…' : editingReview ? 'Update review' : 'Submit review'}
                          </button>
                          {editingReview && (
                            <button type="button" className="button button-outline" onClick={() => setEditingReview(false)}>
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    ) : eligibility.hasReviewed && eligibility.myReview ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 14 }}>
                          You rated this product <strong>{eligibility.myReview.rating} ★</strong>
                          {eligibility.myReview.status === 'hidden' ? ' (hidden by moderator)' : ''}.
                        </span>
                        <button type="button" className="button button-outline button-sm" onClick={() => startEditReview(eligibility.myReview)}>
                          Edit your review
                        </button>
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>
                        Verified-purchase reviews can be submitted after your order containing this product is delivered.
                      </p>
                    )}
                  </div>
                )}

                {reviewsList.length > 0 && (
                  <div className="reviews-list">
                    {reviewsList.map((rev) => (
                      <article key={rev.id} className="review-item-card">
                        <div className="review-item-head">
                          <span className="review-item-stars" aria-label={`${rev.rating} out of 5 stars`}>
                            {'★'.repeat(rev.rating)}
                            {'☆'.repeat(5 - rev.rating)}
                          </span>
                          <StatusIndicator tone="verified">Verified Purchase</StatusIndicator>
                          <span className="review-item-date">{formatDate(rev.createdAt)}</span>
                        </div>
                        {rev.title && <h3 className="review-item-title">{rev.title}</h3>}
                        {rev.comment && <p className="review-item-comment">{rev.comment}</p>}
                        <p className="review-item-author">By {rev.buyerName}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {product.relatedProducts?.length > 0 && (
            <section style={{ display: 'grid', gap: 16 }}>
              <h2 style={{ margin: 0 }}>Related products in {product.categoryName}</h2>
              <div className="mkt-product-grid">
                {product.relatedProducts.map((rel) => <ProductCard key={rel.id} product={rel} />)}
              </div>
            </section>
          )}

          <RecentlyViewedRow excludeSlug={product.slug} />

          {lightboxOpen && activeImage && (
            <div
              className="pdp-lightbox-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label={`Full-screen preview of ${product.title}`}
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightboxOpen(false)
              }}
            >
              <div className="pdp-lightbox-dialog" ref={lightboxDialogRef}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <strong>{product.title} ({safeImageIdx + 1} / {images.length})</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="icon-action"
                          aria-label="Previous image"
                          onClick={() => setActiveImageIdx((i) => (i - 1 + images.length) % images.length)}
                        >
                          <ChevronLeft size={18} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-action"
                          aria-label="Next image"
                          onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                        >
                          <ChevronRight size={18} aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button type="button" className="icon-action" aria-label="Close preview" onClick={() => setLightboxOpen(false)}>
                      <X size={20} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <img src={activeImage.url} alt={activeImage.altText || product.title} width={800} height={600} />
              </div>
            </div>
          )}

          {!mainCtaVisible && (
            <div className="pdp-mobile-sticky-bar" role="region" aria-label="Quick purchase bar">
              <div className="pdp-sticky-meta">
                <strong className="pdp-sticky-price">{formatINR(product.pricePaise)}</strong>
                <span className="pdp-sticky-stock">
                  {product.isPurchasable ? `${product.availableQty} available` : 'Out of stock'}
                </span>
              </div>
              <button
                className={`button button-amber pdp-sticky-cta${cartAddedPulse ? ' is-confirmed' : ''}`}
                type="button"
                disabled={addMutation.isPending || !product.isPurchasable || product.availableQty < 1}
                onClick={handleAddToCart}
              >
                {cartAddedPulse ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Check size={15} aria-hidden="true" /> Added
                  </span>
                ) : addMutation.isPending ? (
                  'Adding…'
                ) : !product.isPurchasable || product.availableQty < 1 ? (
                  'Out of stock'
                ) : (
                  'Add to cart'
                )}
              </button>
            </div>
          )}
        </>
      ) : null}
    </MarketplaceShell>
  )
}
