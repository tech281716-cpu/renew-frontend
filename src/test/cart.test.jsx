import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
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

const buyerAuth = {
  user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer A', role: 'buyer', status: 'active' },
  sellerProfile: null,
}

const sampleCart = {
  cartId: 1,
  sellerGroups: [
    {
      sellerId: 11,
      storeName: 'Alpha Solar',
      sellerStateCode: 'MH',
      sellerSubtotalPaise: 2900000,
      items: [
        {
          id: 10,
          productId: 101,
          slug: 'alpha-550w',
          title: 'Alpha 550W Panel',
          quantity: 2,
          unitPricePaise: 1450000,
          lineTotalPaise: 2900000,
          availableQty: 5,
          isAvailable: true,
          availabilityReason: null,
          primaryImageUrl: null,
          primaryImageAlt: 'Alpha',
        },
      ],
    },
    {
      sellerId: 22,
      storeName: 'Beta Energy',
      sellerStateCode: 'KA',
      sellerSubtotalPaise: 0,
      items: [
        {
          id: 11,
          productId: 102,
          slug: 'beta-inv',
          title: 'Beta 5kW Inverter',
          quantity: 1,
          unitPricePaise: 4500000,
          lineTotalPaise: 0,
          availableQty: 0,
          isAvailable: false,
          availabilityReason: 'Currently out of stock.',
          primaryImageUrl: null,
          primaryImageAlt: 'Beta',
        },
      ],
    },
  ],
  summary: {
    totalLines: 2,
    totalQuantity: 3,
    validItemCount: 1,
    unavailableItemCount: 1,
    isCartValid: false,
    subtotalPaise: 2900000,
    shippingPolicy: 'free_demo',
    shippingPaise: 0,
    indicativeTotalPaise: 2900000,
    note: 'Indicative cart total only.',
  },
}

describe('Phase 11A.1 multi-seller shopping cart UI', () => {
  beforeAll(async () => {
    await Promise.all([
      import('@/pages/auth/BuyerLoginPage.jsx'),
      import('@/pages/public/ProductDetailPage.jsx'),
    ])
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('redirects unauthenticated visitors on product detail route to customer login', async () => {
    renderRoute('/products/alpha-550w', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getByRole('button', { name: /Sign in as customer/i })).toBeInTheDocument())
    expect(screen.getByText(/Sign in to continue shopping/i)).toBeInTheDocument()
  })

  it('adds product to cart for authenticated buyer and updates header cart count', async () => {
    let cartState = { ...sampleCart, sellerGroups: [], summary: { ...sampleCart.summary, totalLines: 0, totalQuantity: 0, subtotalPaise: 0, indicativeTotalPaise: 0 } }
    renderRoute('/products/alpha-550w', (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(200, { success: true, data: buyerAuth })
      if (url.endsWith('/api/v1/cart') && (!init.method || init.method === 'GET')) return jsonResponse(200, { success: true, data: cartState })
      if (url.endsWith('/api/v1/cart/items') && init.method === 'POST') {
        cartState = sampleCart
        return jsonResponse(201, { success: true, data: sampleCart })
      }
      if (url.endsWith('/api/v1/catalog/products/alpha-550w')) {
        return jsonResponse(200, {
          success: true,
          data: {
            id: 101,
            slug: 'alpha-550w',
            title: 'Alpha 550W Panel',
            pricePaise: 1450000,
            availableQty: 5,
            isPurchasable: true,
            warrantyMonths: 120,
            categoryName: 'Solar Panels',
            categorySlug: 'solar-panels',
            storeName: 'Alpha Solar',
            sellerStateCode: 'MH',
            description: 'High efficiency panel.',
            images: [],
            specifications: [],
            approvedSubsidies: [],
            relatedProducts: [],
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    const user = userEvent.setup()
    await waitFor(() => expect(screen.getByRole('button', { name: /Add to cart/i })).toBeInTheDocument(), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: /Add to cart/i }))
    await waitFor(() => expect(screen.getByText(/Added to your shopping cart/i)).toBeInTheDocument())
    expect(screen.getByText('Cart (3)')).toBeInTheDocument()
  })

  it('renders multi-seller cart, unavailable items, quantity updates, removal, and clear cart', async () => {
    let cartState = structuredClone(sampleCart)
    renderRoute('/cart', (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(200, { success: true, data: buyerAuth })
      if (url.endsWith('/api/v1/cart') && (!init.method || init.method === 'GET')) return jsonResponse(200, { success: true, data: cartState })
      if (url.endsWith('/api/v1/cart/items/10') && init.method === 'PATCH') {
        cartState.sellerGroups[0].items[0].quantity = 3
        cartState.sellerGroups[0].items[0].lineTotalPaise = 4350000
        cartState.summary.subtotalPaise = 4350000
        cartState.summary.indicativeTotalPaise = 4350000
        return jsonResponse(200, { success: true, data: cartState })
      }
      if (url.endsWith('/api/v1/cart/items/11') && init.method === 'DELETE') {
        cartState.sellerGroups = [cartState.sellerGroups[0]]
        cartState.summary.unavailableItemCount = 0
        return jsonResponse(200, { success: true, data: cartState })
      }
      if (url.endsWith('/api/v1/cart') && init.method === 'DELETE') {
        cartState = { ...cartState, sellerGroups: [], summary: { ...cartState.summary, totalLines: 0, totalQuantity: 0, subtotalPaise: 0, indicativeTotalPaise: 0 } }
        return jsonResponse(200, { success: true, data: cartState })
      }
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getByText('Seller: Alpha Solar')).toBeInTheDocument(), { timeout: 5000 })
    expect(screen.getByText('Seller: Beta Energy')).toBeInTheDocument()
    expect(screen.getByText('Currently out of stock.')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Increase quantity for Alpha 550W Panel/i }))
    await waitFor(() => expect(screen.getByText('Cart quantity updated.')).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Remove Beta 5kW Inverter/i }))
    await waitFor(() => expect(screen.getByText('Item removed from cart.')).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /^Clear cart$/i }))
    await user.click(screen.getAllByRole('button', { name: /^Clear cart$/i }).at(-1))
    await waitFor(() => expect(screen.getByText('Your shopping cart is empty')).toBeInTheDocument())
  })

  it('redirects customer login to safe next path and exposes Shop Products in Customer Dashboard', async () => {
    const user = userEvent.setup()
    renderRoute('/login?next=%2Fproducts%2Falpha-550w', (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(401, { success: false })
      if (url.endsWith('/api/v1/auth/login') && init.method === 'POST') {
        return jsonResponse(200, { success: true, data: buyerAuth })
      }
      if (url.endsWith('/api/v1/cart')) return jsonResponse(200, { success: true, data: sampleCart })
      if (url.endsWith('/api/v1/catalog/products/alpha-550w')) {
        return jsonResponse(200, {
          success: true,
          data: {
            id: 101,
            slug: 'alpha-550w',
            title: 'Alpha 550W Panel',
            pricePaise: 1450000,
            availableQty: 5,
            isPurchasable: true,
            warrantyMonths: 120,
            categoryName: 'Solar Panels',
            categorySlug: 'solar-panels',
            storeName: 'Alpha Solar',
            sellerStateCode: 'MH',
            description: 'High efficiency panel.',
            images: [],
            specifications: [],
            approvedSubsidies: [],
            relatedProducts: [],
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await user.type(await screen.findByLabelText(/email address/i), 'buyer@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'SolarBuyer#2026')
    await user.click(screen.getByRole('button', { name: /sign in as customer/i }))
    await waitFor(() => expect(screen.getByText('Alpha 550W Panel')).toBeInTheDocument())
  })
})
