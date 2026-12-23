import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Star } from 'lucide-react'
import { fetchAdminReviews, moderateAdminReview } from '@/api/reviews.js'
import { WidgetSkeleton } from '@/components/shared/DashboardSkeleton.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'
import { formatDate } from '@/utils/format.js'

export function AdminReviewsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [activeReviewId, setActiveReviewId] = useState(null)
  const [moderationNote, setModerationNote] = useState('')
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const reviewsQuery = useQuery({
    queryKey: ['admin-reviews', statusFilter, search, page],
    queryFn: () => fetchAdminReviews({ status: statusFilter, q: search, page }),
  })

  const moderateMutation = useMutation({
    mutationFn: ({ id, status, note }) => moderateAdminReview(id, { status, moderationNote: note }),
    onSuccess: (_res, vars) => {
      setErrorMsg('')
      setFeedback(`Review marked as ${vars.status}.`)
      setActiveReviewId(null)
      setModerationNote('')
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] })
    },
    onError: (err) => {
      setFeedback('')
      setErrorMsg(err?.message || 'Could not moderate review.')
    },
  })

  const items = reviewsQuery.data?.items || []
  const pagination = reviewsQuery.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Reviews' }]}>
      <div className="dash-page-head">
        <div>
          <p className="dash-eyebrow">Trust & Moderation</p>
          <h1 className="dash-title">Product Reviews</h1>
          <p className="dash-subtitle">Moderate verified-purchase customer reviews and maintain marketplace quality.</p>
        </div>
      </div>

      <div className="dash-card dash-filter-bar">
        <label className="dash-field">
          <span>Status</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All reviews</option>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
        <label className="dash-field dash-field-grow">
          <span>Search</span>
          <input
            type="search"
            placeholder="Search by product, buyer, title, or comment"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </label>
      </div>

      {feedback && (
        <div className="dash-alert dash-alert-success" role="status">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="dash-alert dash-alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      {reviewsQuery.isLoading ? (
        <WidgetSkeleton height={240} label="Loading reviews" />
      ) : reviewsQuery.isError ? (
        <div className="dash-card">
          <p className="dash-error-text">{reviewsQuery.error?.message || 'Failed to load reviews.'}</p>
          <button type="button" className="button button-secondary" onClick={() => reviewsQuery.refetch()}>
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="dash-card dash-empty-state">
          <Star size={28} aria-hidden="true" />
          <h2>No reviews found</h2>
          <p>No customer reviews match your current filter.</p>
        </div>
      ) : (
        <div className="dash-card">
          <div className="dash-list">
            {items.map((rev) => (
              <div key={rev.id} className="dash-list-row admin-review-row">
                <div className="admin-review-main">
                  <div className="admin-review-head">
                    <strong>{rev.productTitle}</strong>
                    <StatusBadge status={rev.status} />
                    <span className="admin-review-stars" aria-label={`${rev.rating} out of 5 stars`}>
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </span>
                  </div>
                  <p className="dash-muted">
                    By {rev.buyerName} · {formatDate(rev.createdAt)}
                  </p>
                  {rev.title && <p className="admin-review-title">{rev.title}</p>}
                  {rev.comment && <p className="admin-review-comment">{rev.comment}</p>}
                  {rev.moderationNote && (
                    <p className="dash-warning-note">Moderation note: {rev.moderationNote}</p>
                  )}

                  {activeReviewId === rev.id && (
                    <div className="admin-review-mod-box">
                      <label className="dash-field">
                        <span>Moderation note (required to hide)</span>
                        <input
                          type="text"
                          value={moderationNote}
                          onChange={(e) => setModerationNote(e.target.value)}
                          placeholder="Reason for hiding or republishing"
                        />
                      </label>
                      <div className="dash-actions-inline">
                        <button
                          type="button"
                          className="button button-primary button-sm"
                          disabled={moderateMutation.isPending}
                          onClick={() =>
                            moderateMutation.mutate({
                              id: rev.id,
                              status: rev.status === 'published' ? 'hidden' : 'published',
                              note: moderationNote,
                            })
                          }
                        >
                          Confirm {rev.status === 'published' ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="button button-ghost button-sm"
                          onClick={() => {
                            setActiveReviewId(null)
                            setModerationNote('')
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="dash-actions-inline">
                  {rev.status === 'published' ? (
                    <button
                      type="button"
                      className="button button-secondary button-sm"
                      onClick={() => {
                        setActiveReviewId(rev.id)
                        setModerationNote(rev.moderationNote || '')
                      }}
                    >
                      <EyeOff size={14} aria-hidden="true" /> Hide
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="button button-secondary button-sm"
                      disabled={moderateMutation.isPending}
                      onClick={() =>
                        moderateMutation.mutate({
                          id: rev.id,
                          status: 'published',
                          note: 'Republished by administrator',
                        })
                      }
                    >
                      <Eye size={14} aria-hidden="true" /> Republish
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="dash-pagination">
              <button
                type="button"
                className="button button-secondary button-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <button
                type="button"
                className="button button-secondary button-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </AdminDashboardLayout>
  )
}
