import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Check, Copy, Share2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  fetchNewsTicker,
  fetchPublicBlogBySlug,
  fetchPublicNewsBySlug,
  getPublicArticlePath,
  publicContentKeys,
} from '@/api/publicContent.js'
import { ArticleContentRenderer } from '@/components/blog/ArticleContentRenderer.jsx'
import { ArticleCard, ArticleHeader } from '@/components/blog/ArticleHeader.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'
import '@/styles/public-editorial.css'

function upsertMetaTag(attrName, attrValue, content) {
  if (!content || typeof document === 'undefined') return
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attrName, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export function PublicArticleDetailPage({ mode = 'news' }) {
  const { slug } = useParams()
  const isBlog = mode === 'blog'
  const [copied, setCopied] = useState(false)

  const articleQuery = useQuery({
    queryKey: isBlog ? publicContentKeys.blogDetail(slug) : publicContentKeys.newsDetail(slug),
    queryFn: () => (isBlog ? fetchPublicBlogBySlug(slug) : fetchPublicNewsBySlug(slug)),
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
    staleTime: 15_000,
    retry: false,
  })

  const tickerQuery = useQuery({
    queryKey: publicContentKeys.ticker(),
    queryFn: () => fetchNewsTicker({ latestLimit: 5, trendingLimit: 4 }),
    staleTime: 30_000,
  })

  const article = articleQuery.data

  useEffect(() => {
    if (!article || typeof document === 'undefined') return undefined
    const previousTitle = document.title
    const title = article.seo?.metaTitle || article.title
    const description = article.seo?.metaDescription || article.summary || ''
    const canonicalUrl = `${window.location.origin}${getPublicArticlePath(article)}`

    document.title = `${title} | Green Hour Energy`
    upsertMetaTag('name', 'description', description)
    upsertMetaTag('property', 'og:type', 'article')
    upsertMetaTag('property', 'og:title', title)
    upsertMetaTag('property', 'og:description', description)
    upsertMetaTag('property', 'og:url', canonicalUrl)
    if (article.featuredImage?.url) {
      upsertMetaTag('property', 'og:image', `${window.location.origin}${article.featuredImage.url}`)
    }
    if (article.publishedAt) {
      upsertMetaTag('property', 'article:published_time', article.publishedAt)
    }
    if (article.updatedAt) {
      upsertMetaTag('property', 'article:modified_time', article.updatedAt)
    }

    let canonicalEl = document.head.querySelector('link[rel="canonical"]')
    if (!canonicalEl) {
      canonicalEl = document.createElement('link')
      canonicalEl.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalEl)
    }
    canonicalEl.setAttribute('href', canonicalUrl)

    const schemaPayload = {
      '@context': 'https://schema.org',
      '@type': article.contentType === 'blog' ? 'BlogPosting' : 'NewsArticle',
      headline: article.title,
      description,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      author: {
        '@type': 'Person',
        name: article.authorDisplayName || 'Green Hour Energy Editorial',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Green Hour Energy',
      },
      mainEntityOfPage: canonicalUrl,
      ...(article.featuredImage?.url ? { image: [`${window.location.origin}${article.featuredImage.url}`] } : {}),
    }

    let ldEl = document.head.querySelector('script[data-article-jsonld="true"]')
    if (!ldEl) {
      ldEl = document.createElement('script')
      ldEl.setAttribute('type', 'application/ld+json')
      ldEl.setAttribute('data-article-jsonld', 'true')
      document.head.appendChild(ldEl)
    }
    ldEl.textContent = JSON.stringify(schemaPayload)

    return () => {
      document.title = previousTitle
    }
  }, [article])

  async function handleCopyLink() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  async function handleNativeShare() {
    if (!navigator.share || !article) {
      handleCopyLink()
      return
    }
    try {
      await navigator.share({
        title: article.title,
        text: article.summary || '',
        url: window.location.href,
      })
    } catch {
      // User cancelled share
    }
  }

  const sidebarItems = [
    ...(tickerQuery.data?.trending || []),
    ...(tickerQuery.data?.latest || []),
  ]
    .filter((i) => i.slug !== slug)
    .slice(0, 5)

  return (
    <div className="editorial-page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <main id="main-content" className="editorial-main">
        <div className="page-container space-y-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link to="/" className="hover:underline">Home</Link>
              <span>/</span>
              <Link to={isBlog ? '/blog' : '/news'} className="hover:underline">
                {isBlog ? 'Blog' : 'News'}
              </Link>
              {article?.category && (
                <>
                  <span>/</span>
                  <span>{article.category.name}</span>
                </>
              )}
            </div>
            <Link to={isBlog ? '/blog' : '/news'} className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline">
              <ArrowLeft size={13} aria-hidden="true" /> All {isBlog ? 'Blog Articles' : 'News'}
            </Link>
          </nav>

          {articleQuery.isPending && (
            <CatalogueState state="loading" title="Loading article" message="Fetching published article content…" />
          )}

          {articleQuery.isError && (
            <CatalogueState
              state="error"
              title={articleQuery.error?.status === 404 ? 'Article unavailable' : 'Could not load article'}
              message={
                articleQuery.error?.status === 404
                  ? 'This article may have been unpublished, archived, or removed.'
                  : articleQuery.error?.message || 'Unable to load article.'
              }
              actionLabel={isBlog ? 'Browse All Blog Articles' : 'Browse All News'}
              actionHref={isBlog ? '/blog' : '/news'}
            />
          )}

          {article && (
            <div className="space-y-10">
              <div className="editorial-article-grid">
                <article className="editorial-reading-col space-y-6">
                  <ArticleHeader
                    title={article.title}
                    summary={article.summary}
                    categoryName={article.category?.name}
                    contentType={article.contentType}
                    authorDisplayName={article.authorDisplayName}
                    publishedAt={article.publishedAt}
                    updatedAt={article.updatedAt}
                    readingTimeMinutes={article.readingTimeMinutes}
                    featuredImageUrl={article.featuredImage?.url}
                    featuredImageAlt={article.featuredImage?.altText}
                    featuredImageCaption={article.featuredImage?.caption}
                    featuredImageCredit={article.featuredImage?.imageCredit}
                    sourceName={article.source?.name}
                    sourceUrl={article.source?.url}
                  />

                  <ArticleContentRenderer
                    document={article.content}
                    resolveMediaUrl={(mediaId) => `/api/v1/content/media/${mediaId}/content`}
                  />

                  <footer className="pt-6 border-t border-slate-200 space-y-4">
                    {article.tags?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Tags:</span>
                        {article.tags.map((tag) => (
                          <span key={tag.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            #{tag.name}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="button button-outline text-xs inline-flex items-center gap-1.5"
                      >
                        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        {copied ? 'Link Copied' : 'Copy Article Link'}
                      </button>
                      <button
                        type="button"
                        onClick={handleNativeShare}
                        className="button button-outline text-xs inline-flex items-center gap-1.5"
                      >
                        <Share2 size={14} aria-hidden="true" /> Share
                      </button>
                    </div>
                  </footer>
                </article>

                <aside className="space-y-5">
                  <div className="editorial-sidebar-card space-y-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-teal-900">
                      Latest &amp; Trending Headlines
                    </h2>
                    {sidebarItems.length === 0 ? (
                      <p className="text-xs text-slate-500">No additional headlines available right now.</p>
                    ) : (
                      <ul className="divide-y divide-slate-200/70">
                        {sidebarItems.map((item) => (
                          <li key={item.id} className="py-2.5">
                            <Link
                              to={getPublicArticlePath(item)}
                              className="text-sm font-semibold text-slate-900 hover:text-teal-700 block leading-snug"
                            >
                              {item.headline || item.title}
                            </Link>
                            <span className="text-xs text-slate-500">
                              {item.category?.name || item.contentType}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </aside>
              </div>

              {article.relatedArticles?.length > 0 && (
                <section className="space-y-4 pt-4 border-t border-slate-200">
                  <h2 className="text-lg font-bold text-slate-900">Related Articles</h2>
                  <div className="editorial-cards-grid">
                    {article.relatedArticles.map((rel) => (
                      <ArticleCard key={rel.id} article={rel} to={getPublicArticlePath(rel)} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
