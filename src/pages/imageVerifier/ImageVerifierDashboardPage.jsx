import { createElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, CheckCircle2, Clock, History, Shield, UserCheck, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchImageVerifierDashboard, fetchImageVerifierImages } from '@/api/imageVerifier.js'
import { DashboardPageHeader, DashboardState, SummaryCard } from '@/components/shared/DashboardPrimitives.jsx'
import { SummarySkeletonGrid } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { ImageVerifierDashboardLayout } from '@/layouts/Dashboard/ImageVerifierDashboardLayout.jsx'

const MODERATION_LINKS = [
  { to: '/image-verifier/pending', label: 'Pending verification queue', note: 'Inspect submitted seller product images', icon: Clock },
  { to: '/image-verifier/approved', label: 'Approved images', note: 'Browse verified product imagery', icon: CheckCircle2 },
  { to: '/image-verifier/rejected', label: 'Rejected images', note: 'Review rejected submissions & reasons', icon: XCircle },
  { to: '/image-verifier/history', label: 'Verification history', note: 'Your append-only moderation log', icon: History },
]

export function ImageVerifierDashboardPage() {
  const { user } = useAuth()
  const dashQ = useQuery({
    queryKey: ['image-verifier', 'dashboard'],
    queryFn: fetchImageVerifierDashboard,
  })
  const pendingPreviewQ = useQuery({
    queryKey: ['image-verifier', 'images', 'pending', 'dashboard-preview'],
    queryFn: () => fetchImageVerifierImages({ status: 'pending', page: 1, pageSize: 5 }),
  })

  const data = dashQ.data || {}
  const pendingPreviewItems = pendingPreviewQ.data?.items || []

  return (
    <ImageVerifierDashboardLayout breadcrumbs={[{ label: 'Overview' }]}>
      <DashboardPageHeader
        title={`Welcome, ${user?.fullName || 'Image Verifier'}`}
        description={`Staff account: ${user?.email || '—'} · Role: Image Verifier`}
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link className="button button-primary" to="/image-verifier/pending">
              <Clock size={15} aria-hidden="true" />
              <span>Review pending queue</span>
            </Link>
            <Link className="button button-outline" to="/image-verifier/security">
              <Shield size={15} aria-hidden="true" />
              <span>Account security</span>
            </Link>
          </div>
        }
      />

      {dashQ.isPending ? (
        <SummarySkeletonGrid count={5} />
      ) : dashQ.isError ? (
        <DashboardState
          state="error"
          title="Could not load dashboard"
          message={dashQ.error?.message || 'Unable to reach image verifier service.'}
          onRetry={() => dashQ.refetch()}
        />
      ) : (
        <div className="dash-summary-grid">
          <SummaryCard label="Pending images" value={Number(data.pendingImagesCount ?? 0)} icon={Clock} note="Submitted products awaiting review" />
          <SummaryCard label="Approved images" value={Number(data.approvedImagesCount ?? 0)} icon={CheckCircle2} note="Verified active assets" />
          <SummaryCard label="Rejected images" value={Number(data.rejectedImagesCount ?? 0)} icon={XCircle} note="Returned for seller correction" />
          <SummaryCard label="Reviewed today" value={Number(data.reviewedTodayCount ?? 0)} icon={CalendarCheck} note="Your decisions today" />
          <SummaryCard label="Total personal reviews" value={Number(data.totalPersonalReviews ?? 0)} icon={UserCheck} note="Lifetime moderation events" />
        </div>
      )}

      <section className="dash-panel" aria-labelledby="iv-preview-heading">
        <div className="dash-panel-header">
          <div>
            <h2 id="iv-preview-heading">Pending verification preview</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--aw-grey)' }}>
              Submitted seller product images awaiting moderation.
            </p>
          </div>
          <Link className="button button-outline" to="/image-verifier/pending">
            Open full queue
          </Link>
        </div>
        {pendingPreviewQ.isPending ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>Loading pending images…</p>
        ) : pendingPreviewItems.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--aw-grey)' }}>No submitted product images are currently pending verification.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {pendingPreviewItems.map((img) => (
              <div
                key={img.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: 10,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.45)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img
                    src={img.contentUrl}
                    alt={img.altText || img.productTitle}
                    style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }}
                  />
                  <div>
                    <strong>{img.productTitle}</strong>{' '}
                    <span style={{ fontSize: 12, color: 'var(--aw-grey)' }}>#{img.productId} · {img.categoryName}</span>
                    <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                      {img.sellerStoreName} · {img.isPrimary ? 'Primary' : 'Additional'} · v{img.version}
                    </div>
                  </div>
                </div>
                <Link className="button button-amber" to="/image-verifier/pending">
                  Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="dash-panel" aria-labelledby="iv-modules-heading">
        <div className="dash-panel-header">
          <h2 id="iv-modules-heading">Product Image Verification Queues</h2>
          <StatusBadge status="approved" label="Active" />
        </div>
        <div className="dash-quick-links">
          {MODERATION_LINKS.map(({ to, label, note, icon }) => (
            <Link key={to} to={to} className="dash-quick-link-card">
              {createElement(icon, { size: 18, 'aria-hidden': 'true' })}
              <div>
                <strong>{label}</strong>
                <span>{note}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </ImageVerifierDashboardLayout>
  )
}
