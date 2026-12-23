import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAdminUsers, updateAdminUserStatus } from '@/api/admin.js'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [targetUser, setTargetUser] = useState(null)
  const [reason, setReason] = useState('')
  const [actionError, setActionError] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'users', page, q, role, status],
    queryFn: () => fetchAdminUsers({ page, pageSize: 10, q, role, status }),
  })

  const mutation = useMutation({
    mutationFn: ({ id, nextStatus, note }) => updateAdminUserStatus(id, { status: nextStatus, reason: note }),
    onSuccess: async () => {
      setTargetUser(null)
      setReason('')
      setActionError('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    },
    onError: (err) => setActionError(err.message),
  })

  const items = query.data?.items || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Users' }]}>
      <DashboardPageHeader
        title="User management"
        description="Search and manage buyer and seller accounts. Administrator accounts are read-only here."
      />

      <section className="dash-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            className="auth-input"
            style={{ maxWidth: 260 }}
            type="search"
            placeholder="Search name or email"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
            aria-label="Search users"
          />
          <select className="auth-input" style={{ width: 'auto' }} value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }} aria-label="Filter by role">
            <option value="all">All roles</option>
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="admin">Admin</option>
          </select>
          <select className="auth-input" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {query.isPending ? (
          <DashboardState state="loading" title="Loading users" message="Fetching platform accounts." />
        ) : query.isError ? (
          <DashboardState state="error" title="Could not load users" message={query.error?.message} onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <DashboardState state="empty" title="No matching users" message="Adjust your search or filters." />
        ) : (
          <>
            <DataTable
              caption="Platform users"
              getRowKey={(r) => r.id}
              rows={items}
              columns={[
                { key: 'name', header: 'Name', render: (r) => r.fullName },
                { key: 'email', header: 'Email', render: (r) => r.email },
                { key: 'role', header: 'Role', render: (r) => <span className="dash-status-pill">{r.role}</span> },
                { key: 'status', header: 'Status', render: (r) => <span className="dash-status-pill">{r.status}</span> },
                {
                  key: 'action',
                  header: 'Action',
                  render: (r) => {
                    if (r.role === 'admin' || r.id === currentUser?.id) {
                      return <span style={{ fontSize: 12, color: 'var(--aw-grey)' }}>Protected</span>
                    }
                    const nextStatus = r.status === 'active' ? 'suspended' : 'active'
                    return (
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => {
                          setTargetUser({ ...r, nextStatus })
                          setReason('')
                          setActionError('')
                        }}
                      >
                        {r.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    )
                  },
                },
              ]}
            />
            <div className="dash-pagination">
              <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="button button-outline" type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <button className="button button-outline" type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </section>

      {targetUser && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="user-status-dialog-title">
          <div className="dash-modal-card">
            <h2 id="user-status-dialog-title">
              {targetUser.nextStatus === 'suspended' ? 'Suspend account?' : 'Reactivate account?'}
            </h2>
            <p>
              Target: <strong>{targetUser.email}</strong> ({targetUser.role}). Suspending revokes all active sessions immediately.
            </p>
            {actionError && <p className="auth-field-error" role="alert">{actionError}</p>}
            <label className="auth-field">
              <span className="auth-label">Audit reason *</span>
              <input
                className="auth-input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for status change (min 3 chars)"
              />
            </label>
            <div className="dash-modal-actions">
              <button className="button button-outline" type="button" onClick={() => setTargetUser(null)}>Cancel</button>
              <button
                className="button button-navy"
                type="button"
                disabled={mutation.isPending || reason.trim().length < 3}
                onClick={() => mutation.mutate({ id: targetUser.id, nextStatus: targetUser.nextStatus, note: reason.trim() })}
              >
                {mutation.isPending ? 'Applying…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminDashboardLayout>
  )
}
