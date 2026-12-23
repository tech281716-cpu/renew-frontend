import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, X } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import { fetchCatalogBrands, fetchCatalogCategories, fetchCatalogProducts } from '@/api/catalog.js'
import { MarketplaceFilterPanel } from '@/components/marketplace/MarketplaceFilterPanel.jsx'
import {
  MarketplaceHeader,
  MarketplacePagination,
  MarketplaceShell,
  MarketplaceSkeletonGrid,
} from '@/components/marketplace/MarketplaceLayout.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { RecentlyViewedRow } from '@/components/shop/RecentlyViewedRow.jsx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { inrToPaise } from '@/utils/format.js'

const SORTS = [
  { value: 'latest', label: 'Latest' },
  { value: 'rating_desc', label: 'Highest rated' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'relevance', label: 'Relevance' },
]

const CATEGORY_SPEC_PRESETS = {
  'solar-panels': ['Cell Type', 'Efficiency', 'Open Circuit Voltage'],
  inverters: ['Phase', 'Output Waveform', 'MPPT Channels'],
  batteries: ['Chemistry', 'Nominal Voltage', 'Cycle Life'],
  accessories: ['IP Rating', 'Conductor', 'Voltage Rating'],
}

export function CatalogPage() {
  const { slug: categorySlugParam } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const containerRef = useRef(null)

  const q = searchParams.get('q') || ''
  const category = categorySlugParam || searchParams.get('category') || ''
  const brand = searchParams.get('brand') || ''
  const minPriceInr = searchParams.get('minPrice') || ''
  const maxPriceInr = searchParams.get('maxPrice') || ''
  const capacityUnit = searchParams.get('capacityUnit') || ''
  const minCapacity = searchParams.get('minCapacity') || ''
  const maxCapacity = searchParams.get('maxCapacity') || ''
  const inStock = searchParams.get('inStock') || 'all'
  const subsidy = searchParams.get('subsidy') || 'all'
  const minRating = searchParams.get('minRating') || ''
  const specKey = searchParams.get('specKey') || ''
  const specValue = searchParams.get('specValue') || ''
  const sort = searchParams.get('sort') || 'latest'
  const page = Math.max(1, Number(searchParams.get('page') || 1))

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useDocumentTitle(
    category ? `${category.replace(/-/g, ' ')} — Marketplace` : q ? `Search: ${q}` : 'Marketplace',
    'Browse verified renewable energy solar panels, inverters, batteries, and accessories.',
  )

  useEffect(() => {
    if (!mobileFiltersOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileFiltersOpen])

  const hasStaggeredGridRef = useRef(false)

  useGSAP(
    () => {
      if (prefersReducedMotion() || !containerRef.current) return
      const headerEl = containerRef.current.querySelector('.mkt-header-card')
      if (headerEl) {
        gsap.from(headerEl, {
          opacity: 0,
          y: 10,
          duration: MOTION_DURATIONS.functional,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'transform,opacity',
        })
      }
    },
    { scope: containerRef },
  )

  const categoriesQuery = useQuery({ queryKey: ['catalog', 'categories'], queryFn: fetchCatalogCategories })
  const brandsQuery = useQuery({ queryKey: ['catalog', 'brands'], queryFn: fetchCatalogBrands })

  const minPricePaise = useMemo(() => (minPriceInr ? inrToPaise(minPriceInr) : undefined), [minPriceInr])
  const maxPricePaise = useMemo(() => (maxPriceInr ? inrToPaise(maxPriceInr) : undefined), [maxPriceInr])

  const productsQuery = useQuery({
    queryKey: [
      'catalog',
      'products',
      {
        page,
        q,
        category,
        brand,
        minPricePaise,
        maxPricePaise,
        capacityUnit,
        minCapacity,
        maxCapacity,
        inStock,
        subsidy,
        minRating,
        specKey,
        specValue,
        sort,
      },
    ],
    queryFn: () =>
      fetchCatalogProducts({
        page,
        pageSize: 24,
        q,
        category,
        brand,
        minPricePaise: minPricePaise ?? undefined,
        maxPricePaise: maxPricePaise ?? undefined,
        capacityUnit: capacityUnit || undefined,
        minCapacity: capacityUnit && minCapacity ? Number(minCapacity) : undefined,
        maxCapacity: capacityUnit && maxCapacity ? Number(maxCapacity) : undefined,
        inStock,
        subsidy,
        minRating: minRating ? Number(minRating) : undefined,
        specKey: specKey || undefined,
        specValue: specValue || undefined,
        sort,
      }),
    placeholderData: (prev) => prev,
  })

  const specPresets = CATEGORY_SPEC_PRESETS[category] || []
  const categories = categoriesQuery.data?.items || []
  const brands = brandsQuery.data?.items || []
  const activeCategory = categories.find((c) => c.slug === category) || null
  const isInvalidCategorySlug =
    Boolean(categorySlugParam) && !categoriesQuery.isPending && !categoriesQuery.isError && !activeCategory
  const items = productsQuery.data?.items || []
  const pagination = productsQuery.data?.pagination || { page: 1, pageSize: 24, total: 0, totalPages: 1 }

  useGSAP(
    () => {
      if (hasStaggeredGridRef.current || prefersReducedMotion() || !containerRef.current) return undefined
      const cards = Array.from(containerRef.current.querySelectorAll('.mkt-product-grid > *')).slice(0, 8)
      if (cards.length === 0) return undefined
      hasStaggeredGridRef.current = true
      gsap.fromTo(
        cards,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: MOTION_DURATIONS.base,
          stagger: 0.035,
          ease: MOTION_EASINGS.entrance,
          clearProps: 'opacity,transform',
        },
      )
      return () => {
        gsap.set(cards, { opacity: 1, clearProps: 'opacity,transform' })
      }
    },
    { scope: containerRef, dependencies: [items.length] },
  )

  const activeChips = useMemo(() => {
    const chips = []
    if (q) chips.push({ key: 'q', label: `Search: "${q}"`, clear: { q: '' } })
    if (!categorySlugParam && category) {
      const catLabel = categories.find((c) => c.slug === category)?.name || category
      chips.push({ key: 'category', label: `Category: ${catLabel}`, clear: { category: '' } })
    }
    if (brand) {
      const brandLabel = brands.find((b) => b.slug === brand)?.name || brand
      chips.push({ key: 'brand', label: `Brand: ${brandLabel}`, clear: { brand: '' } })
    }
    if (minPriceInr || maxPriceInr) {
      chips.push({
        key: 'price',
        label: `Price: ₹${minPriceInr || '0'} – ₹${maxPriceInr || '∞'}`,
        clear: { minPrice: '', maxPrice: '' },
      })
    }
    if (capacityUnit) {
      chips.push({
        key: 'capacity',
        label: `Capacity: ${minCapacity || '0'}–${maxCapacity || '∞'} ${capacityUnit}`,
        clear: { capacityUnit: '', minCapacity: '', maxCapacity: '' },
      })
    }
    if (inStock === 'true') chips.push({ key: 'inStock', label: 'In stock only', clear: { inStock: 'all' } })
    if (subsidy === 'true') chips.push({ key: 'subsidy', label: 'Approved subsidy', clear: { subsidy: 'all' } })
    if (minRating) chips.push({ key: 'minRating', label: `${minRating}★ & above`, clear: { minRating: '' } })
    if (specKey || specValue) {
      chips.push({
        key: 'spec',
        label: `Spec: ${specKey || 'Any'} = ${specValue || 'Any'}`,
        clear: { specKey: '', specValue: '' },
      })
    }
    return chips
  }, [q, categorySlugParam, category, categories, brand, brands, minPriceInr, maxPriceInr, capacityUnit, minCapacity, maxCapacity, inStock, subsidy, minRating, specKey, specValue])

  function updateParam(patch) {
    const next = new URLSearchParams(searchParams)
    for (const [key, val] of Object.entries(patch)) {
      if (val === undefined || val === null || val === '' || val === 'all') {
        next.delete(key)
      } else {
        next.set(key, String(val))
      }
    }
    if (!('page' in patch)) next.delete('page')
    setSearchParams(next)
  }

  function clearFilters() {
    setSearchParams({})
  }

  const filterPanelProps = {
    hideCategory: Boolean(categorySlugParam),
    categories,
    brands,
    specPresets,
    filters: {
      category,
      brand,
      minPriceInr,
      maxPriceInr,
      capacityUnit,
      minCapacity,
      maxCapacity,
      inStock,
      subsidy,
      minRating,
      specKey,
      specValue,
    },
    onUpdate: updateParam,
    onClear: clearFilters,
    activeFilterCount: activeChips.length,
  }

  const breadcrumbs = activeCategory
    ? [
        { label: 'Home', to: '/' },
        { label: 'Marketplace', to: '/products' },
        { label: activeCategory.name },
      ]
    : [
        { label: 'Home', to: '/' },
        { label: 'Marketplace' },
      ]

  const headerTitle = activeCategory
    ? activeCategory.name
    : categorySlugParam
      ? 'Category Not Found'
      : 'Renewable Energy Marketplace'

  const headerDescription = activeCategory?.description
    || (categorySlugParam
      ? 'This product category is unavailable or no longer active.'
      : 'Browse verified solar panels, inverters, batteries, and clean-energy hardware from approved sellers.')

  return (
    <MarketplaceShell
      containerRef={containerRef}
      onSearch={(query) => {
        updateParam({ q: query })
      }}
    >
      <MarketplaceHeader
        breadcrumbs={breadcrumbs}
        title={headerTitle}
        description={headerDescription}
      />

      {isInvalidCategorySlug ? (
        <CatalogueState
          state="empty"
          title="Category not found"
          message="The requested product category does not exist or is currently inactive."
          actionLabel="Browse All Products"
          actionHref="/products"
        />
      ) : (
        <div className="mkt-catalog-layout">
          <aside className="mkt-sidebar mkt-sidebar--desktop" aria-label="Product filters">
            <MarketplaceFilterPanel {...filterPanelProps} />
          </aside>

          <div className="mkt-results-col">
            <div className="mkt-toolbar">
              <div className="mkt-toolbar-left">
                <button
                  type="button"
                  className="button button-outline mkt-mobile-filter-trigger"
                  aria-expanded={mobileFiltersOpen}
                  onClick={() => setMobileFiltersOpen(true)}
                >
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
                </button>
                <p className="mkt-result-count" aria-live="polite">
                  {pagination.total} eligible {pagination.total === 1 ? 'product' : 'products'}
                </p>
              </div>

              <label className="mkt-sort-wrap">
                <span>Sort by</span>
                <select
                  className="mkt-select"
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => updateParam({ sort: e.target.value })}
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {activeChips.length > 0 && (
              <div className="mkt-active-chips" aria-label="Active filters">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="mkt-chip"
                    onClick={() => {
                      updateParam(chip.clear)
                    }}
                  >
                    <span>{chip.label}</span>
                    <X size={13} aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  className="mkt-chip"
                  onClick={clearFilters}
                >
                  Clear all
                </button>
              </div>
            )}

            {productsQuery.isPending ? (
              <MarketplaceSkeletonGrid count={8} />
            ) : productsQuery.isError ? (
              <CatalogueState
                state="error"
                title="Could not load catalogue"
                message={productsQuery.error?.message || 'Unable to load products.'}
                actionLabel="Retry"
                onAction={() => productsQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <div style={{ display: 'grid', gap: 24 }}>
                <CatalogueState
                  state="empty"
                  title="No matching products found"
                  message="Try clearing filters or searching for another renewable energy category."
                  actionLabel="Clear filters"
                  onAction={clearFilters}
                />
                <RecentlyViewedRow />
              </div>
            ) : (
              <>
                <div className="mkt-product-grid">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <MarketplacePagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  onPageChange={(nextPage) => updateParam({ page: nextPage })}
                />
              </>
            )}
          </div>
        </div>
      )}

      {mobileFiltersOpen && (
        <div
          className="mkt-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false)
          }}
        >
          <div className="mkt-drawer-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Filter Products</strong>
              <button
                type="button"
                className="icon-action"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <MarketplaceFilterPanel {...filterPanelProps} />
            <button
              type="button"
              className="button button-amber"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {pagination.total} {pagination.total === 1 ? 'result' : 'results'}
            </button>
          </div>
        </div>
      )}
    </MarketplaceShell>
  )
}
