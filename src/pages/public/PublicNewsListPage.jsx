import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Flame, Search, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  fetchPublicBlog,
  fetchPublicCategories,
  fetchPublicFeaturedNews,
  fetchPublicNews,
  fetchPublicTrendingNews,
  getPublicArticlePath,
  publicContentKeys,
} from '@/api/publicContent.js'
import { ArticleCard } from '@/components/blog/ArticleHeader.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js'
import '@/styles/public-editorial.css'

export function PublicNewsListPage({ mode = 'news' }) {
  const isBlog = mode === 'blog'
  useDocumentTitle(
    isBlog ? 'Editorial Blog' : 'Clean Energy News',
    isBlog ? 'Renewable energy guides, solar sizing insights, and marketplace articles.' : 'Latest renewable energy policy, solar market, and Green Hour Energy news.',
  )
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')

  const categoriesQuery = useQuery({
    queryKey: publicContentKeys.categories(),
    queryFn: fetchPublicCategories,
    staleTime: 60_000,
  })

  const listQuery = useQuery({
    queryKey: isBlog
      ? publicContentKeys.blogList({ page, pageSize: 12, q: q.trim(), category })
      : publicContentKeys.newsList({ page, pageSize: 12, q: q.trim(), category }),
    queryFn: () =>
      (isBlog ? fetchPublicBlog : fetchPublicNews)({
        page,
        pageSize: 12,
        q: q.trim(),
        category,
      }),
    refetchOnWindowFocus: true,
    staleTime: 20_000,
  })

  const featuredQuery = useQuery({
    queryKey: publicContentKeys.newsFeatured(),
    queryFn: () => fetchPublicFeaturedNews({ page: 1, pageSize: 3 }),
    enabled: page === 1 && !q.trim() && !category,
    staleTime: 30_000,
  })

  const trendingQuery = useQuery({
    queryKey: publicContentKeys.newsTrending(),
    queryFn: () => fetchPublicTrendingNews({ page: 1, pageSize: 4 }),
    enabled: !isBlog && page === 1 && !q.trim() && !category,
    staleTime: 30_000,
  })

  const featuredItems = useMemo(() => {
    const raw = featuredQuery.data?.items || []
    return isBlog ? raw.filter((i) => i.contentType === 'blog') : raw
  }, [featuredQuery.data, isBlog])

  const featuredIds = useMemo(() => new Set(featuredItems.map((i) => i.id)), [featuredItems])
  const trendingItems = trendingQuery.data?.items || []
  const listItems = useMemo(() => {
    const items = listQuery.data?.items || []
    if (page === 1 && !q.trim() && !category && featuredIds.size > 0) {
      const filtered = items.filter((i) => !featuredIds.has(i.id))
      return filtered.length > 0 ? filtered : items
    }
    return items
  }, [listQuery.data, page, q, category, featuredIds])

  const total = listQuery.data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / 12))

  return (
    <div className="editorial-page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <main id="main-content" className="editorial-main">
        <div className="page-container space-y-8">
          <header className="editorial-hero-band space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                <Link to="/" className="hover:underline">Home</Link> / {isBlog ? 'Blog & Insights' : 'News & Updates'}
              </span>
              <Link to={isBlog ? '/news' : '/blog'} className="font-semibold text-teal-800 hover:underline">
                {isBlog ? 'Browse Renewable Energy News →' : 'Browse Green Hour Blog →'}
              </Link>
            </div>
            <h1 className="editorial-title-xl">
              {isBlog ? 'Green Hour Energy Blog & Guides' : 'Renewable Energy News & Policy Updates'}
            </h1>
            <p className="text-base text-slate-600 max-w-2xl">
              {isBlog
                ? 'In-depth solar engineering guides, storage comparisons, and clean-energy insights from our editorial desk.'
                : 'Verified industry updates, government solar schemes, and market announcements across India’s clean energy ecosystem.'}
            </p>
          </header>

          <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              <button
                type="button"
                className={`editorial-pill ${category === '' ? 'is-active' : ''}`}
                onClick={() => {
                  setCategory('')
                  setPage(1)
                }}
              >
                All Categories
              </button>
              {(categoriesQuery.data || []).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`editorial-pill ${category === cat.slug ? 'is-active' : ''}`}
                  onClick={() => {
                    setCategory(cat.slug)
                    setPage(1)
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative flex items-center w-full md:w-72">
              <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setPage(1)
                }}
                placeholder={isBlog ? 'Search blog articles…' : 'Search news…'}
                className="dash-input w-full pl-9 text-sm bg-white"
                aria-label="Search articles"
              />
            </div>
          </section>

          {page === 1 && !q.trim() && !category && featuredItems.length > 0 && (
            <section className="space-y-3" aria-label="Featured articles">
              <h2 className="text-sm font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                <Star size={15} aria-hidden="true" /> Featured Stories
              </h2>
              <div className="editorial-cards-grid">
                {featuredItems.map((item) => (
                  <ArticleCard key={item.id} article={item} to={getPublicArticlePath(item)} />
                ))}
              </div>
            </section>
          )}

          {!isBlog && page === 1 && !q.trim() && !category && trendingItems.length > 0 && (
            <section className="editorial-sidebar-card space-y-3 border-amber-200 bg-amber-50/40" aria-label="Trending news">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Flame size={15} aria-hidden="true" /> Trending News
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {trendingItems.map((item) => (
                  <Link
                    key={item.id}
                    to={getPublicArticlePath(item)}
                    className="rounded-xl bg-white p-3 border border-amber-200/80 hover:border-teal-500 transition-colors"
                  >
                    <div className="text-xs font-semibold text-teal-800 mb-1">
                      {item.category?.name || 'News'}
                    </div>
                    <div className="text-sm font-bold text-slate-900 line-clamp-2">{item.title}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {listQuery.isPending && (
            <CatalogueState state="loading" title="Loading articles" message="Fetching published stories…" />
          )}

          {listQuery.isError && (
            <CatalogueState
              state="error"
              title="Could not load articles"
              message={listQuery.error?.message || 'Please try again.'}
              actionLabel="Retry"
              onAction={() => listQuery.refetch()}
            />
          )}

          {!listQuery.isPending && !listQuery.isError && listItems.length === 0 && (
            <CatalogueState
              state="empty"
              title="No published articles found"
              message="Try clearing your search or selecting another category."
              actionLabel="Explore Marketplace"
              actionHref="/products"
            />
          )}

          {!listQuery.isPending && listItems.length > 0 && (
            <section className="space-y-5" aria-label="Latest articles">
              <h2 className="text-lg font-bold text-slate-900">
                {isBlog ? 'All Blog Articles' : 'Latest News'}
              </h2>
              <div className="editorial-cards-grid">
                {listItems.map((item) => (
                  <ArticleCard key={item.id} article={item} to={getPublicArticlePath(item)} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 text-sm">
                  <span className="text-slate-600">
                    Page {page} of {totalPages} ({total} articles)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="button button-outline text-xs"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="button button-outline text-xs"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
