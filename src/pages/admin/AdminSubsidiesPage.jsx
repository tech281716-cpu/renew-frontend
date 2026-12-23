import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Info, Plus } from 'lucide-react'
import { createAdminSubsidy, fetchAdminSubsidies, updateAdminSubsidy } from '@/api/admin.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

const EMPTY_SUBSIDY = {
  name: '',
  slug: '',
  authority: '',
  summary: '',
  eligibility: '',
  amountText: '',
  officialUrl: 'https://',
  lastVerifiedAt: '2026-12-07',
  stateCodes: '',
  active: true,
}

export function AdminSubsidiesPage() {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['admin', 'subsidies'], queryFn: fetchAdminSubsidies })
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_SUBSIDY)
  const [error, setError] = useState('')

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => (id ? updateAdminSubsidy(id, payload) : createAdminSubsidy(payload)),
    onSuccess: async () => {
      setFormOpen(false)
      setEditingId(null)
      setForm(EMPTY_SUBSIDY)
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'subsidies'] })
    },
    onError: (err) => setError(err.message),
  })

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const codes = form.stateCodes
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)

    saveMutation.mutate({
      id: editingId,
      payload: {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        authority: form.authority.trim(),
        summary: form.summary.trim(),
        eligibility: form.eligibility.trim(),
        amountText: form.amountText.trim(),
        officialUrl: form.officialUrl.trim(),
        lastVerifiedAt: form.lastVerifiedAt,
        active: Boolean(form.active),
        stateCodes: codes,
      },
    })
  }

  const items = query.data?.items || []

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Subsidies' }]}>
      <DashboardPageHeader
        title="Government subsidy schemes"
        description="Manage verified official subsidy guidance. Schemes provide guidance only and never guarantee customer eligibility."
        action={
          <button className="button button-amber" type="button" onClick={() => { setEditingId(null); setForm(EMPTY_SUBSIDY); setError(''); setFormOpen(true) }}>
            <Plus size={15} aria-hidden="true" /> <span>Add scheme</span>
          </button>
        }
      />

      <div className="auth-banner is-info" role="note">
        <Info size={17} aria-hidden="true" />
        <span>All subsidy entries must cite an official <code>https://</code> government URL and last verified date.</span>
      </div>

      {formOpen && (
        <section className="dash-panel">
          <div className="dash-panel-header">
            <h2>{editingId ? 'Edit subsidy scheme' : 'Create subsidy scheme'}</h2>
            <button className="button button-outline" type="button" onClick={() => setFormOpen(false)}>Cancel</button>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{error}</span></div>}
            <div className="auth-grid-2">
              <AuthField id="subsidy-name" label="Scheme name" required>
                {({ id }) => <input id={id} className="auth-input" placeholder="e.g. PM Surya Ghar" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />}
              </AuthField>
              <AuthField id="subsidy-authority" label="Issuing authority" required>
                {({ id }) => <input id={id} className="auth-input" placeholder="e.g. MNRE" value={form.authority} onChange={(e) => setForm((f) => ({ ...f, authority: e.target.value }))} required />}
              </AuthField>
            </div>
            <div className="auth-grid-2">
              <AuthField id="subsidy-url" label="Official HTTPS URL" hint="Must start with https://" required>
                {({ id, describedBy }) => <input id={id} className="auth-input" placeholder="https://..." value={form.officialUrl} onChange={(e) => setForm((f) => ({ ...f, officialUrl: e.target.value }))} required aria-describedby={describedBy} />}
              </AuthField>
              <AuthField id="subsidy-date" label="Last verified date" required>
                {({ id }) => <input id={id} className="auth-input" type="date" value={form.lastVerifiedAt} onChange={(e) => setForm((f) => ({ ...f, lastVerifiedAt: e.target.value }))} required />}
              </AuthField>
            </div>
            <div className="auth-grid-2">
              <AuthField id="subsidy-amount" label="Amount guidance" required>
                {({ id }) => <input id={id} className="auth-input" placeholder="e.g. Up to ₹78,000" value={form.amountText} onChange={(e) => setForm((f) => ({ ...f, amountText: e.target.value }))} required />}
              </AuthField>
              <AuthField id="subsidy-states" label="State codes (optional)" hint="Comma-separated, e.g. MH, GJ">
                {({ id, describedBy }) => <input id={id} className="auth-input" placeholder="MH, GJ" value={form.stateCodes} onChange={(e) => setForm((f) => ({ ...f, stateCodes: e.target.value }))} aria-describedby={describedBy} />}
              </AuthField>
            </div>
            <AuthField id="subsidy-summary" label="Summary" required>
              {({ id }) => <textarea id={id} className="auth-input" rows={2} placeholder="Brief scheme summary" value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} required />}
            </AuthField>
            <AuthField id="subsidy-eligibility" label="Eligibility guidance" required>
              {({ id }) => <textarea id={id} className="auth-input" rows={2} placeholder="Who qualifies and key conditions" value={form.eligibility} onChange={(e) => setForm((f) => ({ ...f, eligibility: e.target.value }))} required />}
            </AuthField>
            <button
              className="button button-amber auth-submit"
              type="submit"
              disabled={saveMutation.isPending}
              title={saveMutation.isPending ? 'Saving scheme…' : undefined}
            >
              {saveMutation.isPending ? 'Saving…' : editingId ? 'Update scheme' : 'Save scheme'}
            </button>
          </form>
        </section>
      )}

      {query.isPending ? (
        <DashboardState state="loading" title="Loading subsidy schemes" message="Fetching subsidy records." />
      ) : items.length === 0 ? (
        <DashboardState state="empty" title="No subsidy schemes configured yet" message="Add verified government scheme guidance above." />
      ) : (
        <section className="dash-panel">
          <DataTable
            caption="Subsidy schemes"
            getRowKey={(r) => r.id}
            rows={items}
            columns={[
              { key: 'name', header: 'Scheme', render: (r) => r.name },
              { key: 'authority', header: 'Authority', render: (r) => r.authority },
              { key: 'states', header: 'States', render: (r) => r.stateCodes.join(', ') || 'All' },
              { key: 'verified', header: 'Verified', render: (r) => new Date(r.lastVerifiedAt).toLocaleDateString('en-IN') },
              { key: 'active', header: 'Status', render: (r) => <span className="dash-status-pill">{r.active ? 'Active' : 'Inactive'}</span> },
              {
                key: 'edit',
                header: 'Edit',
                render: (r) => (
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => {
                      setEditingId(r.id)
                      setForm({
                        name: r.name,
                        slug: r.slug,
                        authority: r.authority,
                        summary: r.summary,
                        eligibility: r.eligibility,
                        amountText: r.amountText,
                        officialUrl: r.officialUrl,
                        lastVerifiedAt: String(r.lastVerifiedAt).slice(0, 10),
                        stateCodes: r.stateCodes.join(', '),
                        active: r.active,
                      })
                      setFormOpen(true)
                    }}
                  >
                    Edit
                  </button>
                ),
              },
            ]}
          />
        </section>
      )}
    </AdminDashboardLayout>
  )
}
