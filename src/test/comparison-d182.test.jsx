import fs from 'node:fs'
import path from 'node:path'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    window.matchMedia = () => ({
      matches: false,
      media: '',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })
  }
})
import * as cartApi from '@/api/cart.js'
import * as catalogApi from '@/api/catalog.js'
import * as reviewsApi from '@/api/reviews.js'
import * as wishlistApi from '@/api/wishlist.js'
import { AppProviders } from '@/app/providers.jsx'
import { ComparisonTray } from '@/components/comparison/ComparisonTray.jsx'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { AuthContext } from '@/context/AuthContext.jsx'
import { COMPARE_STORAGE_KEY } from '@/features/comparison/comparison.constants.js'
import { ComparisonProvider } from '@/features/comparison/ComparisonProvider.jsx'
import { ComparePage } from '@/pages/public/ComparePage.jsx'
import { ProductDetailPage } from '@/pages/public/ProductDetailPage.jsx'

function makeProduct(id, overrides = {}) {
  return {
    id,
    slug: `solar-panel-${id}`,
    categorySlug: 'solar-panels',
    categoryName: 'Solar Panels',
    title: `Solar Panel ${id}`,
    pricePaise: 1500000 + id * 10000,
    warrantyMonths: 24,
    capacityValue: 550,
    capacityUnit: 'W',
    availableQty: 5,
    isVisible: true,
    isPurchasable: true,
    availability: { kind: 'in_stock', label: '5 available' },
    primaryImageUrl: `/img/${id}.webp`,
    specs: ['Monocrystalline'],
    specifications: [{ id: 1, specKey: 'Efficiency', specValue: '21.5', unit: '%' }],
    ...overrides,
  }
}

