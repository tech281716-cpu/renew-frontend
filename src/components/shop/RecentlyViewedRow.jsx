import { useEffect, useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { fetchCatalogProductBySlug } from '@/api/catalog.js'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed.js'

const MAX_DISPLAY_ITEMS = 6

export function RecentlyViewedRow({ excludeSlug = null }) {
  const { slugs, removeSlug, clearAll } = useRecentlyViewed()

  const candidateSlugs = useMemo(
    () => slugs.filter((s) => s !== excludeSlug).slice(0, MAX_DISPLAY_ITEMS),
    [slugs, excludeSlug],
  )

  const queries = useQueries({
    queries: candidateSlugs.map((slug) => ({
      queryKey: ['catalog', 'product', slug],
      queryFn: () => fetchCatalogProductBySlug(slug),
      staleTime: 5 * 60_000,
      retry: false,
    })),
  })

  useEffect(() => {
    queries.forEach((q, idx) => {
      if (q.isError && candidateSlugs[idx]) {
        removeSlug(candidateSlugs[idx])
      }
    })
  }, [queries, candidateSlugs, removeSlug])

  const activeItems = candidateSlugs
    .map((slug, idx) => ({ slug, query: queries[idx] }))
    .filter(({ query }) => query && !query.isError)

  if (activeItems.length < 2) {
    return null
  }

  return (
    <section className="aw-recent-section" aria-labelledby="aw-recent-heading">
      <div className="aw-recent-header">
        <h2 id="aw-recent-heading" className="aw-recent-title">
          Recently viewed
        </h2>
        <button
          type="button"
          className="aw-recent-clear-btn"
          onClick={clearAll}
        >
          Clear
        </button>
      </div>

      <div className="aw-recent-track" role="list">
        {activeItems.map(({ slug, query }) => (
          <div key={slug} className="aw-recent-item" role="listitem">
            {query.isPending ? (
              <div className="product-card product-card--compact aw-recent-skeleton" aria-hidden="true">
                <div className="aw-recent-skel-media" />
                <div className="product-card-body">
                  <div className="aw-recent-skel-line aw-recent-skel-line--lg" />
                  <div className="aw-recent-skel-line aw-recent-skel-line--sm" />
                  <div className="aw-recent-skel-line aw-recent-skel-line--md" />
                </div>
              </div>
            ) : query.data ? (
              <ProductCard product={query.data} variant="compact" />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
