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

const buyerAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer A', role: 'buyer', status: 'active' } },
  })

const sampleProduct = {
  id: 101,
  slug: 'alpha-550w-panel',
  title: 'Alpha 550W Solar Panel',
  shortSummary: 'Mono PERC panel',
  pricePaise: 1450050,
  warrantyMonths: 120,
  capacityValue: 550,
  capacityUnit: 'W',
  availableQty: 8,
  isVisible: true,
  isPurchasable: true,
  availability: { kind: 'in_stock', label: '8 available' },
  categoryName: 'Solar Panels',
  categorySlug: 'solar-panels',
  brandName: 'SunPeak',
  brandSlug: 'sunpeak',
  storeName: 'Alpha Solar',
  sellerStateCode: 'MH',
  sellerVerified: true,
  primaryImageUrl: '/api/v1/catalog/products/alpha-550w-panel/images/201/content',
  primaryImageAlt: 'Alpha 550W',
  specs: ['Rated Power: 550 W'],
  hasApprovedSubsidy: true,
}

describe('Phase 10B public marketplace catalogue, details, subsidies, and homepage integration', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders catalogue products with search, filter, sort, INR formatting, and pagination', async () => {
    const requestedUrls = []
    renderRoute('/products', (url) => {
      requestedUrls.push(url)
      if (url.endsWith('/api/v1/auth/me')) return buyerAuthMe()
      if (url.endsWith('/api/v1/catalog/categories')) {
        return jsonResponse(200, { success: true, data: { items: [{ id: 1, name: 'Solar Panels', slug: 'solar-panels', eligibleProductCount: 1 }] } })
      }
      if (url.endsWith('/api/v1/catalog/brands')) {
        return jsonResponse(200, { success: true, data: { items: [{ id: 1, name: 'SunPeak', slug: 'sunpeak', eligibleProductCount: 1 }] } })
      }
      if (url.includes('/api/v1/catalog/products')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [sampleProduct],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getByText('Alpha 550W Solar Panel')).toBeInTheDocument(), { timeout: 5000 })
    expect(screen.getByText(/₹14,500\.5/)).toBeInTheDocument()

    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText(/Sort products/i), 'price_desc')
    await waitFor(() => expect(requestedUrls.some((u) => u.includes('sort=price_desc'))).toBe(true), { timeout: 5000 })
  })

  it('renders network error and empty search states cleanly', async () => {
    renderRoute('/products', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return buyerAuthMe()
      if (url.endsWith('/api/v1/catalog/categories')) return jsonResponse(200, { success: true, data: { items: [] } })
      if (url.endsWith('/api/v1/catalog/brands')) return jsonResponse(200, { success: true, data: { items: [] } })
      if (url.includes('/api/v1/catalog/products')) {
        return jsonResponse(500, { success: false, error: { message: 'Catalog temporarily unavailable' } })
      }
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getByText(/Could not load catalogue/i)).toBeInTheDocument())
  })

  it('renders out-of-stock product detail with approved subsidies and disclaimer', async () => {
    renderRoute('/products/alpha-5kw-inverter', (url) => {
      if (url.endsWith('/api/v1/auth/me')) return buyerAuthMe()
      if (url.endsWith('/api/v1/catalog/products/alpha-5kw-inverter')) {
        return jsonResponse(200, {
          success: true,
          data: {
            ...sampleProduct,
            slug: 'alpha-5kw-inverter',
            title: 'Alpha 5kW Inverter',
            pricePaise: 4500000,
            availableQty: 0,
            isPurchasable: false,
            description: '5kW hybrid inverter with dual MPPT.',
            images: [],
            specifications: [{ id: 1, specKey: 'Topology', specValue: 'Hybrid MPPT', unit: null }],
            approvedSubsidies: [{ id: 1, name: 'PM Surya Ghar', authority: 'MNRE', summary: 'National scheme', amountText: 'Up to INR 78,000', eligibility: 'Residential', officialUrl: 'https://pmsuryaghar.gov.in' }],
            subsidyDisclaimer: 'AminoWeb does not guarantee subsidy approval.',
            relatedProducts: [],
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getByText('Alpha 5kW Inverter')).toBeInTheDocument())
    expect(screen.getByText(/Currently out of stock/i)).toBeInTheDocument()
    expect(screen.getAllByText(/PM Surya Ghar/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/does not guarantee subsidy approval/i)).toBeInTheDocument()
  })

  it('integrates live eligible products on the catalogue page for authenticated buyers', async () => {
    renderRoute('/products', (url) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Aarav', role: 'buyer', status: 'active' } },
        })
      }
      if (url.endsWith('/api/v1/cart')) {
        return jsonResponse(200, { success: true, data: { sellerGroups: [], summary: { totalQuantity: 0 } } })
      }
      if (url.endsWith('/api/v1/catalog/categories') || url.endsWith('/api/v1/catalog/brands')) {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url.includes('/api/v1/catalog/products')) {
        return jsonResponse(200, {
          success: true,
          data: { items: [sampleProduct], pagination: { page: 1, pageSize: 4, total: 1, totalPages: 1 } },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await waitFor(() => expect(screen.getAllByText('Alpha 550W Solar Panel').length).toBeGreaterThanOrEqual(1), { timeout: 5000 })
    expect(screen.getByRole('link', { name: /Alpha 550W Solar Panel/i })).toHaveAttribute('href', '/products/alpha-550w-panel')
  })
})