function renderMarketplaceApp({ initialEntries = ['/products'], authValue = null } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const defaultAuth = authValue || {
    isAuthenticated: false,
    role: null,
    user: null,
    isBootstrapping: false,
  }

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthContext.Provider value={defaultAuth}>
          <ComparisonProvider>
            <Routes>
              <Route
                path="/products"
                element={
                  <div>
                    <ProductCard product={makeProduct(1)} variant="default" />
                    <ProductCard product={makeProduct(2)} variant="compact" />
                    <ProductCard product={makeProduct(3, { availableQty: 0, isPurchasable: false, availability: { kind: 'out_of_stock', label: 'Out of stock' } })} />
                    <ProductCard product={makeProduct(4)} />
                    <ProductCard product={makeProduct(5)} />
                    <ProductCard product={makeProduct(99, { categorySlug: 'inverters', categoryName: 'Inverters' })} />
                  </div>
                }
              />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/checkout" element={<div>Checkout Page</div>} />
              <Route path="/account" element={<div>Buyer Dashboard</div>} />
              <Route path="/products/:slug" element={<div>PDP Navigated</div>} />
            </Routes>
            <ComparisonTray />
          </ComparisonProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Phase D18.2 product comparison controls & floating tray', () => {
  beforeEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      const id = Number(slug.replace('solar-panel-', '')) || 1
      return makeProduct(id, { slug })
    })
  })

  it('1-15. renders compare toggles on default/compact/out-of-stock cards, updates tray without navigation, enforces max 4 & category lock, and supports removal/clear', async () => {
    renderMarketplaceApp()

    const toggles = screen.getAllByRole('checkbox')
    expect(toggles).toHaveLength(6)

    // 1st selection (default card) -> no navigation to PDP, tray appears with Compare now (1) disabled
    fireEvent.click(toggles[0])
    expect(screen.queryByText('PDP Navigated')).toBeNull()
    expect(screen.getByLabelText('Product comparison tray')).toBeTruthy()
    expect(screen.getByText('Compare (1/4)')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Compare now (1)' }).disabled).toBe(true)

    // 2nd selection (compact card) -> enables Compare now (2)
    fireEvent.click(toggles[1])
    expect(screen.getAllByRole('link', { name: 'Compare now (2)' }).length).toBeGreaterThanOrEqual(1)

    // Different category rejection shows feedback without replacing selection
    fireEvent.click(toggles[5])
    expect(screen.getByText('Choose products from the same category to compare.')).toBeTruthy()
    expect(screen.getByText('Compare (2/4)')).toBeTruthy()

    // Out-of-stock 3rd & 4th selections succeed; 5th rejected
    fireEvent.click(toggles[2])
    fireEvent.click(toggles[3])
    expect(screen.getByText('Compare (4/4)')).toBeTruthy()
    fireEvent.click(toggles[4])
    expect(screen.getByText('You can compare up to 4 products.')).toBeTruthy()

    // Individual removal & Clear all
    const removeBtns = screen.getAllByRole('button', { name: /Remove Solar Panel/i })
    fireEvent.click(removeBtns[0])
    expect(screen.getByText('Compare (3/4)')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear all compared products' }))
    expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
  })

  it('16, 23-25. supports minimize/expand, mobile bottom sheet with Escape & scroll lock, and interim /compare navigation', async () => {
    window.localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify([
        { id: 1, slug: 'solar-panel-1', categorySlug: 'solar-panels' },
        { id: 2, slug: 'solar-panel-2', categorySlug: 'solar-panels' },
      ]),
    )

    renderMarketplaceApp()

    // Minimize & expand
    fireEvent.click(screen.getByRole('button', { name: 'Minimize comparison tray' }))
    expect(screen.getByRole('button', { name: /Compare products \(2\)/i })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Compare products \(2\)/i }))
    expect(screen.getByText('Compare (2/4)')).toBeTruthy()

    // Mobile sheet expand, body scroll lock, and Escape dismissal
    const mobileExpand = screen.getByRole('button', { name: /Compare \(2\)/i })
    fireEvent.click(mobileExpand)
    expect(screen.getByRole('dialog', { name: 'Selected products for comparison' })).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Selected products for comparison' })).toBeNull()
    expect(document.body.style.overflow).toBe('')

    // Navigate to /compare interim view
    fireEvent.click(screen.getAllByRole('link', { name: 'Compare now (2)' })[0])
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Compare Products' })).toBeTruthy()
      expect(screen.getByText('Efficiency')).toBeTruthy()
    })
  })

  it('26 & fetch-scope. hides tray and performs zero comparison API fetches on /checkout and /account', () => {
    window.localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify([
        { id: 1, slug: 'solar-panel-1', categorySlug: 'solar-panels' },
        { id: 2, slug: 'solar-panel-2', categorySlug: 'solar-panels' },
      ]),
    )

    const checkoutView = renderMarketplaceApp({ initialEntries: ['/checkout'] })
    expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
    expect(catalogApi.fetchCatalogProductBySlug).not.toHaveBeenCalled()
    checkoutView.unmount()

    renderMarketplaceApp({ initialEntries: ['/account'] })
    expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
    expect(catalogApi.fetchCatalogProductBySlug).not.toHaveBeenCalled()
  })

  it('4 & 17. selects from ProductDetailPage and synchronizes selection across routes', async () => {
    vi.spyOn(reviewsApi, 'fetchProductReviews').mockResolvedValue({
      items: [],
      summary: { averageRating: 0, totalReviews: 0 },
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/products/solar-panel-1']}>
          <AuthContext.Provider
            value={{ isAuthenticated: false, role: null, user: null, isBootstrapping: false }}
          >
            <ComparisonProvider>
              <Routes>
                <Route path="/products/:slug" element={<ProductDetailPage />} />
                <Route
                  path="/category/:slug"
                  element={<ProductCard product={makeProduct(1)} variant="default" />}
                />
              </Routes>
              <ComparisonTray />
            </ComparisonProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const pdpCompareToggle = await screen.findByRole('checkbox', { name: 'Compare Solar Panel 1' })
    fireEvent.click(pdpCompareToggle)
    expect(pdpCompareToggle.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Compare (1/4)')).toBeTruthy()

    // Navigate via tray empty slot link (+ Add product -> /category/solar-panels)
    fireEvent.click(screen.getAllByRole('link', { name: /Add product/i })[0])
    const cardToggle = await screen.findByRole('checkbox', { name: 'Remove Solar Panel 1 from comparison' })
    expect(cardToggle.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Compare (1/4)')).toBeTruthy()
  })

  it('6 & 7. keeps wishlist and cart actions independent of comparison selection', async () => {
    const addCartSpy = vi.spyOn(cartApi, 'addCartItem').mockResolvedValue({ items: [] })
    const addWishlistSpy = vi.spyOn(wishlistApi, 'addProductToWishlist').mockResolvedValue({ items: [] })
    vi.spyOn(wishlistApi, 'fetchBuyerWishlist').mockResolvedValue([])

    renderMarketplaceApp({
      authValue: { isAuthenticated: true, role: 'buyer', user: { id: 7, name: 'Buyer' }, isBootstrapping: false },
    })

    const compareBtn = screen.getByRole('checkbox', { name: 'Compare Solar Panel 1' })
    fireEvent.click(compareBtn)
    expect(compareBtn.getAttribute('aria-checked')).toBe('true')
    expect(addCartSpy).not.toHaveBeenCalled()
    expect(addWishlistSpy).not.toHaveBeenCalled()
    expect(screen.getByText('Compare (1/4)')).toBeTruthy()

    // Clicking wishlist and cart on the same card does not remove or alter comparison selection
    const wishlistBtn = screen.getByRole('button', { name: 'Save Solar Panel 1 to wishlist' })
    fireEvent.click(wishlistBtn)
    await waitFor(() => expect(addWishlistSpy).toHaveBeenCalledTimes(1))

    const addToCartBtn = screen.getAllByRole('button', { name: /Add Solar Panel 1 to cart/i })[0]
    fireEvent.click(addToCartBtn)
    await waitFor(() => expect(addCartSpy).toHaveBeenCalledTimes(1))

    expect(screen.getByText('Compare (1/4)')).toBeTruthy()
  })

  it('18, 19 & 20. restores selections after browser refresh, hydrates fresh details, and allows out-of-stock comparison', async () => {
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'solar-panel-1') {
        return makeProduct(1, { slug, title: 'Solar Panel 1 Fresh', pricePaise: 1850000 })
      }
      return makeProduct(3, {
        slug,
        availableQty: 0,
        isPurchasable: false,
        availability: { kind: 'out_of_stock', label: 'Out of stock' },
      })
    })

    const firstMount = renderMarketplaceApp()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Compare Solar Panel 1' }))
    const oosToggle = screen.getByRole('checkbox', { name: 'Compare Solar Panel 3' })
    expect(oosToggle.disabled).toBe(false)
    fireEvent.click(oosToggle)
    expect(screen.getByText('Compare (2/4)')).toBeTruthy()
    firstMount.unmount()

    // Simulate browser refresh with fresh QueryClient and Provider
    renderMarketplaceApp()
    expect(screen.getByRole('checkbox', { name: 'Remove Solar Panel 1 from comparison' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('checkbox', { name: 'Remove Solar Panel 3 from comparison' }).getAttribute('aria-checked')).toBe('true')

    await waitFor(() => {
      expect(screen.getByText('Solar Panel 1 Fresh')).toBeTruthy()
      expect(screen.getByText(/18,500/)).toBeTruthy()
    })
  })

  it('21 & 22. preserves selection with Retry on 500 error and auto-removes 404 deleted products', async () => {
    window.localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify([
        { id: 1, slug: 'solar-panel-1', categorySlug: 'solar-panels' },
        { id: 2, slug: 'solar-panel-2', categorySlug: 'solar-panels' },
        { id: 404, slug: 'solar-panel-deleted', categorySlug: 'solar-panels' },
      ]),
    )

    let failPanel2 = true
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'solar-panel-deleted') {
        const err = new Error('Not found')
        err.status = 404
        throw err
      }
      if (slug === 'solar-panel-2' && failPanel2) {
        const err = new Error('Server error')
        err.status = 500
        throw err
      }
      const id = Number(slug.replace('solar-panel-', '')) || 1
      return makeProduct(id, { slug })
    })

    renderMarketplaceApp()

    // 404 deleted item removed; 500 temporary error item kept with Retry button
    await waitFor(
      () => {
        expect(screen.getByText('Compare (2/4)')).toBeTruthy()
        expect(screen.getByRole('button', { name: /Unable to refresh · Retry/i })).toBeTruthy()
      },
      { timeout: 2500 },
    )
    const storedIds = JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY)).map((r) => r.id)
    expect(storedIds).toEqual([1, 2])

    // Retry succeeds and hydrates Solar Panel 2 inside the tray
    failPanel2 = false
    fireEvent.click(screen.getByRole('button', { name: /Unable to refresh · Retry/i }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Unable to refresh · Retry/i })).toBeNull()
      expect(within(screen.getByLabelText('Product comparison tray')).getByText('Solar Panel 2')).toBeTruthy()
    })
  })

  it('23 & 24. restores focus to mobile trigger on Escape and supports keyboard Enter/Space toggle', async () => {
    const user = userEvent.setup()
    renderMarketplaceApp()

    const toggle = screen.getByRole('checkbox', { name: 'Compare Solar Panel 1' })
    toggle.focus()
    await user.keyboard('{Enter}')
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    await user.keyboard(' ')
    expect(toggle.getAttribute('aria-checked')).toBe('false')

    // Select 2 items and verify mobile sheet Escape restores focus to trigger
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Compare Solar Panel 2' }))
    const mobileExpand = screen.getByRole('button', { name: /Compare \(2\)/i })
    mobileExpand.focus()
    fireEvent.click(mobileExpand)
    expect(screen.getByRole('dialog', { name: 'Selected products for comparison' })).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Selected products for comparison' })).toBeNull()
    expect(document.activeElement).toBe(mobileExpand)
  })

  it('renders CompareToggle on ProductCard when mounted inside real AppProviders', () => {
    window.history.pushState({}, '', '/products')
    render(
      <AppProviders>
        <ProductCard product={makeProduct(1)} variant="default" />
      </AppProviders>,
    )
    expect(screen.getByRole('checkbox', { name: 'Compare Solar Panel 1' })).toBeTruthy()
  })

  it('D18.4.2: excludes comparison controls, tray, and fetches on / and /cart while preserving localStorage and restoring on /products, /category/:slug, /products/:slug', async () => {
    const seeded = [
      { id: 1, slug: 'solar-panel-1', categorySlug: 'solar-panels' },
      { id: 2, slug: 'solar-panel-2', categorySlug: 'solar-panels' },
    ]
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(seeded))

    function RouteSwitcher() {
      const navigate = useNavigate()
      return (
        <div>
          <button type="button" onClick={() => navigate('/products')}>Go to products</button>
          <button type="button" onClick={() => navigate('/category/solar-panels')}>Go to category</button>
          <button type="button" onClick={() => navigate('/products/solar-panel-1')}>Go to pdp</button>
          <button type="button" onClick={() => navigate('/cart')}>Go to cart</button>
        </div>
      )
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/']}>
          <AuthContext.Provider value={{ isAuthenticated: false, role: null, user: null, isBootstrapping: false }}>
            <ComparisonProvider>
              <RouteSwitcher />
              <Routes>
                <Route path="/" element={<ProductCard product={makeProduct(1)} variant="default" />} />
                <Route path="/products" element={<ProductCard product={makeProduct(1)} variant="default" />} />
                <Route path="/category/:slug" element={<ProductCard product={makeProduct(1)} variant="default" />} />
                <Route path="/products/:slug" element={<ProductCard product={makeProduct(2)} variant="compact" />} />
                <Route path="/cart" element={<ProductCard product={makeProduct(2)} variant="compact" />} />
              </Routes>
              <ComparisonTray />
            </ComparisonProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    // On /: no compare checkboxes, no tray/pill/mobile bar, no fetches, localStorage unchanged
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
    expect(screen.queryByLabelText('Product comparison bar')).toBeNull()
    expect(catalogApi.fetchCatalogProductBySlug).not.toHaveBeenCalled()
    expect(JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY))).toEqual(seeded)

    // Navigate to /products: toggle + tray + hydrated product titles restored
    fireEvent.click(screen.getByRole('button', { name: 'Go to products' }))
    expect(screen.getByRole('checkbox', { name: 'Remove Solar Panel 1 from comparison' })).toBeTruthy()
    const tray = screen.getByLabelText('Product comparison tray')
    await waitFor(() => {
      expect(within(tray).getByText('Solar Panel 1')).toBeTruthy()
      expect(within(tray).getByText('Solar Panel 2')).toBeTruthy()
    })

    // /category/:slug shows toggle and tray
    fireEvent.click(screen.getByRole('button', { name: 'Go to category' }))
    expect(screen.getByRole('checkbox', { name: 'Remove Solar Panel 1 from comparison' })).toBeTruthy()
    expect(screen.getByLabelText('Product comparison tray')).toBeTruthy()

    // /products/:slug (PDP) compact Recently viewed card shows toggle and tray
    fireEvent.click(screen.getByRole('button', { name: 'Go to pdp' }))
    expect(screen.getByRole('checkbox', { name: 'Remove Solar Panel 2 from comparison' })).toBeTruthy()
    expect(screen.getByLabelText('Product comparison tray')).toBeTruthy()

    // /cart compact Recently viewed card hides toggle and tray
    fireEvent.click(screen.getByRole('button', { name: 'Go to cart' }))
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
    expect(JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY))).toEqual(seeded)
  })

  it('D18.4.2: defines --z-back-to-top below --z-drawer and modal overlays in tokens.css', () => {
    const tokensCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')
    const backToTop = Number(tokensCss.match(/--z-back-to-top:\s*(\d+)/)?.[1])
    const drawer = Number(tokensCss.match(/--z-drawer:\s*(\d+)/)?.[1])
    const mobileSheet = Number(tokensCss.match(/--z-mobile-sheet:\s*(\d+)/)?.[1])
    const modal = Number(tokensCss.match(/--z-modal:\s*(\d+)/)?.[1])
    expect(backToTop).toBeGreaterThan(0)
    expect(backToTop).toBeLessThan(drawer)
    expect(backToTop).toBeLessThan(mobileSheet)
    expect(backToTop).toBeLessThan(modal)
  })
})
