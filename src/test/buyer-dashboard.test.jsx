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

const buyerAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: {
      user: { id: 1, email: 'aarav@example.com', fullName: 'Aarav Buyer', phone: '+91 98765 43210', role: 'buyer', status: 'active' },
    },
  })

function renderBuyerRoute(route, fetchImpl) {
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

describe('AminoWeb customer dashboard', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders error retry, empty, and populated buyer overview with separate payment and fulfilment labels', async () => {
    const user = userEvent.setup()
    let failLegacy = true
    let mode = 'empty'

    renderBuyerRoute('/account', async (url) => {
      if (url === '/api/v1/auth/me') return buyerAuthMe()
      if (url.startsWith('/api/v1/buyer/notifications')) {
        return jsonResponse(200, { success: true, data: { items: [], unreadCount: 1 } })
      }
      if (url === '/api/v1/buyer/dashboard') {
        if (failLegacy) return jsonResponse(500, { success: false, error: { message: 'Buyer DB error' } })
        return jsonResponse(200, {
          success: true,
          data: {
            profile: { id: 1, email: 'aarav@example.com', fullName: 'Aarav Buyer', phone: '+91 98765 43210' },
            metrics: { totalOrders: 0, activeOrders: 0, savedAddresses: 2, unreadNotifications: 1 },
            recentOrders: [],
          },
        })
      }
      if (url.startsWith('/api/v1/buyer/dashboard/summary')) {
        if (failLegacy) return jsonResponse(500, { success: false, error: { message: 'Buyer summary error' } })
        return jsonResponse(200, {
          success: true,
          data:
            mode === 'empty'
              ? { ordersByPaymentState: [], subordersByStatus: [], activeShipments: 0 }
              : { ordersByPaymentState: [{ status: 'paid', count: 1 }], subordersByStatus: [{ status: 'shipped', count: 1 }], activeShipments: 1 },
        })
      }
      if (url.startsWith('/api/v1/buyer/dashboard/recent-orders')) {
        return jsonResponse(200, {
          success: true,
          data: {
            orders:
              mode === 'empty'
                ? []
                : [{ id: 10, orderNo: 'AW-BUYER-10', paymentState: 'paid', fulfilmentStatus: 'in_progress', grandTotalPaise: 250000, createdAt: '2026-12-09T10:00:00.000Z' }],
          },
        })
      }
      return buyerAuthMe()
    })

    expect(await screen.findByRole('heading', { name: /welcome, aarav buyer/i }, { timeout: 3000 })).toBeInTheDocument()
    expect(await screen.findByText(/could not load dashboard/i)).toBeInTheDocument()

    failLegacy = false
    await user.click(screen.getAllByRole('button', { name: /try again/i })[0])
    expect(await screen.findByText('2')).toBeInTheDocument()
    expect(screen.getByText(/no orders placed yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /government subsidies/i })).toHaveAttribute('href', '/subsidies')

    // Populate and re-mount to verify separate payment & fulfilment badges
    mode = 'populated'
    cleanup()
    renderBuyerRoute('/account', async (url) => {
      if (url === '/api/v1/auth/me') return buyerAuthMe()
      if (url.startsWith('/api/v1/buyer/notifications')) return jsonResponse(200, { success: true, data: { items: [], unreadCount: 1 } })
      if (url === '/api/v1/buyer/dashboard') return jsonResponse(200, { success: true, data: { profile: { id: 1, email: 'aarav@example.com', fullName: 'Aarav Buyer' }, metrics: { totalOrders: 1, activeOrders: 1, savedAddresses: 2, unreadNotifications: 1 }, recentOrders: [] } })
      if (url.startsWith('/api/v1/buyer/dashboard/summary')) return jsonResponse(200, { success: true, data: { ordersByPaymentState: [{ status: 'paid', count: 1 }], subordersByStatus: [], activeShipments: 1 } })
      if (url.startsWith('/api/v1/buyer/dashboard/recent-orders')) return jsonResponse(200, { success: true, data: { orders: [{ id: 10, orderNo: 'AW-BUYER-10', paymentState: 'paid', fulfilmentStatus: 'in_progress', grandTotalPaise: 250000, createdAt: '2026-12-09T10:00:00.000Z' }] } })
      return buyerAuthMe()
    })

    expect(await screen.findByText('AW-BUYER-10')).toBeInTheDocument()
    expect(screen.getByText('in progress')).toBeInTheDocument()
    expect(screen.getByText(/₹2,500/)).toBeInTheDocument()
  })

  it('validates and updates customer profile with read-only email', async () => {
    const user = userEvent.setup()
    const patchCalls = []

    renderBuyerRoute('/account/profile', async (url, init) => {
      if (url === '/api/v1/auth/me') return buyerAuthMe()
      if (url === '/api/v1/buyer/profile' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: { profile: { id: 1, email: 'aarav@example.com', fullName: 'Aarav Buyer', phone: '+91 98765 43210' } },
        })
      }
      if (url === '/api/v1/buyer/profile' && init.method === 'PATCH') {
        patchCalls.push(JSON.parse(init.body))
        return jsonResponse(200, {
          success: true,
          data: { profile: { id: 1, email: 'aarav@example.com', fullName: 'Aarav Updated', phone: '+91 98765 43210' } },
        })
      }
      return buyerAuthMe()
    })

    const emailInput = await screen.findByLabelText(/registered email/i, {}, { timeout: 3000 })
    expect(emailInput).toBeDisabled()

    const nameInput = screen.getByLabelText(/full name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'A')
    await user.click(screen.getByRole('button', { name: /save profile/i }))
    expect(screen.getByText(/at least 2 characters/i)).toBeInTheDocument()
    expect(patchCalls).toHaveLength(0)

    await user.clear(nameInput)
    await user.type(nameInput, 'Aarav Updated')
    await user.click(screen.getByRole('button', { name: /save profile/i }))
    await waitFor(() => expect(screen.getByText(/profile updated successfully/i)).toBeInTheDocument())
    expect(patchCalls[0]).toEqual({ fullName: 'Aarav Updated', phone: '+91 98765 43210' })
  })

  it('creates an Indian delivery address and displays saved addresses', async () => {
    const user = userEvent.setup()
    const addresses = []

    renderBuyerRoute('/account/addresses', async (url, init) => {
      if (url === '/api/v1/auth/me') return buyerAuthMe()
      if (url === '/api/v1/buyer/addresses' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, { success: true, data: { items: addresses } })
      }
      if (url === '/api/v1/buyer/addresses' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        const created = { id: 10, ...body }
        addresses.push(created)
        return jsonResponse(201, { success: true, data: { address: created } })
      }
      return buyerAuthMe()
    })

    expect(await screen.findByText(/no saved addresses yet/i, {}, { timeout: 3000 })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /add address/i }))

    await user.type(screen.getByLabelText(/recipient name/i), 'Aarav Buyer')
    await user.type(screen.getByLabelText(/phone number/i), '+91 98765 43210')
    await user.type(screen.getByLabelText(/pin code/i), '411001')
    await user.type(screen.getByLabelText(/address line 1/i), '12 Solar Lane')
    await user.type(screen.getByLabelText(/city/i), 'Pune')
    await user.type(screen.getByLabelText(/state code/i), 'MH')
    await user.click(screen.getByRole('button', { name: /save address/i }))

    await waitFor(() => expect(screen.getByText(/411001/i)).toBeInTheDocument())
  })

  it('redirects unauthenticated access to /account/addresses back to /login', async () => {
    renderBuyerRoute('/account/addresses', async () =>
      jsonResponse(401, { success: false, error: { code: 'unauthenticated', message: 'Authentication is required.' } }),
    )
    expect(await screen.findByRole('heading', { name: /welcome back to green hour energy/i }, { timeout: 3000 })).toBeInTheDocument()
  })
})
