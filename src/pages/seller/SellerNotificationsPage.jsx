import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { fetchSellerNotifications, markSellerNotificationRead } from '@/api/seller.js'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

export function SellerNotificationsPage() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['seller', 'notifications'],
    queryFn: () => fetchSellerNotifications({ page: 1, pageSize: 20 }),
  })

  const markRead = useMutation({
    mutationFn: markSellerNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['seller', 'notifications'] })
      await queryClient.invalidateQueries({ queryKey: ['seller', 'dashboard'] })
    },
  })

  const items = query.data?.items || []

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Notifications' }]}>
      <DashboardPageHeader
        title="Seller notifications"
        description="Verification, catalogue, and order updates for your store."
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading notifications" message="Checking your notification feed." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load notifications" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <DashboardState
          state="empty"
          title="No notifications yet"
          message="You’re all caught up. Updates about verification and orders will appear here."
        />
      ) : (
        <div className="dash-notif-list">
          {items.map((item) => {
            const unread = !item.readAt
            return (
              <article key={item.id} className={`dash-notif-item${unread ? ' is-unread' : ''}`}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong>{item.title}</strong>
                    <span className="dash-status-pill">{unread ? 'Unread' : 'Read'}</span>
                  </div>
                  <p style={{ margin: 0, color: 'var(--aw-grey)', fontSize: 14 }}>{item.body}</p>
                </div>
                {unread && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={markRead.isPending}
                    onClick={() => markRead.mutate(item.id)}
                  >
                    <Check size={14} aria-hidden="true" /> <span>Mark read</span>
                  </button>
                )}
              </article>
            )
          })}
        </div>
      )}
    </SellerDashboardLayout>
  )
}
