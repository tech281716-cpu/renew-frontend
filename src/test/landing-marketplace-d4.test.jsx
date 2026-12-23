import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DiscoverProductsSection,
  NewArrivalsSection,
  ShopByCategorySection,
  WhyShopSection,
} from '../components/landing/LandingMarketplaceSections.jsx'
import Navbar from '../components/landing/Navbar.jsx'
import { AuthContext } from '../context/AuthContext.jsx'
import { LandingThemeProvider } from '../context/LandingThemeContext.jsx'

function renderLandingWidget(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const authValue = {
    isAuthenticated: true,
    isLoading: false,
    role: 'buyer',
    user: { id: 2, fullName: 'Buyer A', email: 'buyer@example.com', role: 'buyer' },
    login: vi.fn(),
    logout: vi.fn(),
    refreshMe: vi.fn(),
  }
  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={authValue}>
        <LandingThemeProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </LandingThemeProvider>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('Phase D4 Dynamic Product Landing Page', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('replaces Our Projects with New Arrivals in Navbar', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { summary: { totalQuantity: 0 } } }), { status: 200 }),
    )
    renderLandingWidget(<Navbar />)
    expect(screen.getAllByRole('link', { name: /new arrivals/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByRole('link', { name: /our projects/i })).not.toBeInTheDocument()
  })

  it('renders ShopByCategorySection, NewArrivalsSection, DiscoverProductsSection, and WhyShopSection', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url)
      if (u.includes('/catalog/categories')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                { id: 1, name: 'Solar Panels', slug: 'solar-panels', eligibleProductCount: 5 },
              ],
            },
          }),
          { status: 200 },
        )
      }
      if (u.includes('/catalog/products')) {
        const hasExclude = u.includes('excludeIds=28')
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: hasExclude
                ? [
                    {
                      id: 29,
                      slug: 'inverter-5kw',
                      title: '5kW Hybrid Inverter',
                      pricePaise: 1620000,
                      storeName: 'VoltGrid',
                      availability: { kind: 'in_stock', label: 'In Stock' },
                    },
                  ]
                : [
                    {
                      id: 28,
                      slug: 'solar-550w',
                      title: '550W Solar Panel',
                      pricePaise: 1480000,
                      storeName: 'SunVolt',
                      availability: { kind: 'in_stock', label: 'In Stock' },
                    },
                  ],
              pagination: { page: 1, pageSize: 8, total: 1, totalPages: 1 },
            },
          }),
          { status: 200 },
        )
      }
      return new Response(JSON.stringify({ success: true, data: { productIds: [], summary: { totalQuantity: 0 } } }), { status: 200 })
    })

    renderLandingWidget(
      <>
        <ShopByCategorySection />
        <NewArrivalsSection />
        <DiscoverProductsSection />
        <WhyShopSection />
      </>,
    )

    expect(await screen.findByRole('heading', { name: /shop by category/i })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /new arrivals/i })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /discover our products/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /why shop with green hour energy/i })).toBeInTheDocument()
    expect(await screen.findByText(/550w solar panel/i)).toBeInTheDocument()
    expect(await screen.findByText(/5kw hybrid inverter/i)).toBeInTheDocument()
  })
})
