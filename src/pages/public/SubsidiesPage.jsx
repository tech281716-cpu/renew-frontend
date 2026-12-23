import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchCatalogSubsidies } from '@/api/catalog.js'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'

export function SubsidiesPage() {
  const query = useQuery({
    queryKey: ['catalog', 'subsidies'],
    queryFn: fetchCatalogSubsidies,
  })
  const schemes = query.data?.items || []

  return (
    <div className="solar-horizon-page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <main id="main-content" className="section-light" style={{ padding: '40px 0 72px' }}>
        <div className="page-container" style={{ display: 'grid', gap: 24 }}>
          <div>
            <p className="section-eyebrow" style={{ marginBottom: 6 }}><Link to="/">Home</Link> / Subsidies</p>
            <h1 style={{ margin: 0 }}>Government solar & clean energy subsidies</h1>
            <p style={{ margin: '8px 0 0', color: 'var(--aw-grey)', maxWidth: 740 }}>
              Active administrator-verified subsidy guidance. Final eligibility and benefit amounts depend on current official government rules and customer circumstances. Green Hour Energy does not guarantee subsidy approval.
            </p>
          </div>

          {query.isPending ? (
            <CatalogueState state="loading" title="Loading subsidy schemes" message="Fetching verified government programme information." />
          ) : query.isError ? (
            <CatalogueState state="error" title="Could not load subsidy schemes" message={query.error?.message} actionLabel="Retry" onAction={() => query.refetch()} />
          ) : schemes.length === 0 ? (
            <CatalogueState state="empty" title="No active subsidy schemes published" message="Check official government portals such as pmsuryaghar.gov.in for current programmes." actionLabel="Explore marketplace" actionHref="/products" />
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {schemes.map((s) => (
                <article key={s.id} className="dash-panel">
                  <div className="dash-panel-header">
                    <div>
                      <h2 style={{ margin: 0 }}>{s.name}</h2>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--aw-grey)' }}>
                        Authority: {s.authority} · Last verified: {new Date(s.lastVerifiedAt).toLocaleDateString('en-IN')}
                        {s.stateCodes?.length ? ` · States: ${s.stateCodes.join(', ')}` : ' · National / All states'}
                      </p>
                    </div>
                    <a className="button button-navy" href={s.officialUrl} target="_blank" rel="noreferrer">
                      Official portal <ArrowUpRight size={15} />
                    </a>
                  </div>
                  <p style={{ margin: 0 }}>{s.summary}</p>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>
                    <strong>Indicative benefit:</strong> {s.amountText} · <strong>Eligibility:</strong> {s.eligibility}
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--aw-grey)' }}>{s.disclaimer}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
