import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as catalogApi from '@/api/catalog.js'
import * as cartApi from '@/api/cart.js'
import * as wishlistApi from '@/api/wishlist.js'
import * as buyerApi from '@/api/buyer.js'
import Navbar from '@/components/landing/Navbar.jsx'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'
import { AuthContext } from '@/context/AuthContext.jsx'
import { LandingThemeProvider } from '@/context/LandingThemeContext.jsx'
import { ComparisonProvider } from '@/features/comparison/ComparisonProvider.jsx'
import { CatalogPage } from '@/pages/public/CatalogPage.jsx'

function renderWithProviders(ui, { initialEntries = ['/products'], authValue = null } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const auth = authValue || {
    isAuthenticated: false,
    role: null,
    user: null,
    isBootstrapping: false,
    logout: vi.fn(),
  }

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthContext.Provider value={auth}>
          <LandingThemeProvider>
            <ComparisonProvider>{ui}</ComparisonProvider>
          </LandingThemeProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Phase 2 Header Simplification & Seller CTA Visibility', () => {
  beforeEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.spyOn(catalogApi, 'fetchCatalogCategories').mockResolvedValue({
      items: [{ id: 1, slug: 'solar-panels', name: 'Solar Panels' }],
    })
    vi.spyOn(catalogApi, 'fetchCatalogBrands').mockResolvedValue({ items: [] })
    vi.spyOn(catalogApi, 'fetchCatalogProducts').mockResolvedValue({
      items: [
        {
          id: 1,
          slug: 'solar-panel-1',
          categorySlug: 'solar-panels',
          categoryName: 'Solar Panels',
          title: 'Vikram 550W Solar Panel',
          pricePaise: 1500000,
          availableQty: 5,
          isVisible: true,
          isPurchasable: true,
          availability: { kind: 'in_stock', label: '5 available' },
        },
      ],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    })
    vi.spyOn(cartApi, 'fetchCart').mockResolvedValue({ items: [], summary: { totalQuantity: 0 } })
    vi.spyOn(wishlistApi, 'fetchBuyerWishlist').mockResolvedValue({ items: [], productIds: [] })
    vi.spyOn(buyerApi, 'fetchBuyerNotifications').mockResolvedValue({ items: [], unreadCount: 0 })
  })

  it('guest sees Become a seller on landing Navbar only, not while bootstrapping, and sees no seller button in SiteHeader bar', () => {
    // Bootstrapping: guest CTA must not flash
    renderWithProviders(<Navbar />, {
      initialEntries: ['/'],
      authValue: { isAuthenticated: false, role: null, user: null, isBootstrapping: true, logout: vi.fn() },
    })
    expect(screen.queryByRole('link', { name: /Become a seller/i })).toBeNull()
    cleanup()

    // Guest on landing Navbar: sees Become a seller
    renderWithProviders(<Navbar />, { initialEntries: ['/'] })
    expect(screen.getAllByRole('link', { name: /Become a seller/i }).length).toBeGreaterThanOrEqual(1)
    cleanup()

    // Guest on marketplace SiteHeader + SiteFooter: no seller CTA in desktop bar, Browse All Products in Categories, links in drawer & footer
    renderWithProviders(
      <>
        <SiteHeader />
        <SiteFooter />
      </>,
      { initialEntries: ['/products'] },
    )
    const banner = screen.getByRole('banner')
    expect(within(banner).queryByRole('link', { name: /Become a seller/i })).toBeNull()
    expect(within(banner).queryByRole('link', { name: /Seller portal/i })).toBeNull()
    const desktopNav = within(banner).getByRole('navigation', { name: 'Main navigation' })
    expect(within(desktopNav).queryByRole('link', { name: 'Home' })).toBeNull()
    expect(within(desktopNav).queryByRole('link', { name: 'Marketplace' })).toBeNull()
    expect(within(desktopNav).queryByRole('link', { name: 'News' })).toBeNull()
    expect(within(desktopNav).queryByRole('link', { name: 'Blog' })).toBeNull()
    expect(within(desktopNav).getByRole('link', { name: 'Subsidies' })).toBeTruthy()

    // Categories dropdown has Browse All Products first
    fireEvent.click(within(desktopNav).getByRole('button', { name: /Categories/i }))
    const menuItems = within(screen.getByRole('menu', { name: 'Product categories' })).getAllByRole('menuitem')
    expect(menuItems[0].textContent).toContain('Browse All Products')
    expect(menuItems[0]).toHaveAttribute('href', '/products')

    // Mobile drawer includes Home, Marketplace, News, Blog & Sell on Green Hour Energy
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    const drawer = screen.getByRole('dialog', { name: 'Mobile navigation' })
    expect(within(drawer).getByRole('link', { name: 'Home' })).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: 'Marketplace' })).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: 'News' })).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: 'Blog' })).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: /Sell on Green Hour Energy/i })).toHaveAttribute('href', '/seller/register')

    // Footer keeps Become a Seller link
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Become a Seller' })).toHaveAttribute('href', '/seller/register')
  })

  it('buyer sees no filled seller CTA on either header and sees Sell on Green Hour Energy in the account menu', () => {
    const buyerAuth = {
      isAuthenticated: true,
      role: 'buyer',
      user: { id: 10, fullName: 'Aarav Buyer' },
      isBootstrapping: false,
      logout: vi.fn(),
    }

    renderWithProviders(<Navbar />, { initialEntries: ['/'], authValue: buyerAuth })
    expect(screen.queryByRole('link', { name: /Become a seller/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Seller portal/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Aarav/i }))
    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Sell on Green Hour Energy/i })).toHaveAttribute(
      'href',
      '/seller/register',
    )
    cleanup()

    renderWithProviders(<SiteHeader />, { initialEntries: ['/products'], authValue: buyerAuth })
    expect(screen.queryByRole('link', { name: /Become a seller/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Seller portal/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Aarav/i }))
    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Sell on Green Hour Energy/i })).toHaveAttribute(
      'href',
      '/seller/register',
    )
  })

  it('seller sees Seller portal (without duplicate Dashboard link) and admin sees Dashboard with no seller link', () => {
    const sellerAuth = {
      isAuthenticated: true,
      role: 'seller',
      user: { id: 20, fullName: 'Solar Store' },
      isBootstrapping: false,
      logout: vi.fn(),
    }

    renderWithProviders(<Navbar />, { initialEntries: ['/'], authValue: sellerAuth })
    expect(screen.getAllByRole('link', { name: /Seller portal|Open seller dashboard/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByRole('link', { name: /Become a seller/i })).toBeNull()
    cleanup()

    renderWithProviders(<SiteHeader />, { initialEntries: ['/products'], authValue: sellerAuth })
    const sellerLink = screen.getByRole('link', { name: /Open seller portal/i })
    expect(sellerLink).toHaveAttribute('href', '/seller/dashboard')
    expect(sellerLink.className).not.toContain('button-amber')
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull()
    cleanup()

    const adminAuth = {
      isAuthenticated: true,
      role: 'admin',
      user: { id: 1, fullName: 'Admin' },
      isBootstrapping: false,
      logout: vi.fn(),
    }
    renderWithProviders(<SiteHeader />, { initialEntries: ['/products'], authValue: adminAuth })
    expect(screen.getByRole('link', { name: /Open your dashboard/i })).toHaveAttribute('href', '/admin/dashboard')
    expect(screen.queryByRole('link', { name: /Seller portal/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Become a seller/i })).toBeNull()
  })

  it('CatalogPage title card has no duplicate search box and header search filters /products while preserving filters and resetting page', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/products" element={<CatalogPage />} />
      </Routes>,
      { initialEntries: ['/products?sort=price_asc&page=2'] },
    )

    // Title card must not contain a search form; only the header search exists on desktop
    expect(screen.getAllByRole('search')).toHaveLength(1)
    const searchInput = screen.getByRole('searchbox', { name: 'Search the Green Hour Energy marketplace' })
    fireEvent.change(searchInput, { target: { value: 'Vikram' } })
    fireEvent.submit(searchInput.closest('form'))

    await waitFor(() => {
      expect(catalogApi.fetchCatalogProducts).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'Vikram', sort: 'price_asc', page: 1 }),
      )
    })
  })
})
