import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FolderPlus, Search } from 'lucide-react'
import { blogKeys, createBlogCategory, fetchBlogCategories, updateBlogCategory } from '../../api/blogManager.js'
import { DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogCategoriesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', slug: '', description: '', sortOrder: 0, isActive: true })
  const [formError, setFormError] = useState('')

  const query = useQuery({
    queryKey: blogKeys.categories('blog-manager'),
    queryFn: () => fetchBlogCategories(),
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim() || null,
        sortOrder: Number(form.sortOrder || 0),
        isActive: Boolean(form.isActive),
      }
      if (editing) return updateBlogCategory(editing.id, payload)
      return createBlogCategory(payload)
    },
    onSuccess: () => {
      setFormError('')
      setEditing(null)
      setForm({ name: '', slug: '', description: '', sortOrder: 0, isActive: true })
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
    },
    onError: (err) => {
      setFormError(err.message || 'Could not save category.')
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (cat) => updateBlogCategory(cat.id, { isActive: !cat.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blog-cms'] })
    },
  })

  const items = (query.data || []).filter((c) => {
    const matchesSearch =
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.slug.toLowerCase().includes(search.toLowerCase())
    const matchesStatus =
      statusFilter === '' ||
      (statusFilter === 'active' && c.isActive) ||
      (statusFilter === 'inactive' && !c.isActive)
    return matchesSearch && matchesStatus
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim() || form.name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.')
      return
    }
    saveMutation.mutate()
  }

  return (
    <BlogManagerDashboardLayout breadcrumbs={[{ label: 'Categories' }]}>
      <DashboardPageHeader
        title="Editorial Categories"
        description="Manage independent news and blog categories without affecting marketplace product categories."
      />

      <div className="cms-grid-2">
        <div className="space-y-4">
          <div className="cms-card flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[180px] flex items-center">
              <Search size={15} className="absolute left-3 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories…"
                className="dash-input w-full pl-9 text-sm"
                aria-label="Search editorial categories"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="dash-input text-sm"
              aria-label="Filter categories by status"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {query.isLoading && <DashboardState state="loading" title="Loading categories" message="Fetching editorial categories…" />}
          {query.isError && (
            <DashboardState state="error" title="Error loading categories" message={query.error?.message} onRetry={() => query.refetch()} />
          )}
          {!query.isLoading && items.length === 0 && (
            <DashboardState
              state="empty"
              title="No editorial categories"
              message="Create your first editorial category using the form to organize news and blog articles."
            />
          )}

          {items.length > 0 && (
            <div className="cms-card divide-y divide-slate-200/70">
              {items.map((cat) => (
                <div key={cat.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                      {cat.name}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cat.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-700'}`}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      /{cat.slug} · Sort: {cat.sortOrder} · {cat.postCount} article(s)
                    </div>
                    {cat.description && <p className="text-xs text-slate-600 mt-1">{cat.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="button button-outline text-xs"
                      onClick={() => {
                        setEditing(cat)
                        setForm({
                          name: cat.name,
                          slug: cat.slug,
                          description: cat.description || '',
                          sortOrder: cat.sortOrder,
                          isActive: cat.isActive,
                        })
                        setFormError('')
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="button button-outline text-xs"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(cat)}
                    >
                      {cat.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="cms-card space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <FolderPlus size={16} aria-hidden="true" />
            {editing ? `Edit: ${editing.name}` : 'Create Category'}
          </h2>
          {formError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800" role="alert">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
            <input
              id="cat-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Solar Energy"
              className="dash-input w-full text-sm"
            />
          </div>
          <div>
            <label htmlFor="cat-slug" className="block text-xs font-semibold text-slate-700 mb-1">Slug (optional)</label>
            <input
              id="cat-slug"
              type="text"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              placeholder="solar-energy"
              className="dash-input w-full text-sm"
            />
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              id="cat-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="dash-input w-full text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label htmlFor="cat-sort" className="block text-xs font-semibold text-slate-700 mb-1">Sort Order</label>
              <input
                id="cat-sort"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                className="dash-input w-full text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mt-4">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              Active
            </label>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="button button-amber flex-1" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Category'}
            </button>
            {editing && (
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setEditing(null)
                  setForm({ name: '', slug: '', description: '', sortOrder: 0, isActive: true })
                  setFormError('')
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </BlogManagerDashboardLayout>
  )
}
