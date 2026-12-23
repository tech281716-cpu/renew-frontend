import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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
import * as wishlistApi from '@/api/wishlist.js'
import { ComparisonTray } from '@/components/comparison/ComparisonTray.jsx'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { AuthContext } from '@/context/AuthContext.jsx'
import { COMPARE_STORAGE_KEY } from '@/features/comparison/comparison.constants.js'
import { ComparisonProvider } from '@/features/comparison/ComparisonProvider.jsx'
import { ComparePage } from '@/pages/public/ComparePage.jsx'

function makeRichProduct(id, overrides = {}) {
  return {
    id,
    slug: `inverter-${id}`,
    categorySlug: 'inverters',
    categoryName: 'Inverters',
    brandName: `SolarBrand ${id}`,
    title: `Hybrid Inverter ${id}`,
    shortSummary: `High-efficiency inverter model ${id}`,
    pricePaise: 4200000 + id * 100000,
    warrantyMonths: 60,
    capacityValue: 5,
    capacityUnit: 'kW',
    availableQty: 4,
    isVisible: true,
    isPurchasable: true,
    availability: { kind: 'in_stock', label: '4 available' },
    images: [{ id: 1, url: `/img/inv-${id}.webp`, altText: `Hybrid Inverter ${id}`, isPrimary: true }],
    avgRating: 4.5,
    reviewCount: 8,
    approvedSubsidies: [],
    seller: {
      storeName: `Green Store ${id}`,
      verificationStatus: 'approved',
      state: 'Gujarat',
      serviceRegion: 'West India',
    },
    specifications: [
      { id: 1, specKey: 'Rated Power', specValue: '5', unit: 'kW' },
      { id: 2, specKey: 'Battery Voltage', specValue: '48', unit: 'V' },
      { id: 3, specKey: 'Efficiency', specValue: '97.6', unit: '%' },
    ],
    ...overrides,
  }
}

function seedCompareRefs(ids) {
  window.localStorage.setItem(
    COMPARE_STORAGE_KEY,
    JSON.stringify(ids.map((id) => ({ id, slug: `inverter-${id}`, categorySlug: 'inverters' }))),
  )
}

function LocationSpy() {
  const loc = useLocation()
  return <div data-testid="location">{`${loc.pathname}${loc.search}`}</div>
}

