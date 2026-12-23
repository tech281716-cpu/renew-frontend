import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { sanitizeSafeRedirectPath } from '@/features/auth/redirectSafety.js'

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

const sampleProduct = {
  id: 101,
  slug: 'demo-vikram-550w-mono-perc-panel',
  title: '[Demo] Vikram 550W Mono PERC Solar Panel',
  pricePaise: 1480000,
  warrantyMonths: 300,
  capacityValue: 550,
  capacityUnit: 'W',
  availableQty: 12,
  isVisible: true,
  isPurchasable: true,
  availability: { kind: 'in_stock', label: '12 available' },
  categoryName: 'Solar Panels',
  categorySlug: 'solar-panels',
  brandName: 'Vikram Solar Demo',
  storeName: 'Solaris Renewables Demo',
  sellerStateCode: 'MH',
  sellerVerified: true,
  specs: ['Mono PERC Half-Cut'],
  images: [],
  specifications: [{ id: 1, specKey: 'Cell Technology', specValue: 'Mono PERC', unit: null }],
  approvedSubsidies: [],
  relatedProducts: [],
}

describe('Customer storefront authentication navigation flow', () => {
  beforeAll(async () => {
    await Promise.all([
      import('@/pages/auth/BuyerLoginPage.jsx'),
      import('@/pages/public/ProductDetailPage.jsx'),
      import('@/pages/public/CatalogPage.jsx'),
    ])
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('rejects unsafe external redirect URLs in sanitizeSafeRedirectPath', () => {
    expect(sanitizeSafeRedirectPath('https://evil.example/phish')).toBeNull()
    expect(sanitizeSafeRedirectPath('//evil.example/phish')).toBeNull()
    expect(sanitizeSafeRedirectPath('/\\evil.example')).toBeNull()
    expect(sanitizeSafeRedirectPath('/products/demo-vikram-550w-mono-perc-panel')).toBe('/products/demo-vikram-550w-mono-perc-panel')
    expect(sanitizeSafeRedirectPath('/products?category=solar-panels')).toBe('/products?category=solar-panels')
  })

  it('redirects guest accessing a product detail URL to /login and returns to product after sign-in', async () => {
    const user = userEvent.setup()
    let authed = false

    renderRoute('/products/demo-vikram-550w-mono-perc-panel', async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return authed
          ? jsonResponse(200, { success: true, data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav', role: 'buyer', status: 'active' } } })
          : jsonResponse(401, { success: false })
      }
      if (url.endsWith('/api/v1/auth/login') && init.method === 'POST') {
        authed = true
        return jsonResponse(200, { success: true, data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav', role: 'buyer', status: 'active' } } })
      }
      if (url.includes('/api/v1/catalog/products/demo-vikram-550w-mono-perc-panel')) {
        return jsonResponse(200, { success: true, data: sampleProduct })
      }
      if (url.includes('/api/v1/catalog/products')) {
        return jsonResponse(200, { success: true, data: { items: [sampleProduct], pagination: { page: 1, pageSize: 30, total: 1, totalPages: 1 } } })
      }
      return jsonResponse(200, { success: true, data: { items: [] } })
    })

    expect(await screen.findByText(/sign in to continue shopping/i)).toBeInTheDocument()
    await user.type(screen.getByLabelText(/email address/i), 'buyer@example.com')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input[name="password"]' }), 'StrongPass#123')
    await user.click(screen.getByRole('button', { name: /sign in as customer/i }))

    await waitFor(() => expect(screen.getByRole('heading', { name: /vikram 550w mono perc solar panel/i })).toBeInTheDocument())
  })

  it('redirects guest clicking Cart on landing page or accessing a category route to /login with preserved destination', async () => {
    const user = userEvent.setup()
    renderRoute('/', async (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })

    const cartLinks = await screen.findAllByRole('link', { name: /shopping cart/i })
    expect(cartLinks[0]).toHaveAttribute('href', '/login?next=%2Fcart')
    await user.click(cartLinks[0])
    expect(await screen.findByText(/sign in to continue shopping/i)).toBeInTheDocument()

    cleanup()
    renderRoute('/category/solar-panels', async (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })
    expect(await screen.findByText(/sign in to continue shopping/i)).toBeInTheDocument()
  })

  it('redirects direct unauthenticated access to /products?category=batteries and blocks seller/admin roles', async () => {
    renderRoute('/products?category=batteries', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })
    expect(await screen.findByText(/sign in to continue shopping/i)).toBeInTheDocument()

    cleanup()
    renderRoute('/products', (url) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 2, email: 'seller@example.com', fullName: 'Seller', role: 'seller', status: 'active' } },
        })
      }
      return jsonResponse(404, { success: false })
    })
    expect(await screen.findByText(/access restricted for this role/i)).toBeInTheDocument()
  })

  it('preserves intended destination through customer registration to login', async () => {
    const user = userEvent.setup()
    renderRoute('/login?next=%2Fproducts%3Fcategory%3Dsolar-panels', async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      if (url.endsWith('/api/v1/auth/buyer/register') && init.method === 'POST') {
        return jsonResponse(201, { success: true, data: { user: { id: 10, role: 'buyer' } } })
      }
      return jsonResponse(404, { success: false })
    })

    const regLink = await screen.findByRole('link', { name: /create a customer account/i })
    expect(regLink).toHaveAttribute('href', '/register?next=%2Fproducts%3Fcategory%3Dsolar-panels')

    await user.click(regLink)
    await user.type(await screen.findByLabelText(/full name/i), 'New Customer')
    await user.type(screen.getByLabelText(/email address/i), 'newcust@example.com')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input[name="password"]' }), 'StrongPass#123')
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass#123')
    await user.click(screen.getByRole('button', { name: /create customer account/i }))

    expect(await screen.findByText(/customer account created/i)).toBeInTheDocument()
  })
})
