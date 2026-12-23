import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'

export function MarketplaceShell({ onSearch, containerRef, children }) {
  return (
    <div className="mkt-page" ref={containerRef}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader onSearch={onSearch} />
      <main id="main-content" className="mkt-main">
        <div className="mkt-container">{children}</div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function MarketplaceBreadcrumbs({ items = [] }) {
  return (
    <nav className="mkt-breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1
        return (
          <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {idx > 0 && <ChevronRight size={13} aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to}>{item.label}</Link>
            ) : (
              <span aria-current={isLast ? 'page' : undefined}>{item.label}</span>
            )}
          </span>
        )
      })}
    </nav>
  )
}

export function MarketplaceHeader({ breadcrumbs, title, description, rightSlot }) {
  return (
    <header className="mkt-header-card">
      {breadcrumbs && breadcrumbs.length > 0 && <MarketplaceBreadcrumbs items={breadcrumbs} />}
      <div className="mkt-header-row">
        <div className="mkt-title-block">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {rightSlot}
      </div>
    </header>
  )
}

export function MarketplaceSkeletonGrid({ count = 8 }) {
  return (
    <div className="mkt-product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="mkt-skeleton-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <div className="mkt-skeleton-box" style={{ height: 12, width: '36%' }} />
            <div className="mkt-skeleton-box" style={{ height: 12, width: '26%' }} />
          </div>
          <div className="mkt-skeleton-box" style={{ aspectRatio: '4 / 3', width: '100%' }} />
          <div className="mkt-skeleton-box" style={{ height: 18, width: '88%' }} />
          <div className="mkt-skeleton-box" style={{ height: 12, width: '48%' }} />
          <div className="mkt-skeleton-box" style={{ height: 22, width: '38%' }} />
          <div className="mkt-skeleton-box" style={{ height: 44, width: '100%' }} />
        </div>
      ))}
    </div>
  )
}

export function MarketplacePagination({ page, totalPages, total, onPageChange }) {
  if (total <= 0) return null
  return (
    <nav className="mkt-pagination" aria-label="Product pagination">
      <span>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} {total === 1 ? 'product' : 'products'})
      </span>
      <div className="mkt-pagination-actions">
        <button
          className="button button-outline"
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          className="button button-outline"
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
