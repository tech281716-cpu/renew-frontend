import { Clock, ExternalLink, User } from 'lucide-react'
import '../../styles/blog-cms.css'

export function ArticleHeader({
  title,
  summary,
  categoryName,
  contentType,
  authorDisplayName,
  publishedAt,
  updatedAt,
  readingTimeMinutes,
  featuredImageUrl,
  featuredImageAlt,
  featuredImageCaption,
  featuredImageCredit,
  sourceName,
  sourceUrl,
  isDraftPreview = false,
}) {
  return (
    <header className="space-y-4 min-w-0 max-w-full">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide min-w-0 max-w-full">
        {isDraftPreview && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900 border border-amber-300 max-w-full break-words">
            Private Draft Preview
          </span>
        )}
        {contentType && (
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800 border border-teal-200 max-w-full break-words">
            {contentType}
          </span>
        )}
        {categoryName && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700 border border-slate-200 max-w-full break-words">
            {categoryName}
          </span>
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight break-words">{title}</h1>

      {summary && <p className="text-base text-slate-600 leading-relaxed break-words">{summary}</p>}

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 border-y border-slate-200/80 py-2.5">
        <span className="inline-flex items-center gap-1.5">
          <User size={14} aria-hidden="true" />
          {authorDisplayName || 'Green Hour Energy Editorial'}
        </span>
        {readingTimeMinutes && (
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" />
            {readingTimeMinutes} min read
          </span>
        )}
        {publishedAt && (
          <span>Published {new Date(publishedAt).toLocaleDateString()}</span>
        )}
        {updatedAt && (
          <span>Updated {new Date(updatedAt).toLocaleDateString()}</span>
        )}
      </div>

      {featuredImageUrl && (
        <figure className="cms-article-figure">
          <img src={featuredImageUrl} alt={featuredImageAlt || title} />
          {(featuredImageCaption || featuredImageCredit) && (
            <figcaption>
              {featuredImageCaption}
              {featuredImageCaption && featuredImageCredit ? ' · ' : ''}
              {featuredImageCredit ? `Credit: ${featuredImageCredit}` : ''}
            </figcaption>
          )}
        </figure>
      )}

      {(sourceName || sourceUrl) && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700 flex items-center gap-2 flex-wrap">
          <span className="font-semibold">Source:</span>
          <span>{sourceName || 'External reference'}</span>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-1 text-teal-700 underline"
            >
              View source <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </header>
  )
}

export function ArticleCard({ article, to, openInNewTab = false }) {
  const imageUrl = article.featuredImage?.url || article.featuredImageUrl
  const imageAlt = article.featuredImage?.altText || article.featuredImageAlt || article.title

  return (
    <article className="cms-card flex flex-col gap-3 min-w-0 max-w-full">
      {imageUrl && (
        <img
          src={imageUrl}
          alt={imageAlt}
          className="w-full h-44 object-cover rounded-xl border border-slate-200/70"
          loading="lazy"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {article.category?.name && (
          <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800">
            {article.category.name}
          </span>
        )}
        {article.readingTimeMinutes && (
          <span className="text-slate-500">{article.readingTimeMinutes} min read</span>
        )}
      </div>
      <h3 className="text-base font-bold text-slate-900 leading-snug break-words">
        {to ? (
          <a
            href={to}
            target={openInNewTab ? '_blank' : undefined}
            rel={openInNewTab ? 'noopener noreferrer' : undefined}
            className="hover:text-teal-700"
          >
            {article.title}
          </a>
        ) : (
          article.title
        )}
      </h3>
      {article.summary && <p className="text-sm text-slate-600 line-clamp-2">{article.summary}</p>}
    </article>
  )
}

export function LandingNewsPreviewPanel({ trending = [], latest = [] }) {
  const hasTrending = trending.length > 0
  const hasLatest = latest.length > 0

  return (
    <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-950/90 to-slate-900/90 text-white p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
        <span className="text-sm font-bold tracking-wide">Today&apos;s Top News (Live Preview)</span>
        <span className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">Vertical Panel</span>
      </div>

      {!hasTrending && !hasLatest && (
        <p className="text-xs text-slate-300">No published articles are currently eligible for the landing news panel.</p>
      )}

      {hasTrending && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Trending News</div>
          <ul className="space-y-1.5">
            {trending.slice(0, 2).map((item) => (
              <li key={item.id} className="rounded-lg bg-white/10 px-3 py-2 text-xs">
                <div className="font-semibold text-white">{item.headline || item.title}</div>
                <div className="text-[11px] text-teal-200 mt-0.5">
                  {item.isPinned ? 'Pinned · ' : ''}{item.category?.name || item.contentType}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasLatest && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-300">Latest News (7 Days)</div>
          <ul className="space-y-1.5">
            {latest.slice(0, 3).map((item) => (
              <li key={item.id} className="rounded-lg bg-white/10 px-3 py-2 text-xs">
                <div className="font-semibold text-white">{item.headline || item.title}</div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {item.isPinned ? 'Pinned · ' : ''}{item.category?.name || item.contentType}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
