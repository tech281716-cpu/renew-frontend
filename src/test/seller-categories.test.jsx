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

function renderRoute(route, fetchImpl) {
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

describe('Phase 10C seller categories and admin category requests UI', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('allows approved seller to view categories and submit an additional category request', async () => {
    const user = userEvent.setup()
    let requested = false

    renderRoute('/seller/categories', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 1, email: 'seller@example.com', fullName: 'Seller A', role: 'seller', status: 'active' },
            sellerProfile: { id: 11, storeName: 'Alpha Solar', kycStatus: 'approved' },
          },
        })
      }
      if (url === '/api/v1/seller/categories') {
        return jsonResponse(200, {
          success: true,
          data: {
            approvedCategories: [{ categoryId: 1, name: 'Solar Panels', slug: 'solar-panels' }],
            revokedCategories: [],
            requests: requested
              ? [{ id: 21, categoryId: 2, categoryName: 'Inverters', requestType: 'additional', status: 'pending', requestReason: 'Hybrid inverter distribution' }]
              : [],
            requestableCategories: requested ? [] : [{ id: 2, name: 'Inverters', slug: 'inverters' }],
          },
        })
      }
      if (url === '/api/v1/seller/category-requests' && init.method === 'POST') {
        requested = true
        return jsonResponse(201, { success: true, data: { id: 21, categoryId: 2, status: 'pending' } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    expect(await screen.findByText('Solar Panels', {}, { timeout: 3000 })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(/category to request/i), '2')
    await user.type(screen.getByPlaceholderText(/hybrid solar inverters/i), 'Hybrid inverter distribution')
    await user.click(screen.getByRole('button', { name: /submit category request/i }))
    await waitFor(() => expect(screen.getByText(/additional category request submitted/i)).toBeInTheDocument())
  })

  it('allows admin to inspect and approve a pending category request', async () => {
    const user = userEvent.setup()
    let status = 'pending'

    renderRoute('/admin/category-requests', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 9, email: 'admin@aminoweb.local', fullName: 'Admin', role: 'admin', status: 'active' } },
        })
      }
      if (url.startsWith('/api/v1/admin/category-requests?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 21, sellerId: 11, storeName: 'Alpha Solar', categoryName: 'Inverters', requestType: 'additional', status }],
          },
        })
      }
      if (url === '/api/v1/admin/category-requests/21') {
        return jsonResponse(200, {
          success: true,
          data: {
            id: 21,
            sellerId: 11,
            categoryId: 2,
            storeName: 'Alpha Solar',
            sellerEmail: 'seller@example.com',
            categoryName: 'Inverters',
            requestType: 'additional',
            status,
            requestReason: 'Hybrid inverter distribution',
            sellerPermissions: [{ id: 1, categoryId: 1, categoryName: 'Solar Panels', status: 'approved' }],
          },
        })
      }
      if (url === '/api/v1/admin/category-requests/21/approve' && init.method === 'POST') {
        status = 'approved'
        return jsonResponse(200, { success: true, data: { approved: true } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /inspect/i }, { timeout: 3000 }))
    await user.click(await screen.findByRole('button', { name: /approve category/i }))
    await waitFor(() => expect(screen.getByText(/category request approved/i)).toBeInTheDocument())
  })
})
