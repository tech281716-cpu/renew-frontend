import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ChevronLeft, ChevronRight, Layers, ShieldCheck, Sparkles, Truck, Lock, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchCatalogCategories, fetchCatalogProducts } from '@/api/catalog.js'
import { ProductCard } from '@/components/shop/ProductCard.jsx'

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Seller Verification',
    description: 'Every vendor completes business profile and KYC review before listing hardware on the marketplace.',
  },
  {
    icon: CheckCircle2,
    title: 'Product & Image Moderation',
    description: 'Listings and product images pass technical validation and editorial moderation prior to publication.',
  },
  {
    icon: Lock,
    title: 'Secure Payment Experience',
    description: 'Single unified checkout across multiple sellers with server-verified payment capture and idempotency.',
  },
  {
    icon: Truck,
    title: 'Seller-Wise Order Tracking',
    description: 'Track each seller shipment independently through placed, accepted, packed, shipped, and delivered stages.',
  },
]

function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="gh-product-row" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="gh-product-row-item gh-skeleton-glass p-4 space-y-3 animate-pulse">
          <div className="h-40 rounded-xl gh-skeleton-bar" />
          <div className="h-4 w-3/4 rounded gh-skeleton-bar" />
          <div className="h-4 w-1/2 rounded gh-skeleton-bar" />
        </div>
      ))}
    </div>
  )
}