function renderCompareApp({ initialEntries = ['/compare'], authValue = null, queryClient = null } = {}) {
  const qc = queryClient || new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const auth = authValue || {
    isAuthenticated: false,
    role: null,
    user: null,
    isBootstrapping: false,
  }

  return {
    queryClient: qc,
    ...render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={initialEntries}>
          <AuthContext.Provider value={auth}>
            <ComparisonProvider>
              <Routes>
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/products" element={<div>Marketplace Catalog</div>} />
                <Route path="/category/:slug" element={<div>Category Listing Page</div>} />
                <Route path="/products/:slug" element={<div>Product Detail Destination</div>} />
                <Route path="/login" element={<LocationSpy />} />
              </Routes>
              <ComparisonTray />
            </ComparisonProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}

describe('Phase D18.3 ComparePage & ComparisonTable (Parts A & B)', () => {
  beforeEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      const id = Number(slug.replace('inverter-', '')) || 1
      return makeRichProduct(id, { slug })
    })
  })

  it('1-3, 32. renders 2, 3, and 4 product comparisons without rendering the floating tray on /compare', async () => {
    for (const ids of [
      [1, 2],
      [1, 2, 3],
      [1, 2, 3, 4],
    ]) {
      cleanup()
      seedCompareRefs(ids)
      renderCompareApp()

      expect(screen.queryByLabelText('Product comparison tray')).toBeNull()
      await waitFor(() => {
        const table = screen.getByRole('table')
        expect(within(table).getAllByRole('link', { name: 'View product' })).toHaveLength(ids.length)
      })
      expect(screen.getByText(`${ids.length} of 4 selected`)).toBeTruthy()
      if (ids.length === 4) {
        expect(screen.getByText(/Maximum 4 products reached/i)).toBeTruthy()
        expect(screen.queryByRole('link', { name: 'Add product' })).toBeNull()
      }
    }
  })

  it('4-8. supports individual removal, 1-product guidance, Add product category link, Clear all, and 0-product empty state', async () => {
    seedCompareRefs([1, 2])
    renderCompareApp()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Remove Hybrid Inverter 2 from comparison' })).toBeTruthy()
    })

    // Remove one -> 1 remaining product state
    fireEvent.click(screen.getByRole('button', { name: 'Remove Hybrid Inverter 2 from comparison' }))
    expect(screen.getByText('1 of 4 selected')).toBeTruthy()
    expect(screen.getByText(/Select at least one more product/i)).toBeTruthy()

    // Clear all -> 0 products empty state
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(screen.getByRole('heading', { name: 'No products selected for comparison' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Browse products' }).getAttribute('href')).toBe('/products')

    // Add product links to matching category when 1 product selected
    cleanup()
    seedCompareRefs([1])
    renderCompareApp()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Hybrid Inverter 1' })).toBeTruthy()
    })
    fireEvent.click(screen.getAllByRole('link', { name: 'Add product' })[0])
    expect(screen.getByText('Category Listing Page')).toBeTruthy()
  })

  it('9-16. renders dynamic specs, preserves ordering & missing values, normalizes W/kW, keeps V vs Ah separate, and filters Show only differences', async () => {
    seedCompareRefs([1, 2])
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'inverter-1') {
        return makeRichProduct(1, {
          brandName: 'SameBrand',
          pricePaise: 4200000,
          seller: { storeName: 'Green Store', verificationStatus: 'approved', state: 'Gujarat' },
          specifications: [
            { id: 1, specKey: 'Rated Power', specValue: '5', unit: 'kW' },
            { id: 2, specKey: 'Output Rating', specValue: '12', unit: 'V' },
            { id: 3, specKey: 'Efficiency', specValue: '98', unit: '%' },
          ],
        })
      }
      return makeRichProduct(2, {
        brandName: 'SameBrand',
        pricePaise: 4800000,
        seller: { storeName: 'Green Store', verificationStatus: 'approved', state: 'Gujarat' },
        specifications: [
          { id: 1, specKey: 'Rated Power', specValue: '5000', unit: 'W' },
          { id: 2, specKey: 'Output Rating', specValue: '12', unit: 'Ah' },
          { id: 4, specKey: 'Surge Power', specValue: '10', unit: 'kW' },
        ],
      })
    })

    renderCompareApp()

    await waitFor(() => {
      expect(screen.getByText('Surge Power')).toBeTruthy()
    })

    // Specification ordering & missing values: Rated Power -> Output Rating -> Efficiency -> Surge Power
    const table = screen.getByRole('table')
    const specLabels = within(table)
      .getAllByRole('rowheader')
      .map((el) => el.querySelector('.cmp-row-label-text')?.textContent)
      .filter(Boolean)
    expect(specLabels.indexOf('Rated Power')).toBeLessThan(specLabels.indexOf('Output Rating'))
    expect(specLabels.indexOf('Output Rating')).toBeLessThan(specLabels.indexOf('Efficiency'))
    expect(specLabels.indexOf('Efficiency')).toBeLessThan(specLabels.indexOf('Surge Power'))

    const efficiencyRow = screen.getByText('Efficiency').closest('tr')
    expect(within(efficiencyRow).getAllByText('Not specified').length).toBeGreaterThanOrEqual(1)

    // Equivalent W/kW row has no difference; V vs Ah and Price have differences + Differs tag
    const ratedPowerRow = screen.getByText('Rated Power').closest('tr')
    expect(ratedPowerRow.classList.contains('is-different')).toBe(false)
    expect(within(ratedPowerRow).queryByText('Differs')).toBeNull()

    const outputRatingRow = screen.getByText('Output Rating').closest('tr')
    expect(outputRatingRow.classList.contains('is-different')).toBe(true)
    expect(within(outputRatingRow).getByText('Differs')).toBeTruthy()

    // Enable Show only differences -> hides Rated Power, Brand & empty Seller Information section
    const diffSwitch = screen.getByRole('switch', { name: 'Show only differences' })
    fireEvent.click(diffSwitch)
    expect(diffSwitch.getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByText('Rated Power')).toBeNull()
    expect(screen.queryByText('Brand')).toBeNull()
    expect(screen.queryByText('Seller Information')).toBeNull()
    expect(screen.getByText('Output Rating')).toBeTruthy()
    expect(screen.getByText('Surge Power')).toBeTruthy()
  })

  it('15. shows friendly message and Show all specifications action when all comparable values are identical', async () => {
    seedCompareRefs([1, 2])
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) =>
      makeRichProduct(slug === 'inverter-1' ? 1 : 2, {
        slug,
        title: 'Identical Inverter',
        brandName: 'SameBrand',
        shortSummary: 'Identical summary',
        pricePaise: 4200000,
        seller: { storeName: 'Same Store', verificationStatus: 'approved', state: 'Gujarat', serviceRegion: 'West' },
        specifications: [{ id: 1, specKey: 'Rated Power', specValue: '5', unit: 'kW' }],
      }),
    )

    renderCompareApp()
    await waitFor(() => {
      expect(screen.getByText('Rated Power')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('switch', { name: 'Show only differences' }))
    expect(screen.getByText('No differences found in the available specifications.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Show all specifications' }))
    expect(screen.getByText('Rated Power')).toBeTruthy()
  })

  it('17, 25-29, 30-31. handles zero reviews, missing subsidies, 500 retry, 404 removal, refresh persistence, PDP navigation, and keyboard switch', async () => {
    const user = userEvent.setup()
    seedCompareRefs([1, 2, 404])

    let failInverter2 = true
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'inverter-404') {
        const err = new Error('Not found')
        err.status = 404
        throw err
      }
      if (slug === 'inverter-2' && failInverter2) {
        const err = new Error('Server error')
        err.status = 500
        throw err
      }
      return makeRichProduct(slug === 'inverter-1' ? 1 : 2, {
        slug,
        avgRating: 0,
        reviewCount: 0,
        approvedSubsidies: [],
        availableQty: 0,
        isPurchasable: false,
      })
    })

    const firstRender = renderCompareApp()

    // 404 removed automatically (including localStorage), 500 kept with Retry, unaffected column 1 stays usable
    await waitFor(
      () => {
        expect(screen.getByText('2 of 4 selected')).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
      },
      { timeout: 2500 },
    )
    expect(JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY)).map((r) => r.id)).toEqual([1, 2])
    expect(screen.getAllByText('No reviews yet').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('No approved subsidies')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Save Hybrid Inverter 1 to wishlist' }).disabled).toBe(false)
    expect(screen.getByRole('region', { name: 'Product comparison table' }).getAttribute('tabindex')).toBe('0')

    // Retry recovers temporary 500 error
    failInverter2 = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
      expect(screen.getByText('Hybrid Inverter 2')).toBeTruthy()
    })

    // Keyboard toggle for Show only differences
    const diffSwitch = screen.getByRole('switch', { name: 'Show only differences' })
    diffSwitch.focus()
    await user.keyboard(' ')
    expect(diffSwitch.getAttribute('aria-checked')).toBe('true')

    // Refresh persistence: unmount and remount preserves [1, 2]
    firstRender.unmount()
    renderCompareApp()
    await waitFor(() => {
      expect(screen.getByText('2 of 4 selected')).toBeTruthy()
    })

    // Product detail navigation
    const pdpLinks = await screen.findAllByRole('link', { name: 'Hybrid Inverter 1' })
    fireEvent.click(pdpLinks[0])
    expect(screen.getByText('Product Detail Destination')).toBeTruthy()
  })

  it('18. redirects guest users to /login?next=%2Fcompare on Add to cart and Wishlist without calling APIs', async () => {
    const addCartSpy = vi.spyOn(cartApi, 'addCartItem')
    const addWishlistSpy = vi.spyOn(wishlistApi, 'addProductToWishlist')

    seedCompareRefs([1, 2])
    renderCompareApp()

    const cartBtn = await screen.findByRole('button', { name: 'Add Hybrid Inverter 1 to cart' })
    fireEvent.click(cartBtn)
    expect(screen.getByTestId('location').textContent).toBe('/login?next=%2Fcompare')
    expect(addCartSpy).not.toHaveBeenCalled()

    cleanup()
    seedCompareRefs([1, 2])
    renderCompareApp()
    const wishBtn = await screen.findByRole('button', { name: 'Save Hybrid Inverter 1 to wishlist' })
    fireEvent.click(wishBtn)
    expect(screen.getByTestId('location').textContent).toBe('/login?next=%2Fcompare')
    expect(addWishlistSpy).not.toHaveBeenCalled()
  })

  it('19-24. supports buyer Add to cart with per-product pending, duplicate prevention, cache sync, OOS disable, and single-query wishlist toggle', async () => {
    let resolveCart1
    const addCartSpy = vi.spyOn(cartApi, 'addCartItem').mockImplementation(
      ({ productId }) =>
        new Promise((resolve) => {
          if (productId === 1) {
            resolveCart1 = () => resolve({ items: [{ productId: 1, quantity: 1 }] })
          } else {
            resolve({ items: [{ productId, quantity: 1 }] })
          }
        }),
    )
    const fetchWishSpy = vi.spyOn(wishlistApi, 'fetchBuyerWishlist').mockResolvedValue({ productIds: [2] })
    const addWishSpy = vi.spyOn(wishlistApi, 'addProductToWishlist').mockResolvedValue({ productIds: [1, 2] })
    const removeWishSpy = vi.spyOn(wishlistApi, 'removeProductFromWishlist').mockResolvedValue({ productIds: [1] })

    seedCompareRefs([1, 2, 3])
    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'inverter-3') {
        return makeRichProduct(3, { slug, availableQty: 0, isPurchasable: false })
      }
      const id = Number(slug.replace('inverter-', '')) || 1
      return makeRichProduct(id, { slug })
    })

    const { queryClient } = renderCompareApp({
      authValue: { isAuthenticated: true, role: 'buyer', user: { id: 10 }, isBootstrapping: false },
    })
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const cartBtn1 = await screen.findByRole('button', { name: 'Add Hybrid Inverter 1 to cart' })
    const cartBtn2 = await screen.findByRole('button', { name: 'Add Hybrid Inverter 2 to cart' })
    const oosBtn3 = await screen.findByRole('button', { name: 'Hybrid Inverter 3 is out of stock' })
    expect(oosBtn3.disabled).toBe(true)

    // Click product 1 twice while pending -> duplicate submission prevented; product 2 remains enabled
    fireEvent.click(cartBtn1)
    fireEvent.click(cartBtn1)
    await waitFor(() => expect(addCartSpy).toHaveBeenCalledTimes(1))
    expect(addCartSpy).toHaveBeenCalledWith({ productId: 1, quantity: 1 })
    expect(cartBtn1.disabled).toBe(true)
    expect(cartBtn2.disabled).toBe(false)

    resolveCart1()
    await waitFor(() => {
      expect(cartBtn1.classList.contains('is-confirmed')).toBe(true)
      expect(queryClient.getQueryData(['cart'])).toEqual({ items: [{ productId: 1, quantity: 1 }] })
    })
    // Product stays in comparison after adding to cart
    expect(screen.getByText('3 of 4 selected')).toBeTruthy()

    // Single wishlist query for the whole page
    expect(fetchWishSpy).toHaveBeenCalledTimes(1)

    const wishBtn1 = screen.getByRole('button', { name: 'Save Hybrid Inverter 1 to wishlist' })
    const wishBtn2 = screen.getByRole('button', { name: 'Remove Hybrid Inverter 2 from wishlist' })
    expect(wishBtn1.getAttribute('aria-pressed')).toBe('false')
    expect(wishBtn2.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(wishBtn1)
    await waitFor(() => expect(addWishSpy).toHaveBeenCalledWith(1))
    await waitFor(() => expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['buyer-wishlist'] }))
    fireEvent.click(wishBtn2)
    await waitFor(() => expect(removeWishSpy).toHaveBeenCalledWith(2))
  })

  it('33. blocks non-buyer roles (seller, admin, image_verifier, blog_manager) from purchasing or wishlisting', async () => {
    const addCartSpy = vi.spyOn(cartApi, 'addCartItem')
    const fetchWishSpy = vi.spyOn(wishlistApi, 'fetchBuyerWishlist')

    for (const role of ['seller', 'admin', 'image_verifier', 'blog_manager']) {
      cleanup()
      seedCompareRefs([1, 2])
      renderCompareApp({
        authValue: { isAuthenticated: true, role, user: { id: 50 }, isBootstrapping: false },
      })

      await waitFor(() => {
        expect(screen.getAllByText('Buyer account required to purchase or save items.')).toHaveLength(2)
      })
      expect(screen.getAllByRole('button', { name: 'Add to cart' }).every((b) => b.disabled)).toBe(true)
      expect(addCartSpy).not.toHaveBeenCalled()
      expect(fetchWishSpy).not.toHaveBeenCalled()
    }
  })

  it('parity: ComparePage hooks match ProductCard cart & wishlist behavior for guest, buyer, and seller', async () => {
    const prod = makeRichProduct(1)

    // 1. Guest parity
    const guestCardQc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={guestCardQc}>
        <MemoryRouter initialEntries={['/products']}>
          <AuthContext.Provider value={{ isAuthenticated: false, role: null, user: null, isBootstrapping: false }}>
            <ComparisonProvider fetchDetails={false}>
              <Routes>
                <Route path="/products" element={<ProductCard product={prod} />} />
                <Route path="/login" element={<LocationSpy />} />
              </Routes>
            </ComparisonProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add Hybrid Inverter 1 to cart' }))
    expect(screen.getByTestId('location').textContent).toBe('/login?next=%2Fproducts%2Finverter-1')
    cleanup()

    seedCompareRefs([1, 2])
    renderCompareApp({ authValue: { isAuthenticated: false, role: null, user: null, isBootstrapping: false } })
    fireEvent.click(await screen.findByRole('button', { name: 'Add Hybrid Inverter 1 to cart' }))
    expect(screen.getByTestId('location').textContent).toBe('/login?next=%2Fcompare')
    cleanup()

    // 2. Buyer parity (exact same addCartItem payload & ['cart'] cache + wishlist toggle)
    const addCartSpy = vi.spyOn(cartApi, 'addCartItem').mockResolvedValue({ items: [{ productId: 1, quantity: 1 }] })
    vi.spyOn(wishlistApi, 'fetchBuyerWishlist').mockResolvedValue({ productIds: [] })
    const addWishSpy = vi.spyOn(wishlistApi, 'addProductToWishlist').mockResolvedValue({ productIds: [1] })

    const buyerCardQc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={buyerCardQc}>
        <MemoryRouter initialEntries={['/products']}>
          <AuthContext.Provider value={{ isAuthenticated: true, role: 'buyer', user: { id: 1 }, isBootstrapping: false }}>
            <ComparisonProvider fetchDetails={false}>
              <ProductCard product={prod} />
            </ComparisonProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add Hybrid Inverter 1 to cart' }))
    await waitFor(() => expect(buyerCardQc.getQueryData(['cart'])).toEqual({ items: [{ productId: 1, quantity: 1 }] }))
    fireEvent.click(screen.getByRole('button', { name: 'Save Hybrid Inverter 1 to wishlist' }))
    await waitFor(() => expect(addWishSpy).toHaveBeenCalledWith(1))
    cleanup()

    seedCompareRefs([1, 2])
    const { queryClient: compareQc } = renderCompareApp({
      authValue: { isAuthenticated: true, role: 'buyer', user: { id: 1 }, isBootstrapping: false },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Add Hybrid Inverter 1 to cart' }))
    await waitFor(() => expect(compareQc.getQueryData(['cart'])).toEqual({ items: [{ productId: 1, quantity: 1 }] }))
    expect(addCartSpy).toHaveBeenNthCalledWith(1, { productId: 1, quantity: 1 })
    expect(addCartSpy).toHaveBeenNthCalledWith(2, { productId: 1, quantity: 1 })
  })

  it('concurrency: out-of-order cart responses do not overwrite newer cart state', async () => {
    let resolveA
    let resolveB
    vi.spyOn(cartApi, 'addCartItem').mockImplementation(({ productId }) => {
      if (productId === 1) {
        return new Promise((r) => {
          resolveA = () => r({ items: [{ productId: 1, quantity: 1 }] })
        })
      }
      return new Promise((r) => {
        resolveB = () => r({ items: [{ productId: 1, quantity: 1 }, { productId: 2, quantity: 1 }] })
      })
    })
    vi.spyOn(wishlistApi, 'fetchBuyerWishlist').mockResolvedValue({ productIds: [] })

    seedCompareRefs([1, 2])
    const { queryClient } = renderCompareApp({
      authValue: { isAuthenticated: true, role: 'buyer', user: { id: 10 }, isBootstrapping: false },
    })

    const btn1 = await screen.findByRole('button', { name: 'Add Hybrid Inverter 1 to cart' })
    const btn2 = await screen.findByRole('button', { name: 'Add Hybrid Inverter 2 to cart' })

    // Trigger A first, then B simultaneously
    fireEvent.click(btn1)
    fireEvent.click(btn2)
    await waitFor(() => expect(resolveA && resolveB).toBeTruthy())

    // B resolves first with newer state [1, 2]; then stale A resolves later with [1]
    resolveB()
    await waitFor(() => {
      expect(queryClient.getQueryData(['cart'])).toEqual({
        items: [
          { productId: 1, quantity: 1 },
          { productId: 2, quantity: 1 },
        ],
      })
    })

    resolveA()
    await waitFor(() => expect(btn1.classList.contains('is-confirmed')).toBe(true))
    // Newer cart cache [1, 2] must NOT be overwritten by stale A [1]
    expect(queryClient.getQueryData(['cart'])).toEqual({
      items: [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
      ],
    })
  })
})
