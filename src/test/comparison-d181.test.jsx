import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as catalogApi from '@/api/catalog.js'
import { AppProviders } from '@/app/providers.jsx'
import { COMPARE_STORAGE_KEY } from '@/features/comparison/comparison.constants.js'
import { ComparisonProvider } from '@/features/comparison/ComparisonProvider.jsx'
import {
  buildSpecificationMatrix,
  formatCapacity,
  formatWarranty,
  normalizeSpecKey,
  parseComparableSpecValue,
} from '@/features/comparison/comparison.utils.js'
import { useComparison } from '@/features/comparison/useComparison.js'

function makeProduct(id, overrides = {}) {
  return {
    id,
    slug: `solar-panel-${id}`,
    categorySlug: 'solar-panels',
    categoryName: 'Solar Panels',
    title: `Solar Panel ${id}`,
    pricePaise: 1500000 + id * 10000,
    availableQty: 5,
    isVisible: true,
    isPurchasable: true,
    ...overrides,
  }
}

function ComparisonHarness({ onReady }) {
  const cmp = useComparison()
  onReady?.(cmp)
  return (
    <div>
      <span data-testid="count">{cmp.selectedCount}</span>
      <span data-testid="category">{cmp.selectedCategory || 'none'}</span>
      <span data-testid="can-compare">{String(cmp.canCompare)}</span>
      <span data-testid="is-full">{String(cmp.isFull)}</span>
      <span data-testid="feedback">{cmp.lastFeedback?.message || ''}</span>
      <span data-testid="ids">{cmp.selectedRefs.map((r) => r.id).join(',')}</span>
      <span data-testid="prices">{cmp.selectedProducts.map((p) => p.product?.pricePaise ?? 'none').join(',')}</span>
    </div>
  )
}

function renderWithComparison({ fetchDetails = false, queryClient } = {}) {
  const qc =
    queryClient ||
    new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
  let latest = null
  const utils = render(
    <QueryClientProvider client={qc}>
      <ComparisonProvider fetchDetails={fetchDetails}>
        <ComparisonHarness
          onReady={(cmp) => {
            latest = cmp
          }}
        />
      </ComparisonProvider>
    </QueryClientProvider>,
  )
  return { ...utils, getCmp: () => latest, queryClient: qc }
}

