import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createAdminBrand,
  createAdminCategory,
  fetchAdminBrands,
  fetchAdminCategories,
  updateAdminBrand,
  updateAdminCategory,
} from '@/api/admin.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { ConfirmDialog, DashboardPageHeader, DashboardState, DataTable } from '@/components/shared/DashboardPrimitives.jsx'
import { StatusBadge } from '@/components/shared/StatusBadge.jsx'
import { AdminDashboardLayout } from '@/layouts/Dashboard/AdminDashboardLayout.jsx'

export function AdminCategoriesPage() {
  const queryClient = useQueryClient()
  const catQuery = useQuery({ queryKey: ['admin', 'categories'], queryFn: fetchAdminCategories })
  const brandQuery = useQuery({ queryKey: ['admin', 'brands'], queryFn: fetchAdminBrands })

  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [editingCat, setEditingCat] = useState(null)
  const [catError, setCatError] = useState('')

  const [brandName, setBrandName] = useState('')
  const [brandSlug, setBrandSlug] = useState('')
  const [brandError, setBrandError] = useState('')
  const [confirmDeactivate, setConfirmDeactivate] = useState(null)

  const saveCat = useMutation({
    mutationFn: ({ id, payload }) => (id ? updateAdminCategory(id, payload) : createAdminCategory(payload)),
    onSuccess: async () => {
      setCatName('')
      setCatSlug('')
      setEditingCat(null)
      setCatError('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
    },
    onError: (err) => setCatError(err.message),
  })

  const toggleCat = useMutation({
    mutationFn: ({ id, active }) => updateAdminCategory(id, { active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
  })

  const saveBrand = useMutation({
    mutationFn: (payload) => createAdminBrand(payload),
    onSuccess: async () => {
      setBrandName('')
      setBrandSlug('')
      setBrandError('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] })
    },
    onError: (err) => setBrandError(err.message),
  })

  const toggleBrand = useMutation({
    mutationFn: ({ id, active }) => updateAdminBrand(id, { active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] }),
  })

  return (
    <AdminDashboardLayout breadcrumbs={[{ label: 'Categories & brands' }]}>
      <DashboardPageHeader
        title="Categories & brands"
        description="Manage marketplace taxonomy. Deactivate instead of deleting referenced categories or brands."
      />

      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Categories</h2>
        </div>
        <form
          style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}
          onSubmit={(e) => {
            e.preventDefault()
            setCatError('')
            saveCat.mutate({
              id: editingCat?.id,
              payload: { name: catName.trim(), ...(catSlug.trim() ? { slug: catSlug.trim() } : {}) },
            })
          }}
        >
          <AuthField id="admin-cat-name" label="Category name" error={catError || undefined} required>
            {({ id, describedBy }) => (
              <input id={id} className="auth-input" style={{ maxWidth: 220 }} placeholder="Category name" value={catName} onChange={(e) => setCatName(e.target.value)} required aria-describedby={describedBy} />
            )}
          </AuthField>
          <AuthField id="admin-cat-slug" label="Slug (optional)" hint="Leave blank to auto-generate">
            {({ id, describedBy }) => (
              <input id={id} className="auth-input" style={{ maxWidth: 200 }} placeholder="Slug (optional)" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} aria-describedby={describedBy} />
            )}
          </AuthField>
          <button className="button button-amber" type="submit" disabled={saveCat.isPending || !catName.trim()} title={!catName.trim() ? 'Enter a category name' : undefined}>
            {editingCat ? 'Update category' : 'Add category'}
          </button>
          {editingCat && (
            <button className="button button-outline" type="button" onClick={() => { setEditingCat(null); setCatName(''); setCatSlug('') }}>Cancel</button>
          )}
        </form>

        {catQuery.isPending ? (
          <DashboardState state="loading" title="Loading categories" message="Fetching categories." />
        ) : (
          <DataTable
            caption="Marketplace categories"
            getRowKey={(r) => r.id}
            rows={catQuery.data?.items || []}
            columns={[
              { key: 'name', header: 'Name', render: (r) => r.name },
              { key: 'slug', header: 'Slug', render: (r) => r.slug },
              { key: 'products', header: 'Products', render: (r) => r.productCount },
              { key: 'active', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'active' : 'inactive'} /> },
              {
                key: 'actions',
                header: 'Actions',
                render: (r) => (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="button button-outline" type="button" onClick={() => { setEditingCat(r); setCatName(r.name); setCatSlug(r.slug) }}>Edit</button>
                    <button
                      className={`button ${r.active ? 'button-danger-outline' : 'button-outline'}`}
                      type="button"
                      onClick={() => {
                        if (r.active) {
                          setConfirmDeactivate({ type: 'category', item: r })
                        } else {
                          toggleCat.mutate({ id: r.id, active: true })
                        }
                      }}
                    >
                      {r.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                ),
              },
            ]}
          />
        )}
      </section>

      <section className="dash-panel">
        <div className="dash-panel-header">
          <h2>Brands</h2>
        </div>
        <form
          style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}
          onSubmit={(e) => {
            e.preventDefault()
            setBrandError('')
            saveBrand.mutate({ name: brandName.trim(), ...(brandSlug.trim() ? { slug: brandSlug.trim() } : {}) })
          }}
        >
          <AuthField id="admin-brand-name" label="Brand name" error={brandError || undefined} required>
            {({ id, describedBy }) => (
              <input id={id} className="auth-input" style={{ maxWidth: 220 }} placeholder="Brand name" value={brandName} onChange={(e) => setBrandName(e.target.value)} required aria-describedby={describedBy} />
            )}
          </AuthField>
          <AuthField id="admin-brand-slug" label="Slug (optional)" hint="Leave blank to auto-generate">
            {({ id, describedBy }) => (
              <input id={id} className="auth-input" style={{ maxWidth: 200 }} placeholder="Slug (optional)" value={brandSlug} onChange={(e) => setBrandSlug(e.target.value)} aria-describedby={describedBy} />
            )}
          </AuthField>
          <button className="button button-amber" type="submit" disabled={saveBrand.isPending || !brandName.trim()} title={!brandName.trim() ? 'Enter a brand name' : undefined}>Add brand</button>
        </form>

        {brandQuery.isPending ? (
          <DashboardState state="loading" title="Loading brands" message="Fetching brands." />
        ) : (brandQuery.data?.items || []).length === 0 ? (
          <DashboardState state="empty" title="No brands added yet" message="Create renewable energy brands as sellers onboard products." />
        ) : (
          <DataTable
            caption="Marketplace brands"
            getRowKey={(r) => r.id}
            rows={brandQuery.data?.items || []}
            columns={[
              { key: 'name', header: 'Name', render: (r) => r.name },
              { key: 'slug', header: 'Slug', render: (r) => r.slug },
              { key: 'active', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'active' : 'inactive'} /> },
              {
                key: 'actions',
                header: 'Actions',
                render: (r) => (
                  <button
                    className={`button ${r.active ? 'button-danger-outline' : 'button-outline'}`}
                    type="button"
                    onClick={() => {
                      if (r.active) {
                        setConfirmDeactivate({ type: 'brand', item: r })
                      } else {
                        toggleBrand.mutate({ id: r.id, active: true })
                      }
                    }}
                  >
                    {r.active ? 'Deactivate' : 'Activate'}
                  </button>
                ),
              },
            ]}
          />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmDeactivate)}
        title={confirmDeactivate?.type === 'category' ? 'Deactivate category?' : 'Deactivate brand?'}
        tone="danger"
        description={`Deactivating "${confirmDeactivate?.item?.name || ''}" hides it from new listings while preserving existing historical records.`}
        confirmLabel={confirmDeactivate?.type === 'category' ? 'Deactivate category' : 'Deactivate brand'}
        busy={toggleCat.isPending || toggleBrand.isPending}
        onCancel={() => setConfirmDeactivate(null)}
        onConfirm={() => {
          if (!confirmDeactivate?.item) return
          if (confirmDeactivate.type === 'category') {
            toggleCat.mutate({ id: confirmDeactivate.item.id, active: false })
          } else {
            toggleBrand.mutate({ id: confirmDeactivate.item.id, active: false })
          }
          setConfirmDeactivate(null)
        }}
      />
    </AdminDashboardLayout>
  )
}
