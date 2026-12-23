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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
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

const buyerAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: {
      user: {
        id: 1,
        email: 'buyer@example.com',
        fullName: 'Aarav Sharma',
        role: 'buyer',
        status: 'active',
      },
    },
  })

const sellerAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: {
      user: {
        id: 2,
        email: 'seller@example.com',
        fullName: 'Meera Nair',
        role: 'seller',
        status: 'active',
      },
      sellerProfile: {
        id: 20,
        storeName: 'SunVolt Energy',
        verificationStatus: 'approved',
      },
    },
  })

describe('Integrated Landing Page entry and navigation', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    window.localStorage.clear()
  })

  it('loads the landing page as the main entry page at / and removes Get Started completely', async () => {
    renderRoute('/', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })

    expect(await screen.findByRole('heading', { name: /trending renewable products/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /clean energy in action/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /frequently asked questions/i })).toBeInTheDocument()

    expect(screen.queryByText(/get started/i)).not.toBeInTheDocument()
    expect(document.querySelector('.navbar__cta')).toBeNull()
    expect(document.querySelector('.navbar__mobile-cta')).toBeNull()
    expect(document.querySelector('.footer-cta')).toBeNull()
  })

  it('navigates unauthenticated Sign In, Register, Cart, and Seller links to existing routes', async () => {
    const user = userEvent.setup()
    const guestFetch = (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    }

    const { unmount } = renderRoute('/', guestFetch)

    const signInLinks = await screen.findAllByRole('link', { name: /sign in/i })
    expect(signInLinks[0]).toHaveAttribute('href', '/login')
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/api/v1/auth/me', expect.anything()))
    await user.click(signInLinks[0])
    expect(await screen.findByRole('heading', { name: /welcome back to green hour energy/i }, { timeout: 5000 })).toBeInTheDocument()
    unmount()

    const regRender = renderRoute('/', guestFetch)
    const registerLinks = await screen.findAllByRole('link', { name: /register/i })
    expect(registerLinks[0]).toHaveAttribute('href', '/register')
    await user.click(registerLinks[0])
    expect(await screen.findByRole('heading', { name: /create your green hour energy account/i }, { timeout: 5000 })).toBeInTheDocument()
    regRender.unmount()

    const cartRender = renderRoute('/', guestFetch)
    const cartLinks = await screen.findAllByRole('link', { name: /shopping cart/i })
    expect(cartLinks[0]).toHaveAttribute('href', '/login?next=%2Fcart')
    await user.click(cartLinks[0])
    expect(await screen.findByText(/sign in to continue shopping/i, {}, { timeout: 5000 })).toBeInTheDocument()
    cartRender.unmount()

    const sellerRender = renderRoute('/', guestFetch)
    const sellerLinks = await screen.findAllByRole('link', { name: /seller/i })
    expect(sellerLinks[0]).toHaveAttribute('href', '/seller/register')
    await user.click(sellerLinks[0])
    expect(await screen.findByRole('heading', { name: /register your business on green hour energy/i }, { timeout: 5000 })).toBeInTheDocument()
    sellerRender.unmount()
  })

  it('routes Search Bar to login redirect for guests and to /products?q=... for authenticated buyers', async () => {
    const user = userEvent.setup()

    const guestRender = renderRoute('/', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })

    const guestSearchInput = await screen.findAllByPlaceholderText(/search products/i)
    await user.type(guestSearchInput[0], 'solar panel{enter}')
    expect(await screen.findByText(/sign in to continue shopping/i, {}, { timeout: 5000 })).toBeInTheDocument()
    guestRender.unmount()

    const requestedUrls = []
    renderRoute('/', (url) => {
      requestedUrls.push(url)
      if (url.endsWith('/api/v1/auth/me')) return buyerAuthMe()
      if (url.endsWith('/api/v1/cart')) {
        return jsonResponse(200, {
          success: true,
          data: { sellerGroups: [], summary: { totalQuantity: 3, totalLines: 1 } },
        })
      }
      if (url.endsWith('/api/v1/catalog/categories')) {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url.endsWith('/api/v1/catalog/brands')) {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url.includes('/api/v1/catalog/products')) {
        return jsonResponse(200, {
          success: true,
          data: { items: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 } },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await screen.findByText('Aarav', {}, { timeout: 5000 })
    const buyerSearchInputs = await screen.findAllByPlaceholderText(/search products/i)
    await user.type(buyerSearchInputs[0], 'inverter{enter}')
    await waitFor(
      () => expect(requestedUrls.some((u) => u.includes('/api/v1/catalog/products') && u.includes('q=inverter'))).toBe(true),
      { timeout: 5000 },
    )
    expect(await screen.findByRole('heading', { name: /renewable energy marketplace/i }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('connects Cart with live badge for buyers and Seller to /seller/dashboard for sellers', async () => {
    const user = userEvent.setup()

    const buyerRender = renderRoute('/', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return buyerAuthMe()
      if (url.endsWith('/api/v1/cart')) {
        return jsonResponse(200, {
          success: true,
          data: { sellerGroups: [], summary: { totalQuantity: 2, totalLines: 1, subtotalPaise: 1000, shippingPaise: 0, indicativeTotalPaise: 1000 } },
        })
      }
      return jsonResponse(404, { success: false })
    })

    const cartLinks = await screen.findAllByRole('link', { name: /shopping cart \(2 items\)/i }, { timeout: 5000 })
    expect(cartLinks[0]).toHaveAttribute('href', '/cart')
    await user.click(cartLinks[0])
    expect(await screen.findByRole('heading', { level: 1, name: /your shopping cart/i }, { timeout: 5000 })).toBeInTheDocument()
    buyerRender.unmount()

    renderRoute('/', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return sellerAuthMe()
      if (url.includes('/api/v1/seller/')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [],
            orders: [],
            metrics: {},
            profile: { storeName: 'SunVolt Energy', verificationStatus: 'approved' },
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    const sellerLinks = await screen.findAllByRole('link', { name: /open seller dashboard/i }, { timeout: 5000 })
    expect(sellerLinks[0]).toHaveAttribute('href', '/seller/dashboard')
    await user.click(sellerLinks[0])
    expect(await screen.findByRole('heading', { level: 1 }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('toggles landing page theme locally on .green-hour-app without mutating documentElement', async () => {
    const user = userEvent.setup()
    renderRoute('/', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })

    const appEl = document.querySelector('.green-hour-app')
    expect(appEl).not.toBeNull()
    const initialTheme = appEl.getAttribute('data-theme')

    const toggleButtons = await screen.findAllByRole('button', { name: /toggle dark mode/i })
    await user.click(toggleButtons[0])

    expect(appEl.getAttribute('data-theme')).toBe(initialTheme === 'dark' ? 'light' : 'dark')
    expect(document.documentElement.getAttribute('data-theme')).toBeNull()
  })
})