describe('Phase D18.1 product comparison architecture', () => {
  beforeEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('1-12. enforces min/max, category lock, duplicate prevention, out-of-stock allowance, removal, clear, order, and guest usage', () => {
    const { getCmp } = renderWithComparison()

    // 1. First product selection (guest, no auth)
    act(() => {
      const r1 = getCmp().addProduct(makeProduct(1))
      expect(r1.ok).toBe(true)
      expect(r1.message).toBe('Added to comparison.')
    })
    expect(screen.getByTestId('count').textContent).toBe('1')
    expect(screen.getByTestId('can-compare').textContent).toBe('false')
    expect(screen.getByTestId('category').textContent).toBe('solar-panels')

    // 5. Duplicate prevention
    act(() => {
      const dup = getCmp().addProduct(makeProduct(1))
      expect(dup.ok).toBe(false)
      expect(dup.code).toBe('already_selected')
    })

    // 6. Different category rejection (never silently replaces)
    act(() => {
      const diffCat = getCmp().addProduct(makeProduct(99, { categorySlug: 'inverters' }))
      expect(diffCat.ok).toBe(false)
      expect(diffCat.code).toBe('category_mismatch')
      expect(diffCat.message).toBe('Choose products from the same category to compare.')
    })
    expect(screen.getByTestId('ids').textContent).toBe('1')

    // 2 & 12. Second product from same category (out-of-stock but visible allowed)
    act(() => {
      const r2 = getCmp().addProduct(makeProduct(2, { availableQty: 0, isPurchasable: false }))
      expect(r2.ok).toBe(true)
    })
    expect(screen.getByTestId('can-compare').textContent).toBe('true')

    // 3-4. Four-product maximum & 5th product rejection
    act(() => {
      getCmp().addProduct(makeProduct(3))
      getCmp().addProduct(makeProduct(4))
    })
    expect(screen.getByTestId('is-full').textContent).toBe('true')
    expect(screen.getByTestId('ids').textContent).toBe('1,2,3,4')

    act(() => {
      const r5 = getCmp().addProduct(makeProduct(5))
      expect(r5.ok).toBe(false)
      expect(r5.code).toBe('max_reached')
      expect(r5.message).toBe('You can compare up to 4 products.')
    })

    // 7 & 10. Individual removal preserves selection order
    act(() => {
      getCmp().removeProduct(2)
    })
    expect(screen.getByTestId('ids').textContent).toBe('1,3,4')

    // 8-9. Clear all / removing last resets category
    act(() => {
      getCmp().clearComparison()
    })
    expect(screen.getByTestId('count').textContent).toBe('0')
    expect(screen.getByTestId('category').textContent).toBe('none')

    act(() => {
      getCmp().addProduct(makeProduct(99, { categorySlug: 'inverters' }))
    })
    expect(screen.getByTestId('category').textContent).toBe('inverters')
    act(() => {
      getCmp().removeProduct(99)
    })
    expect(screen.getByTestId('category').textContent).toBe('none')
  })

  it('13-18. persists minimal refs, survives refresh, handles corrupted/disabled/mixed/duplicate storage & cross-tab sync', () => {
    // 13. Refresh persistence stores ONLY minimal refs (no price/stock/auth)
    const { getCmp, unmount } = renderWithComparison()
    act(() => {
      getCmp().addProduct(makeProduct(10, { pricePaise: 999900 }))
      getCmp().addProduct(makeProduct(11, { pricePaise: 888800 }))
    })
    const storedRaw = window.localStorage.getItem(COMPARE_STORAGE_KEY)
    const parsed = JSON.parse(storedRaw)
    expect(parsed).toEqual([
      { id: 10, slug: 'solar-panel-10', categorySlug: 'solar-panels' },
      { id: 11, slug: 'solar-panel-11', categorySlug: 'solar-panels' },
    ])
    expect(storedRaw).not.toContain('999900')
    unmount()

    const remount = renderWithComparison()
    expect(screen.getByTestId('ids').textContent).toBe('10,11')
    remount.unmount()

    // 14. Corrupted localStorage
    window.localStorage.setItem(COMPARE_STORAGE_KEY, '{bad-json')
    const corrupted = renderWithComparison()
    expect(screen.getByTestId('count').textContent).toBe('0')
    corrupted.unmount()

    // 16-17. Mixed-category & duplicate storage entries sanitized
    window.localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify([
        { id: 1, slug: 'p1', categorySlug: 'panels' },
        { id: 1, slug: 'p1', categorySlug: 'panels' },
        { id: 2, slug: 'p2', categorySlug: 'inverters' },
        { id: 3, slug: 'p3', categorySlug: 'panels' },
      ]),
    )
    const sanitized = renderWithComparison()
    expect(screen.getByTestId('ids').textContent).toBe('1,3')

    // 18. Cross-tab synchronization
    act(() => {
      window.localStorage.setItem(
        COMPARE_STORAGE_KEY,
        JSON.stringify([{ id: 7, slug: 'p7', categorySlug: 'batteries' }]),
      )
      fireEvent(window, new StorageEvent('storage', { key: COMPARE_STORAGE_KEY }))
    })
    expect(screen.getByTestId('ids').textContent).toBe('7')
    sanitized.unmount()

    // 15. Disabled localStorage still works in memory
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const mem = renderWithComparison()
    act(() => {
      const res = mem.getCmp().addProduct(makeProduct(21))
      expect(res.ok).toBe(true)
    })
    expect(screen.getByTestId('ids').textContent).toBe('21')
  })

  it('19-20 & 26. fetches fresh authoritative details, removes 404/deleted products, and preserves selections on 500 errors', async () => {
    window.localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify([
        { id: 1, slug: 'p1', categorySlug: 'solar-panels' },
        { id: 2, slug: 'p2', categorySlug: 'solar-panels' },
        { id: 3, slug: 'p3', categorySlug: 'solar-panels' },
      ]),
    )

    vi.spyOn(catalogApi, 'fetchCatalogProductBySlug').mockImplementation(async (slug) => {
      if (slug === 'p1') return { ...makeProduct(1), slug: 'p1', pricePaise: 1999000, availableQty: 3 }
      if (slug === 'p2') {
        const err = new Error('Not found')
        err.status = 404
        throw err
      }
      const err = new Error('Server error')
      err.status = 500
      throw err
    })

    renderWithComparison({ fetchDetails: true })

    await waitFor(() => {
      // p2 (404) removed, p1 (fresh price) and p3 (500 temporary error) preserved
      expect(screen.getByTestId('ids').textContent).toBe('1,3')
    })
    expect(screen.getByTestId('prices').textContent).toBe('1999000,none')
  })

  it('21-25. normalizes spec keys, handles missing values, converts only W/kW and Wh/kWh, and never converts V/Ah/VA', () => {
    expect(normalizeSpecKey('  Rated   Power ')).toBe('rated power')
    expect(formatCapacity(5, 'kW')).toBe('5 kW')
    expect(formatWarranty(24)).toBe('2 Years')

    // Equivalent capacity units: 1 kW == 1000 W, 2 kWh == 2000 Wh
    const matrix = buildSpecificationMatrix([
      {
        specifications: [
          { specKey: 'Rated Power', specValue: '1', unit: 'kW' },
          { specKey: 'Energy Capacity', specValue: '2', unit: 'kWh' },
          { specKey: 'Voltage', specValue: '48', unit: 'V' },
          { specKey: 'Efficiency', specValue: '98%' },
        ],
      },
      {
        specifications: [
          { specKey: ' rated  power ', specValue: '1000', unit: 'W' },
          { specKey: 'Energy Capacity', specValue: '2000', unit: 'Wh' },
          { specKey: 'Voltage', specValue: '48000', unit: 'mV' },
          { specKey: 'Battery Rating', specValue: '150', unit: 'Ah' },
        ],
      },
    ])

    const ratedPowerRow = matrix.find((r) => r.key === 'rated power')
    expect(ratedPowerRow.hasDifference).toBe(false)

    const energyRow = matrix.find((r) => r.key === 'energy capacity')
    expect(energyRow.hasDifference).toBe(false)

    // Incompatible/non-convertible units stay raw and show difference
    const voltageRow = matrix.find((r) => r.key === 'voltage')
    expect(voltageRow.hasDifference).toBe(true)

    // Missing spec value shows '—' and marks difference
    const efficiencyRow = matrix.find((r) => r.key === 'efficiency')
    expect(efficiencyRow.cells[1].display).toBe('—')
    expect(efficiencyRow.hasDifference).toBe(true)

    // Unparseable text marked not_comparable with original display preserved
    const unparseable = parseComparableSpecValue('Approx. 5 kW peak')
    expect(unparseable.comparable).toBe(false)
    expect(unparseable.status).toBe('not_comparable')
    expect(unparseable.display).toBe('Approx. 5 kW peak')
  })

  it('27. mounts inside AppProviders without affecting existing cart and wishlist state', () => {
    window.localStorage.setItem('aw_cart_note', 'keep-me')
    function Probe() {
      const cmp = useComparison()
      return <span data-testid="probe">{String(cmp.selectedCount)}</span>
    }
    render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    )
    expect(screen.getByTestId('probe').textContent).toBe('0')
    expect(window.localStorage.getItem('aw_cart_note')).toBe('keep-me')
  })
})
