import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react'
import { fetchAdminSettings, updateAdminSettings } from '@/api/admin.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminSettingsPage() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['admin', 'settings'], queryFn: fetchAdminSettings })
  const [draftBps, setDraftBps] = useState(null)
  const [draftEnabled, setDraftEnabled] = useState(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const bpsValue = draftBps ?? String(query.data?.defaultCommissionBps ?? 800)
  const commissionEnabled = draftEnabled ?? Boolean(query.data?.commissionEnabled)

  const mutation = useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: async () => {
      setDraftBps(null)
      setDraftEnabled(null)
      setErrorMsg('')
      setStatusMsg('Platform commission setting updated and audited.')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
    },
    onError: (err) => {
      setStatusMsg('')
      setErrorMsg(err.message)
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    setStatusMsg('')
    setErrorMsg('')
    const num = Number(bpsValue)
    if (!Number.isInteger(num) || num < 0 || num > 10000) {
      setErrorMsg('Commission basis points must be an integer between 0 and 10000.')
      return
    }
    mutation.mutate({ defaultCommissionBps: num, commissionEnabled })
  }

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Settings' }]}>
      <DashboardPageHeader
        title="Platform settings"
        description="Optional platform commission configuration. Changes apply to new orders only and never alter historical snapshots."
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading settings" message="Fetching platform settings." />
      ) : (
        <section className="dash-panel" style={{ maxWidth: 560 }}>
          <form className="auth-form" onSubmit={handleSubmit}>
            {statusMsg && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{statusMsg}</span></div>}
            {errorMsg && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{errorMsg}</span></div>}

            <div style={{ display: 'grid', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>Commission status</h2>
              <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer" style={{ minHeight: 44 }}>
                <input
                  type="checkbox"
                  checked={commissionEnabled}
                  onChange={(e) => setDraftEnabled(e.target.checked)}
                />
                Enable platform commission for new orders
              </label>
            </div>

            <div style={{ borderTop: '1px solid var(--dash-border-subtle)', paddingTop: 12, display: 'grid', gap: 12 }}>
              <button
                type="button"
                className="mkt-more-filters-btn"
                aria-expanded={advancedOpen}
                aria-controls="admin-settings-advanced"
                onClick={() => setAdvancedOpen((prev) => !prev)}
              >
                <span>Advanced commission rate ({(Number(bpsValue || 0) / 100).toFixed(2)}%)</span>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  style={{
                    transform: advancedOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform var(--dur-base, 180ms) var(--ease-out, ease-out)',
                  }}
                />
              </button>

              {advancedOpen && (
                <div id="admin-settings-advanced">
                  <AuthField
                    id="admin-commission-bps"
                    label={`Default platform commission (basis points, 0–10000 · ${(Number(bpsValue || 0) / 100).toFixed(2)}%)`}
                    hint={query.data?.note || '100 basis points equals 1.00%. Applies to new orders only.'}
                    error={errorMsg || undefined}
                    required
                  >
                    {({ id, describedBy }) => (
                      <input
                        id={id}
                        type="number"
                        min={0}
                        max={10000}
                        className="auth-input"
                        value={bpsValue}
                        onChange={(e) => setDraftBps(e.target.value)}
                        aria-describedby={describedBy}
                      />
                    )}
                  </AuthField>
                </div>
              )}
            </div>

            <button
              className="button button-amber auth-submit"
              type="submit"
              disabled={mutation.isPending}
              title={mutation.isPending ? 'Saving settings…' : undefined}
            >
              {mutation.isPending ? 'Saving…' : 'Save settings'}
            </button>
          </form>
        </section>
      )}
    </AdminDashboardLayout>
  )
}
