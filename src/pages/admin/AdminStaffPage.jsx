import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, History, KeyRound, Loader2, UserPlus, X } from 'lucide-react'
import { ApiError } from '@/api/client.js'
import {
  createAdminStaff,
  fetchAdminStaff,
  fetchAdminStaffActivity,
  resetAdminStaffPassword,
  updateAdminStaffStatus,
} from '@/api/admin.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { PasswordInput } from '@/components/auth/PasswordInput.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { validateStrongPassword } from '@/features/auth/authValidation.js'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

function formatDateTime(val) {
  if (!val) return 'Never'
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN')
}

export function AdminStaffPage() {
  const queryClient = useQueryClient()

  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'image_verifier',
    temporaryPassword: '',
    confirmPassword: '',
  })
  const [createErrors, setCreateErrors] = useState({})
  const [createBanner, setCreateBanner] = useState({ type: '', text: '' })

  const [statusDialog, setStatusDialog] = useState(null)
  const [statusReason, setStatusReason] = useState('')
  const [resetTarget, setResetTarget] = useState(null)
  const [resetForm, setResetForm] = useState({ temporaryPassword: '', confirmPassword: '', reason: '' })
  const [resetError, setResetError] = useState('')
  const [activityTarget, setActivityTarget] = useState(null)
  const [actionBanner, setActionBanner] = useState({ type: '', text: '' })

  const staffQ = useQuery({
    queryKey: ['admin', 'staff', { page, q, role: roleFilter, status: statusFilter }],
    queryFn: () => fetchAdminStaff({ page, pageSize: 10, q, role: roleFilter, status: statusFilter }),
  })

  const activityQ = useQuery({
    queryKey: ['admin', 'staff', 'activity', activityTarget?.id],
    queryFn: () => fetchAdminStaffActivity(activityTarget.id, { page: 1, pageSize: 20 }),
    enabled: Boolean(activityTarget?.id),
  })

  const createMutation = useMutation({
    mutationFn: createAdminStaff,
    onSuccess: (data) => {
      setCreateForm({
        fullName: '',
        email: '',
        phone: '',
        role: 'image_verifier',
        temporaryPassword: '',
        confirmPassword: '',
      })
      setCreateErrors({})
      setCreateBanner({
        type: 'success',
        text: `Staff account created for ${data.staff.fullName} (${data.staff.email}). Temporary password change is required on first sign-in.`,
      })
      setShowCreate(false)
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] })
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setCreateErrors(err.fieldErrors)
        setCreateBanner({ type: 'error', text: err.message })
      } else {
        setCreateBanner({ type: 'error', text: 'Unable to create staff account right now.' })
      }
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ userId, status, reason }) => updateAdminStaffStatus(userId, { status, reason }),
    onSuccess: (data) => {
      setStatusDialog(null)
      setStatusReason('')
      setActionBanner({
        type: 'success',
        text:
          data.status === 'suspended'
            ? `Staff account suspended and ${data.sessionsRevoked} active session(s) revoked.`
            : 'Staff account activated.',
      })
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] })
    },
    onError: (err) => {
      setActionBanner({ type: 'error', text: err instanceof ApiError ? err.message : 'Unable to update staff status.' })
    },
  })

  const resetMutation = useMutation({
    mutationFn: ({ userId, temporaryPassword, confirmPassword, reason }) =>
      resetAdminStaffPassword(userId, { temporaryPassword, confirmPassword, reason }),
    onSuccess: (data) => {
      setResetForm({ temporaryPassword: '', confirmPassword: '', reason: '' })
      setResetError('')
      setResetTarget(null)
      setActionBanner({
        type: 'success',
        text: `Temporary password reset and ${data.sessionsRevoked} active session(s) revoked.`,
      })
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] })
    },
    onError: (err) => {
      setResetError(err instanceof ApiError ? err.message : 'Unable to reset temporary password.')
    },
  })

  function handleCreateSubmit(e) {
    e.preventDefault()
    setCreateBanner({ type: '', text: '' })
    const next = {}
    if (createForm.fullName.trim().length < 2) next.fullName = 'Full name must be at least 2 characters.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) next.email = 'Enter a valid email address.'
    const pwErr = validateStrongPassword(createForm.temporaryPassword)
    if (pwErr) next.temporaryPassword = pwErr
    if (createForm.temporaryPassword !== createForm.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.'
    }
    setCreateErrors(next)
    if (Object.keys(next).length > 0) return

    createMutation.mutate({
      fullName: createForm.fullName.trim(),
      email: createForm.email.trim(),
      ...(createForm.phone.trim() ? { phone: createForm.phone.trim() } : {}),
      role: createForm.role,
      temporaryPassword: createForm.temporaryPassword,
      confirmPassword: createForm.confirmPassword,
    })
  }

  function handleResetSubmit(e) {
    e.preventDefault()
    setResetError('')
    const pwErr = validateStrongPassword(resetForm.temporaryPassword)
    if (pwErr) {
      setResetError(pwErr)
      return
    }
    if (resetForm.temporaryPassword !== resetForm.confirmPassword) {
      setResetError('Passwords do not match.')
      return
    }
    resetMutation.mutate({
      userId: resetTarget.id,
      temporaryPassword: resetForm.temporaryPassword,
      confirmPassword: resetForm.confirmPassword,
      reason: resetForm.reason.trim() || undefined,
    })
  }

  const items = staffQ.data?.items || []
  const pagination = staffQ.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Staff management' }]}>
      <DashboardPageHeader
        title="Staff management"
        description="Provision and govern restricted employee accounts (Image Verifiers). Public staff registration is disabled."
        action={
          <button
            className="button button-navy"
            type="button"
            onClick={() => {
              setCreateBanner({ type: '', text: '' })
              setShowCreate((v) => !v)
            }}
          >
            <UserPlus size={16} aria-hidden="true" />
            <span>{showCreate ? 'Close form' : 'Create staff account'}</span>
          </button>
        }
      />

      {createBanner.text && (
        <div className={`auth-alert ${createBanner.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
          {createBanner.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{createBanner.text}</span>
        </div>
      )}

      {actionBanner.text && (
        <div className={`auth-alert ${actionBanner.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
          {actionBanner.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{actionBanner.text}</span>
        </div>
      )}

      {showCreate && (
        <section className="dash-panel" aria-labelledby="create-staff-heading">
          <div className="dash-panel-header">
            <h2 id="create-staff-heading">Create staff account</h2>
          </div>
          <form className="auth-form" onSubmit={handleCreateSubmit} noValidate>
            <div className="auth-grid-2">
              <AuthField id="staff-full-name" label="Full name" error={createErrors.fullName} required>
                {({ id: fid }) => (
                  <input
                    id={fid}
                    className="auth-input"
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                    required
                  />
                )}
              </AuthField>
              <AuthField id="staff-email" label="Email address" error={createErrors.email} required>
                {({ id: fid }) => (
                  <input
                    id={fid}
                    type="email"
                    className="auth-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                )}
              </AuthField>
            </div>
            <div className="auth-grid-2">
              <AuthField id="staff-phone" label="Phone number (optional)" error={createErrors.phone}>
                {({ id: fid }) => (
                  <input
                    id={fid}
                    className="auth-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  />
                )}
              </AuthField>
              <AuthField id="staff-role" label="Staff role" error={createErrors.role} required>
                {({ id: fid }) => (
                  <select
                    id={fid}
                    className="auth-input"
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                  >
                    <option value="image_verifier">Image Verifier</option>
                    <option value="blog_manager">Blog Manager</option>
                  </select>
                )}
              </AuthField>
            </div>
            <div className="auth-grid-2">
              <PasswordInput
                id="staff-temp-pw"
                label="Temporary password"
                value={createForm.temporaryPassword}
                onChange={(e) => setCreateForm({ ...createForm, temporaryPassword: e.target.value })}
                error={createErrors.temporaryPassword}
                autoComplete="new-password"
                required
              />
              <PasswordInput
                id="staff-conf-pw"
                label="Confirm temporary password"
                value={createForm.confirmPassword}
                onChange={(e) => setCreateForm({ ...createForm, confirmPassword: e.target.value })}
                error={createErrors.confirmPassword}
                autoComplete="new-password"
                required
              />
            </div>
            <div>
              <button className="button button-navy" type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <>
                    <Loader2 size={16} className="auth-spinner" /> Creating…
                  </>
                ) : (
                  createForm.role === 'blog_manager' ? 'Create Blog Manager account' : 'Create Image Verifier account'
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Staff directory ({pagination.total})</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <input
              className="auth-input"
              style={{ maxWidth: 260 }}
              type="search"
              aria-label="Search staff by name or email"
              placeholder="Search name or email…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
            />
            <select
              className="auth-input"
              style={{ width: 'auto' }}
              aria-label="Filter staff by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All roles</option>
              <option value="image_verifier">Image Verifier</option>
              <option value="blog_manager">Blog Manager</option>
            </select>
            <select
              className="auth-input"
              style={{ width: 'auto' }}
              aria-label="Filter staff by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {staffQ.isPending ? (
          <DashboardState state="loading" title="Loading staff accounts" message="Fetching staff directory…" />
        ) : staffQ.isError ? (
          <DashboardState
            state="error"
            title="Could not load staff"
            message={staffQ.error?.message || 'Unable to load staff accounts.'}
            onRetry={() => staffQ.refetch()}
          />
        ) : items.length === 0 ? (
          <DashboardState
            state="empty"
            title="No staff accounts found"
            message="Create an Image Verifier account above to begin."
          />
        ) : (
          <>
            <DataTable
              caption="Staff accounts"
              getRowKey={(row) => row.id}
              rows={items}
              columns={[
                {
                  key: 'staff',
                  header: 'Staff member',
                  render: (row) => (
                    <div>
                      <strong>{row.fullName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>{row.email}</div>
                    </div>
                  ),
                },
                {
                  key: 'role',
                  header: 'Role',
                  render: (row) => <StatusBadge status="neutral" label={row.role.replace(/_/g, ' ')} />,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (row) => (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <StatusBadge status={row.status} />
                      {row.mustChangePassword && <StatusBadge status="warning" label="Password reset pending" />}
                    </div>
                  ),
                },
                {
                  key: 'dates',
                  header: 'Created / Last login',
                  render: (row) => (
                    <div style={{ fontSize: 12, color: 'var(--aw-grey)' }}>
                      <div>Created: {formatDateTime(row.createdAt)}</div>
                      <div>Last login: {formatDateTime(row.lastLoginAt)}</div>
                    </div>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (row) => (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {row.status === 'active' ? (
                        <button
                          className="button button-outline"
                          type="button"
                          onClick={() => {
                            setStatusReason('')
                            setStatusDialog({ user: row, nextStatus: 'suspended' })
                          }}
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          className="button button-outline"
                          type="button"
                          onClick={() => {
                            setStatusReason('')
                            setStatusDialog({ user: row, nextStatus: 'active' })
                          }}
                        >
                          Activate
                        </button>
                      )}
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => {
                          setResetError('')
                          setResetForm({ temporaryPassword: '', confirmPassword: '', reason: '' })
                          setResetTarget(row)
                        }}
                      >
                        <KeyRound size={14} aria-hidden="true" /> Reset password
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => setActivityTarget(row)}
                      >
                        <History size={14} aria-hidden="true" /> Activity
                      </button>
                    </div>
                  ),
                },
              ]}
            />
            {pagination.totalPages > 1 && (
              <div className="dash-pagination">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {statusDialog && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="staff-status-title">
          <div className="dash-modal-card">
            <h2 id="staff-status-title">
              {statusDialog.nextStatus === 'suspended' ? 'Suspend staff account' : 'Activate staff account'}
            </h2>
            <p>
              {statusDialog.nextStatus === 'suspended'
                ? `Suspending ${statusDialog.user.fullName} will immediately revoke all active sessions.`
                : `Reactivate ${statusDialog.user.fullName}'s access to the Image Verifier portal.`}
            </p>
            <input
              className="auth-input"
              aria-label="Status change reason"
              placeholder="Reason (min 3 characters)…"
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
            />
            <div className="dash-modal-actions">
              <button
                className="button button-outline"
                type="button"
                disabled={statusMutation.isPending}
                onClick={() => setStatusDialog(null)}
              >
                Cancel
              </button>
              <button
                className="button button-navy"
                type="button"
                disabled={statusMutation.isPending || statusReason.trim().length < 3}
                onClick={() =>
                  statusMutation.mutate({
                    userId: statusDialog.user.id,
                    status: statusDialog.nextStatus,
                    reason: statusReason.trim(),
                  })
                }
              >
                {statusMutation.isPending ? 'Updating…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {resetTarget && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="staff-reset-title">
          <div className="dash-modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 id="staff-reset-title">Reset temporary password</h2>
              <button
                className="dash-icon-btn"
                type="button"
                aria-label="Close reset dialog"
                onClick={() => setResetTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p>
              Set a new temporary password for <strong>{resetTarget.fullName}</strong>. Active sessions will be revoked
              and a password change will be required on next login.
            </p>
            {resetError && (
              <div className="auth-alert is-error" role="alert">
                <AlertCircle size={16} />
                <span>{resetError}</span>
              </div>
            )}
            <form className="auth-form" onSubmit={handleResetSubmit} noValidate>
              <PasswordInput
                id="reset-temp-pw"
                label="New temporary password"
                value={resetForm.temporaryPassword}
                onChange={(e) => setResetForm({ ...resetForm, temporaryPassword: e.target.value })}
                autoComplete="new-password"
                required
              />
              <PasswordInput
                id="reset-conf-pw"
                label="Confirm temporary password"
                value={resetForm.confirmPassword}
                onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
                autoComplete="new-password"
                required
              />
              <input
                className="auth-input"
                aria-label="Reset reason (optional)"
                placeholder="Reason (optional)"
                value={resetForm.reason}
                onChange={(e) => setResetForm({ ...resetForm, reason: e.target.value })}
              />
              <div className="dash-modal-actions">
                <button
                  className="button button-outline"
                  type="button"
                  disabled={resetMutation.isPending}
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
                <button className="button button-navy" type="submit" disabled={resetMutation.isPending}>
                  {resetMutation.isPending ? 'Resetting…' : 'Reset password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activityTarget && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="staff-activity-title">
          <div className="dash-modal-card" style={{ width: 'min(640px, 100%)', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 id="staff-activity-title">Staff activity — {activityTarget.fullName}</h2>
              <button
                className="dash-icon-btn"
                type="button"
                aria-label="Close activity dialog"
                onClick={() => setActivityTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            {activityQ.isPending ? (
              <DashboardState state="loading" title="Loading activity" message="Fetching audit history…" />
            ) : activityQ.isError ? (
              <DashboardState
                state="error"
                title="Activity unavailable"
                message={activityQ.error?.message || 'Unable to load activity.'}
                onRetry={() => activityQ.refetch()}
              />
            ) : (activityQ.data?.items || []).length === 0 ? (
              <DashboardState state="empty" title="No activity yet" message="No audit events recorded for this account." />
            ) : (
              <DataTable
                caption="Staff audit history"
                getRowKey={(r) => r.id}
                rows={activityQ.data.items}
                columns={[
                  { key: 'action', header: 'Action', render: (r) => <code>{r.action}</code> },
                  { key: 'actor', header: 'Actor', render: (r) => r.actorName || r.actorEmail || 'System' },
                  { key: 'when', header: 'Timestamp', render: (r) => formatDateTime(r.createdAt) },
                ]}
              />
            )}
          </div>
        </div>
      )}
    </AdminDashboardLayout>
  )
}
