import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'

function renderAt(initialRoute, fetchImpl) {
  vi.stubGlobal('fetch', vi.fn(fetchImpl))
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const jsonResponse = (status, body) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })

const unauthenticatedMe = () =>
  jsonResponse(401, { success: false, error: { code: 'unauthenticated', message: 'Authentication is required.' } })

describe('AminoWeb authentication frontend', () => {
  beforeAll(async () => {
    await Promise.all([
      import('@/pages/auth/BuyerLoginPage.jsx'),
      import('@/pages/public/CatalogPage.jsx'),
    ])
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('submits customer login with portal="buyer" and redirects to /products', async () => {
    const user = userEvent.setup()
    const fetchCalls = []

    renderAt('/login', async (url, init) => {
      fetchCalls.push({ url, init })
      if (url === '/api/v1/auth/me') return unauthenticatedMe()
      if (url === '/api/v1/auth/login') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav Buyer', role: 'buyer', status: 'active' },
          },
        })
      }
      if (url === '/api/v1/catalog/categories' || url === '/api/v1/catalog/brands') {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url.startsWith('/api/v1/catalog/products')) {
        return jsonResponse(200, {
          success: true,
          data: { items: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 } },
        })
      }
      if (url === '/api/v1/cart') {
        return jsonResponse(200, { success: true, data: { sellerGroups: [], summary: { totalQuantity: 0 } } })
      }
      return unauthenticatedMe()
    })

    await user.type(await screen.findByLabelText(/email address/i), 'buyer@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'SolarBuyer#2026')
    await user.click(screen.getByRole('button', { name: /sign in as customer/i }))

    expect(await screen.findByRole('heading', { name: /renewable energy marketplace/i }, { timeout: 3000 })).toBeInTheDocument()
    const loginCall = fetchCalls.find((c) => c.url === '/api/v1/auth/login')
    expect(JSON.parse(loginCall.init.body)).toEqual({
      email: 'buyer@example.com',
      password: 'SolarBuyer#2026',
      portal: 'buyer',
    })
  })

  it('validates customer registration confirmPassword and handles 409 duplicate email', async () => {
    const user = userEvent.setup()
    const fetchCalls = []

    renderAt('/register', async (url, init) => {
      fetchCalls.push({ url, init })
      if (url === '/api/v1/auth/me') return unauthenticatedMe()
      if (url === '/api/v1/auth/buyer/register') {
        return jsonResponse(409, {
          success: false,
          error: { code: 'email_already_registered', message: 'An account with this email already exists.' },
        })
      }
      return unauthenticatedMe()
    })

    await user.type(await screen.findByLabelText(/full name/i), 'Aarav Buyer')
    await user.type(screen.getByLabelText(/email address/i), 'dup@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'SolarBuyer#2026')
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch#2026')
    await user.click(screen.getByRole('button', { name: /create customer account/i }))

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(fetchCalls.some((c) => c.url === '/api/v1/auth/buyer/register')).toBe(false)

    await user.clear(screen.getByLabelText(/confirm password/i))
    await user.type(screen.getByLabelText(/confirm password/i), 'SolarBuyer#2026')
    await user.click(screen.getByRole('button', { name: /create customer account/i }))

    await waitFor(() => expect(screen.getByText(/already exists/i)).toBeInTheDocument())
    const regCall = fetchCalls.find((c) => c.url === '/api/v1/auth/buyer/register')
    expect(JSON.parse(regCall.init.body).confirmPassword).toBeUndefined()
  })

  it('submits seller registration payload and renders API fieldErrors', async () => {
    const user = userEvent.setup()
    const fetchCalls = []

    renderAt('/seller/register', async (url, init) => {
      fetchCalls.push({ url, init })
      if (url === '/api/v1/auth/me') return unauthenticatedMe()
      if (url === '/api/v1/auth/seller/register') {
        return jsonResponse(422, {
          success: false,
          error: {
            code: 'validation_error',
            message: 'Please check the highlighted fields.',
            fieldErrors: { stateCode: 'Enter a valid Indian state code.' },
          },
        })
      }
      return unauthenticatedMe()
    })

    await user.type(await screen.findByLabelText(/owner full name/i), 'Meera Nair')
    await user.type(screen.getByLabelText(/work email address/i), 'meera@sunvolt.in')
    await user.type(screen.getByLabelText(/store name/i), 'SunVolt')
    await user.type(screen.getByLabelText(/legal business name/i), 'SunVolt Pvt Ltd')
    await user.type(screen.getByLabelText(/state code/i), 'MH')
    await user.type(screen.getByLabelText(/^password/i), 'SolarSeller#2026')
    await user.type(screen.getByLabelText(/confirm password/i), 'SolarSeller#2026')
    await user.click(screen.getByRole('button', { name: /register seller account/i }))

    await waitFor(() => expect(screen.getByText(/enter a valid indian state code/i)).toBeInTheDocument())
    const regCall = fetchCalls.find((c) => c.url === '/api/v1/auth/seller/register')
    const payload = JSON.parse(regCall.init.body)
    expect(payload.storeName).toBe('SunVolt')
    expect(payload.businessName).toBe('SunVolt Pvt Ltd')
    expect(payload.stateCode).toBe('MH')
    expect(payload.confirmPassword).toBeUndefined()
  })

  it('sends portal="seller" on seller login and portal="admin" on admin login', async () => {
    const user = userEvent.setup()
    const sellerCalls = []

    const { unmount } = renderAt('/seller/login', async (url, init) => {
      sellerCalls.push({ url, init })
      if (url === '/api/v1/auth/me') return unauthenticatedMe()
      if (url === '/api/v1/auth/login') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 2, email: 'seller@sunvolt.in', fullName: 'Meera Nair', role: 'seller', status: 'active' },
            sellerProfile: { id: 9, storeName: 'SunVolt', businessName: 'SunVolt Pvt Ltd', kycStatus: 'draft' },
          },
        })
      }
      if (url === '/api/v1/seller/dashboard') {
        return jsonResponse(200, {
          success: true,
          data: {
            profile: { id: 9, storeName: 'SunVolt', businessName: 'SunVolt Pvt Ltd', kycStatus: 'draft' },
            metrics: { totalProducts: 0, approvedProducts: 0, pendingReviewProducts: 0, lowStockProducts: 0, totalOrders: 0, activeOrders: 0, unreadNotifications: 0 },
            recentOrders: [],
          },
        })
      }
      return unauthenticatedMe()
    })

    await user.type(await screen.findByLabelText(/email address/i), 'seller@sunvolt.in')
    await user.type(screen.getByLabelText(/^password/i), 'SolarSeller#2026')
    await user.click(screen.getByRole('button', { name: /sign in to seller portal/i }))

    await waitFor(() => expect(screen.getByRole('heading', { name: /sunvolt — overview/i })).toBeInTheDocument())
    expect(JSON.parse(sellerCalls.find((c) => c.url === '/api/v1/auth/login').init.body).portal).toBe('seller')
    unmount()

    const adminCalls = []
    renderAt('/admin/login', async (url, init) => {
      adminCalls.push({ url, init })
      if (url === '/api/v1/auth/me') return unauthenticatedMe()
      if (url === '/api/v1/auth/login') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 3, email: 'admin@aminoweb.local', fullName: 'Admin', role: 'admin', status: 'active' },
          },
        })
      }
      if (url === '/api/v1/admin/dashboard') {
        return jsonResponse(200, {
          success: true,
          data: {
            metrics: {
              totalCustomers: 0,
              activeCustomers: 0,
              totalSellers: 0,
              approvedSellers: 0,
              awaitingReviewSellers: 0,
              totalProducts: 0,
              pendingModerationProducts: 0,
              publishedProducts: 0,
              totalOrders: 0,
              paidOrders: 0,
              paidOrderGrossPaise: 0,
            },
            recentSellers: [],
            pendingSellers: [],
            pendingProducts: [],
            recentActivity: [],
          },
        })
      }
      return unauthenticatedMe()
    })

    await user.type(await screen.findByLabelText(/email address/i), 'admin@aminoweb.local')
    await user.type(screen.getByLabelText(/^password/i), 'AdminPass#2026')
    await user.click(screen.getByRole('button', { name: /sign in to admin console/i }))

    expect(await screen.findByRole('heading', { name: /platform overview/i }, { timeout: 3000 })).toBeInTheDocument()
    expect(JSON.parse(adminCalls.find((c) => c.url === '/api/v1/auth/login').init.body).portal).toBe('admin')
  })

  it('redirects unauthenticated protected routes, blocks cross-role access, restores session, and logs out', async () => {
    const user = userEvent.setup()

    // 1. Unauthenticated /account redirects to /login
    const first = renderAt('/account', async () => unauthenticatedMe())
    await waitFor(() => expect(screen.getByRole('heading', { name: /welcome back to green hour energy/i })).toBeInTheDocument())
    first.unmount()

    // 2. Session restoration for buyer + cross-role rejection on /seller/dashboard
    const cross = renderAt('/seller/dashboard', async () =>
      jsonResponse(200, {
        success: true,
        data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav Buyer', role: 'buyer', status: 'active' } },
      }),
    )
    await waitFor(() => expect(screen.getByRole('heading', { name: /access restricted for this role/i })).toBeInTheDocument())
    cross.unmount()

    // 3. Logout from /account clears session and redirects to /login
    const authedCalls = []
    renderAt('/account', async (url, init) => {
      authedCalls.push({ url, init })
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav Buyer', role: 'buyer', status: 'active' } },
        })
      }
      if (url === '/api/v1/buyer/dashboard') {
        return jsonResponse(200, {
          success: true,
          data: {
            profile: { id: 1, email: 'buyer@example.com', fullName: 'Aarav Buyer', phone: null },
            metrics: { totalOrders: 0, activeOrders: 0, savedAddresses: 0, unreadNotifications: 0 },
            recentOrders: [],
          },
        })
      }
      if (url === '/api/v1/auth/logout') {
        return jsonResponse(200, { success: true, data: { loggedOut: true } })
      }
      return unauthenticatedMe()
    })

    await waitFor(() => expect(screen.getByRole('heading', { name: /welcome, aarav buyer/i })).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    await waitFor(() => expect(screen.getByRole('heading', { name: /welcome back to green hour energy/i })).toBeInTheDocument())
    expect(authedCalls.some((c) => c.url === '/api/v1/auth/logout')).toBe(true)
  })

  it('has no public admin registration route', async () => {
    renderAt('/admin/register', async () => unauthenticatedMe())
    await waitFor(() => expect(screen.getByRole('heading', { name: /this page is not available/i })).toBeInTheDocument())
  })
})