function HorizontalProductRow({ items, sectionLabel }) {
  const trackRef = useRef(null)
  const dragStartRef = useRef(null)
  const dragMovedRef = useRef(false)
  const [scrollState, setScrollState] = useState({ canPrev: false, canNext: false })

  const updateScrollState = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    setScrollState({
      canPrev: el.scrollLeft > 4,
      canNext: el.scrollLeft < maxScroll - 4,
    })
  }, [])

  useEffect(() => {
    updateScrollState()
    window.addEventListener('resize', updateScrollState)
    return () => window.removeEventListener('resize', updateScrollState)
  }, [items, updateScrollState])

  function scrollByStep(direction) {
    const el = trackRef.current
    if (!el) return
    const step = Math.max(260, Math.round(el.clientWidth * 0.78))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  function handlePointerDown(e) {
    dragMovedRef.current = false
    dragStartRef.current = { x: e.clientX, y: e.clientY }
  }

  function handlePointerMove(e) {
    if (!dragStartRef.current) return
    const dx = Math.abs(e.clientX - dragStartRef.current.x)
    const dy = Math.abs(e.clientY - dragStartRef.current.y)
    if (dx > 8 || dy > 10) {
      dragMovedRef.current = true
    }
  }

  function handlePointerEnd() {
    dragStartRef.current = null
    if (dragMovedRef.current) {
      window.setTimeout(() => {
        dragMovedRef.current = false
      }, 60)
    }
  }

  function handleClickCapture(e) {
    if (dragMovedRef.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  return (
    <div className="gh-carousel-wrap">
      <div className="gh-carousel-controls" role="group" aria-label={`${sectionLabel} navigation`}>
        <button
          type="button"
          className="gh-carousel-btn"
          onClick={() => scrollByStep(-1)}
          disabled={!scrollState.canPrev}
          aria-label={`Previous ${sectionLabel}`}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="gh-carousel-btn"
          onClick={() => scrollByStep(1)}
          disabled={!scrollState.canNext}
          aria-label={`Next ${sectionLabel}`}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      <div
        ref={trackRef}
        className="gh-product-row"
        onScroll={updateScrollState}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={handleClickCapture}
        data-animate-stagger
      >
        {items.slice(0, 8).map((product) => (
          <div key={product.id} className="gh-product-row-item">
            <ProductCard product={product} variant="compact" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function ShopByCategorySection() {
  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', { limit: 8 }],
    queryFn: () => fetchCatalogCategories({ limit: 8 }),
    staleTime: 60_000,
  })

  const categories = categoriesQuery.data?.items || []

  return (
    <section
      className="gh-landing-section"
      aria-labelledby="shop-by-category-heading"
      data-animate="reveal"
    >
      <div className="gh-landing-container">
        <div className="gh-section-header">
          <div>
            <p className="gh-section-eyebrow text-xs font-bold uppercase mb-1">Browse Clean Energy</p>
            <h2 id="shop-by-category-heading" className="gh-section-heading text-2xl sm:text-3xl font-bold">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="gh-section-link inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            Browse All Categories <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

      {categoriesQuery.isPending && <ProductGridSkeleton count={4} />}

      {categoriesQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3" role="alert">
          <span>Unable to load marketplace categories right now.</span>
          <button type="button" className="button button-outline text-xs" onClick={() => categoriesQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {!categoriesQuery.isPending && !categoriesQuery.isError && categories.length === 0 && (
        <div className="gh-empty-glass p-6 text-sm">
          No active product categories are available yet.
        </div>
      )}

      {categories.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-animate-stagger>
          {categories.slice(0, 8).map((cat) => {
            const dest = `/category/${cat.slug}`
            return (
              <Link
                key={cat.id}
                to={dest}
                className="gh-glass-card group p-5 flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="gh-icon-badge inline-flex items-center justify-center w-10 h-10 rounded-xl">
                    <Layers size={18} aria-hidden="true" />
                  </span>
                  <span className="gh-glass-card__meta text-xs font-semibold">
                    {cat.eligibleProductCount} {cat.eligibleProductCount === 1 ? 'product' : 'products'}
                  </span>
                </div>
                <div>
                  <h3 className="gh-glass-card__title text-base font-bold">{cat.name}</h3>
                  {cat.description && (
                    <p className="gh-glass-card__meta text-xs mt-1 line-clamp-2">{cat.description}</p>
                  )}
                </div>
                <span className="gh-section-link inline-flex items-center gap-1 text-xs font-semibold">
                  Explore <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      )}
      </div>
    </section>
  )
}

export function NewArrivalsSection() {
  const query = useQuery({
    queryKey: ['catalog', 'products', 'landing-new-arrivals'],
    queryFn: () => fetchCatalogProducts({ page: 1, pageSize: 8, sort: 'latest' }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  })

  const items = query.data?.items || []

  return (
    <section
      id="new-arrivals"
      className="gh-landing-section"
      aria-labelledby="new-arrivals-heading"
      data-animate="reveal"
    >
      <div className="gh-landing-container">
        <div className="gh-section-header">
          <div>
            <p className="gh-section-eyebrow text-xs font-bold uppercase mb-1 inline-flex items-center gap-1">
              <Sparkles size={13} aria-hidden="true" /> Just Added
            </p>
            <h2 id="new-arrivals-heading" className="gh-section-heading text-2xl sm:text-3xl font-bold">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/products?sort=latest"
            className="gh-section-link inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            View All New Arrivals <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

      {query.isPending && <ProductGridSkeleton count={4} />}

      {query.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3" role="alert">
          <span>Unable to load new arrivals right now.</span>
          <button type="button" className="button button-outline text-xs" onClick={() => query.refetch()}>
            Retry
          </button>
        </div>
      )}

      {!query.isPending && !query.isError && items.length === 0 && (
        <div className="gh-empty-glass p-6 text-sm">
          No published products are currently listed. Check back soon for verified solar and energy storage equipment.
        </div>
      )}

      {items.length > 0 && (
        <HorizontalProductRow items={items} sectionLabel="New Arrivals" />
      )}
      </div>
    </section>
  )
}

export function DiscoverProductsSection({ newArrivalIds = [] }) {
  const [selectedCategory, setSelectedCategory] = useState('')
  const arrivalsQuery = useQuery({
    queryKey: ['catalog', 'products', 'landing-new-arrivals'],
    queryFn: () => fetchCatalogProducts({ page: 1, pageSize: 8, sort: 'latest' }),
    staleTime: 30_000,
    enabled: newArrivalIds.length === 0,
  })

  const arrivalIds = useMemo(() => {
    if (newArrivalIds.length > 0) return newArrivalIds.slice(0, 24)
    return (arrivalsQuery.data?.items || []).map((p) => p.id).slice(0, 24)
  }, [newArrivalIds, arrivalsQuery.data])

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', { limit: 8 }],
    queryFn: () => fetchCatalogCategories({ limit: 8 }),
    staleTime: 60_000,
  })

  const discoveryReady = Boolean(selectedCategory) || newArrivalIds.length > 0 || !arrivalsQuery.isPending
  const activeExcludeIds = selectedCategory ? [] : arrivalIds

  const productsQuery = useQuery({
    queryKey: ['catalog', 'products', 'landing-discover', selectedCategory, activeExcludeIds],
    queryFn: () =>
      fetchCatalogProducts({
        page: 1,
        pageSize: 8,
        category: selectedCategory || undefined,
        excludeIds: activeExcludeIds,
        sort: 'latest',
      }),
    enabled: discoveryReady,
    staleTime: 30_000,
  })

  const categories = categoriesQuery.data?.items || []
  const items = useMemo(() => {
    const raw = productsQuery.data?.items || []
    if (!selectedCategory && arrivalIds.length > 0) {
      const arrivalSet = new Set(arrivalIds)
      return raw.filter((p) => !arrivalSet.has(p.id)).slice(0, 8)
    }
    return raw.slice(0, 8)
  }, [productsQuery.data, selectedCategory, arrivalIds])

  const viewAllDest = selectedCategory ? `/category/${selectedCategory}` : '/products'

  return (
    <section
      id="products"
      className="gh-landing-section"
      aria-labelledby="discover-products-heading"
      data-animate="reveal"
    >
      <div className="gh-landing-container">
        <div className="gh-section-header">
          <div>
            <p className="gh-section-eyebrow text-xs font-bold uppercase mb-1">Clean Energy Catalogue</p>
            <h2 id="discover-products-heading" className="gh-section-heading text-2xl sm:text-3xl font-bold">
              Discover Our Products
            </h2>
          </div>
          <Link
            to={viewAllDest}
            className="gh-section-link inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            View All Products <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2.5 mb-6" role="tablist" aria-label="Filter discovered products by category">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === ''}
            onClick={() => setSelectedCategory('')}
            className={`gh-category-chip px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              selectedCategory === '' ? 'gh-category-chip--active' : ''
            }`}
          >
            All Products
          </button>
          {categories.slice(0, 8).map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.slug}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`gh-category-chip px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                selectedCategory === cat.slug ? 'gh-category-chip--active' : ''
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

      {productsQuery.isPending && <ProductGridSkeleton count={4} />}

      {productsQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3" role="alert">
          <span>Unable to load marketplace products right now.</span>
          <button type="button" className="button button-outline text-xs" onClick={() => productsQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {!productsQuery.isPending && !productsQuery.isError && items.length === 0 && (
        <div className="gh-empty-glass p-6 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>
            {selectedCategory
              ? 'No eligible products found in this category yet.'
              : 'All recent products are featured in New Arrivals above. Select a category or explore the full catalogue.'}
          </span>
          <Link to={viewAllDest} className="gh-section-link font-semibold hover:underline">
            Browse Catalogue →
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <HorizontalProductRow items={items} sectionLabel="Discover Our Products" />
      )}
      </div>
    </section>
  )
}

export function WhyShopSection() {
  return (
    <section
      className="gh-landing-section"
      aria-labelledby="why-shop-heading"
      data-animate="reveal"
    >
      <div className="gh-landing-container">
        <div className="gh-section-header">
          <div>
            <p className="gh-section-eyebrow text-xs font-bold uppercase mb-1">Why Customers Choose Us</p>
            <h2 id="why-shop-heading" className="gh-section-heading text-2xl sm:text-3xl font-bold">
              Why Shop With Green Hour Energy
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-animate-stagger>
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon
            return (
              <div key={pillar.title} className="gh-trust-card p-5 space-y-2.5">
                <span className="gh-icon-badge inline-flex items-center justify-center w-9 h-9 rounded-xl">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <h3 className="gh-trust-card__title text-sm font-bold">{pillar.title}</h3>
                <p className="gh-trust-card__desc text-xs leading-relaxed">{pillar.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
