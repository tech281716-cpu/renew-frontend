import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'

const jsonResponse = (status, body) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })

const adminAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: {
      user: { id: 900, email: 'admin@aminoweb.local', fullName: 'Super Admin', role: 'admin', status: 'active' },
    },
  })

function renderAdminRoute(route, fetchImpl) {
  vi.stubGlobal('fetch', vi.fn(fetchImpl))
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AminoWeb super admin dashboard', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders loading skeleton, empty states, error retry, and populated admin dashboard metrics', async () => {
    const user = userEvent.setup()
    let failSummary = true
    let mode = 'empty'

    renderAdminRoute('/admin/dashboard', async (url) => {
      if (url === '/api/v1/auth/me') return adminAuthMe()
      if (url.startsWith('/api/v1/admin/dashboard/summary')) {
        if (failSummary) {
          return jsonResponse(500, { success: false, error: { message: 'Summary DB timeout' } })
        }
        return jsonResponse(200, {
          success: true,
          data:
            mode === 'empty'
              ? { range: '30d', days: 30, gmvPaise: 0, ordersCount: 0, commissionEarnedPaise: 0, activeSellers: 0, activeCustomers: 0, productsLive: 0 }
              : { range: '7d', days: 7, gmvPaise: 305000, ordersCount: 2, commissionEarnedPaise: 15000, activeSellers: 3, activeCustomers: 4, productsLive: 5 },
        })
      }
      if (url.startsWith('/api/v1/admin/dashboard/sales-series')) {
        return jsonResponse(200, { success: true, data: { range: '30d', days: 30, timezone: 'Asia/Kolkata', series: mode === 'empty' ? [] : [{ date: '2026-12-09', ordersCount: 2, gmvPaise: 305000, commissionPaise: 15000 }] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/orders-by-status')) {
        return jsonResponse(200, { success: true, data: { ordersByPaymentState: mode === 'empty' ? [] : [{ status: 'paid', count: 2 }], subordersByStatus: [] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/top-sellers')) {
        return jsonResponse(200, { success: true, data: { sellers: mode === 'empty' ? [] : [{ sellerId: 1, storeName: 'SunVolt', gmvPaise: 305000 }] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/top-categories')) {
        return jsonResponse(200, { success: true, data: { categories: mode === 'empty' ? [] : [{ categoryId: 1, categoryName: 'Solar Panels', revenuePaise: 305000 }] } })
      }
      if (url === '/api/v1/admin/dashboard/pending-actions') {
        return jsonResponse(200, { success: true, data: { pendingKyc: 2, pendingProductModeration: 1, pendingCategoryRequests: 0, openPaymentExceptions: 0, overdueUnacceptedSuborders: 0, pendingRefundObligations: 0 } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/recent-activity')) {
        return jsonResponse(200, { success: true, data: { items: mode === 'empty' ? [] : [{ action: 'seller_approved', entityType: 'seller_profile', actorRole: 'admin', createdAt: '2026-12-09T10:00:00.000Z' }] } })
      }
      return adminAuthMe()
    })

    expect(await screen.findByRole('heading', { name: /platform overview/i }, { timeout: 3000 })).toBeInTheDocument()
    expect(await screen.findByText(/could not load summary metrics/i)).toBeInTheDocument()

    // Retry loads empty state
    failSummary = false
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText(/no sales data yet/i)).toBeInTheDocument()
    expect(screen.getByText(/no audit activity yet/i)).toBeInTheDocument()

    // Switch range to 7d with populated data
    mode = 'populated'
    await user.click(screen.getByRole('button', { name: /7 days/i }))
    expect(await screen.findByText(/₹3,050/)).toBeInTheDocument()
    expect(screen.getByText(/₹150/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /seller kyc reviews/i })).toHaveAttribute('href', '/admin/sellers')
  }, 15000)

  it('renders explicit unavailable state when 010-011 schema capabilities are absent', async () => {
    renderAdminRoute('/admin/dashboard', async (url) => {
      if (url === '/api/v1/auth/me') return adminAuthMe()
      if (url.startsWith('/api/v1/admin/dashboard/summary')) {
        return jsonResponse(200, {
          success: true,
          data: { financialMetricsAvailable: false, gmvPaise: null, commissionEarnedPaise: null, ordersCount: 1, activeSellers: 2, activeCustomers: 3, productsLive: 4 },
        })
      }
      if (url.startsWith('/api/v1/admin/dashboard/sales-series')) {
        return jsonResponse(200, { success: true, data: { available: false, unavailableReason: 'Requires 011', series: [] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/orders-by-status')) {
        return jsonResponse(200, { success: true, data: { ordersByPaymentState: [], subordersByStatus: [] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/top-sellers')) {
        return jsonResponse(200, { success: true, data: { available: false, sellers: [] } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/top-categories')) {
        return jsonResponse(200, { success: true, data: { available: false, categories: [] } })
      }
      if (url === '/api/v1/admin/dashboard/pending-actions') {
        return jsonResponse(200, { success: true, data: { pendingKyc: 2, pendingProductModeration: 1, pendingCategoryRequests: 0, openPaymentExceptions: null, overdueUnacceptedSuborders: 0, pendingRefundObligations: null } })
      }
      if (url.startsWith('/api/v1/admin/dashboard/recent-activity')) {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      return adminAuthMe()
    })

    const unavail = await screen.findAllByText('Unavailable', {}, { timeout: 10000 })
    expect(unavail.length).toBeGreaterThanOrEqual(4)
    expect(screen.queryByText(/price unavailable/i)).not.toBeInTheDocument()
  }, 15000)

  it('creates a category and updates commission settings', async () => {
    const user = userEvent.setup()
    const categories = [{ id: 1, name: 'Solar Panels', slug: 'solar-panels', productCount: 0, active: true }]

    const first = renderAdminRoute('/admin/categories', async (url, init) => {
      if (url === '/api/v1/auth/me') return adminAuthMe()
      if (url === '/api/v1/admin/categories' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, { success: true, data: { items: categories } })
      }
      if (url === '/api/v1/admin/brands') {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url === '/api/v1/admin/categories' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        categories.push({ id: 2, name: body.name, slug: body.slug || 'wind', productCount: 0, active: true })
        return jsonResponse(201, { success: true, data: { category: categories[1] } })
      }
      return adminAuthMe()
    })

    await user.type(await screen.findByLabelText(/category name/i, {}, { timeout: 8000 }), 'Wind Energy')
    await user.type(screen.getByLabelText(/category slug/i), 'wind-energy')
    await user.click(screen.getByRole('button', { name: /add category/i }))
    await waitFor(() => expect(screen.getByText('wind-energy')).toBeInTheDocument())
    first.unmount()

    renderAdminRoute('/admin/settings', async (url, init) => {
      if (url === '/api/v1/auth/me') return adminAuthMe()
      if (url === '/api/v1/admin/settings' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, { success: true, data: { defaultCommissionBps: 800, note: 'Demo rate' } })
      }
      if (url === '/api/v1/admin/settings' && init.method === 'PATCH') {
        return jsonResponse(200, { success: true, data: { defaultCommissionBps: 750, note: 'Demo rate' } })
      }
      return adminAuthMe()
    })

    const input = await screen.findByLabelText(/default demo commission/i, {}, { timeout: 3000 })
    await user.clear(input)
    await user.type(input, '750')
    await user.click(screen.getByRole('button', { name: /save settings/i }))
    await waitFor(() => expect(screen.getByText(/demo commission setting updated/i)).toBeInTheDocument())
  })

  it('blocks non-admin access to /admin/users', async () => {
    renderAdminRoute('/admin/users', async () =>
      jsonResponse(200, {
        success: true,
        data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer', role: 'buyer', status: 'active' } },
      }),
    )
    expect(await screen.findByRole('heading', { name: /access restricted for this role/i }, { timeout: 3000 })).toBeInTheDocument()
  })
})
