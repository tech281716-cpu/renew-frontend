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

const sellerAuthMe = () =>
  jsonResponse(200, {
    success: true,
    data: {
      user: { id: 2, email: 'meera@sunvolt.in', fullName: 'Meera Nair', role: 'seller', status: 'active' },
      sellerProfile: { id: 9, storeName: 'SunVolt', businessName: 'SunVolt Pvt Ltd', kycStatus: 'draft' },
    },
  })

function renderSellerRoute(route, fetchImpl) {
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

describe('AminoWeb seller dashboard', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders seller overview with loading, error retry, empty, and populated states', async () => {
    const user = userEvent.setup()
    let failSummary = true
    let mode = 'empty'

    renderSellerRoute('/seller/dashboard', async (url) => {
      if (url === '/api/v1/auth/me') return sellerAuthMe()
      if (url.startsWith('/api/v1/seller/notifications')) {
        return jsonResponse(200, { success: true, data: { items: [{ id: 1, readAt: null }], unreadCount: 1 } })
      }
      if (url.startsWith('/api/v1/seller/dashboard/summary')) {
        if (failSummary) {
          return jsonResponse(500, { success: false, error: { message: 'Seller DB error' } })
        }
        return jsonResponse(200, {
          success: true,
          data:
            mode === 'empty'
              ? { range: '30d', days: 30, gmvPaise: 0, salesPaise: 0, ordersCount: 0, ordersToAccept: 0, pendingEarningsPaise: 0, deliveredEarningsPaise: 0, lowStockCount: 0, productsByStatus: { draft: 0, pendingReview: 0, approved: 0, rejected: 0, archived: 0, published: 0 } }
              : { range: '7d', days: 7, gmvPaise: 105000, salesPaise: 105000, ordersCount: 1, ordersToAccept: 1, pendingEarningsPaise: 95000, deliveredEarningsPaise: 50000, lowStockCount: 1, productsByStatus: { draft: 0, pendingReview: 0, approved: 2, rejected: 0, archived: 0, published: 2 } },
        })
      }
      if (url.startsWith('/api/v1/seller/dashboard/sales-series')) {
        return jsonResponse(200, { success: true, data: { series: mode === 'empty' ? [] : [{ date: '2026-12-09', ordersCount: 1, gmvPaise: 105000, earningsPaise: 95000 }] } })
      }
      if (url.startsWith('/api/v1/seller/dashboard/best-products')) {
        return jsonResponse(200, { success: true, data: { products: mode === 'empty' ? [] : [{ productId: 10, title: 'Mono PERC 550W', unitsSold: 2, revenuePaise: 105000 }] } })
      }
      if (url.startsWith('/api/v1/seller/dashboard/low-stock')) {
        return jsonResponse(200, { success: true, data: { products: mode === 'empty' ? [] : [{ productId: 10, title: 'Mono PERC 550W', sku: 'MP-550', availableQty: 2 }] } })
      }
      if (url.startsWith('/api/v1/seller/dashboard/recent-orders')) {
        return jsonResponse(200, { success: true, data: { orders: mode === 'empty' ? [] : [{ id: 1, suborderNo: 'AW-1-S1', status: 'placed', sellerEarningPaise: 95000, createdAt: '2026-12-09T10:00:00.000Z' }] } })
      }
      return sellerAuthMe()
    })

    expect(await screen.findByRole('heading', { name: /sunvolt — overview/i }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText(/complete seller verification/i)).toBeInTheDocument()
    expect(await screen.findByText(/could not load seller metrics/i)).toBeInTheDocument()

    failSummary = false
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText(/no seller orders yet/i)).toBeInTheDocument()

    mode = 'populated'
    await user.click(screen.getByRole('button', { name: /7 days/i }))
    const salesMatches = await screen.findAllByText(/₹1,050/)
    expect(salesMatches.length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/₹500/)).toBeInTheDocument()
    expect(screen.getByText('Mono PERC 550W')).toBeInTheDocument()
  })

  it('renders explicit unavailable state for refund-adjusted seller metrics when 011 is absent', async () => {
    renderSellerRoute('/seller/dashboard', async (url) => {
      if (url === '/api/v1/auth/me') return sellerAuthMe()
      if (url.startsWith('/api/v1/seller/notifications')) return jsonResponse(200, { success: true, data: { items: [], unreadCount: 0 } })
      if (url.startsWith('/api/v1/seller/dashboard/summary')) {
        return jsonResponse(200, {
          success: true,
          data: { financialMetricsAvailable: false, gmvPaise: null, salesPaise: null, ordersCount: 0, ordersToAccept: 1, pendingEarningsPaise: null, deliveredEarningsPaise: null, lowStockCount: 0, productsByStatus: { draft: 0, pendingReview: 0, approved: 0, rejected: 0, archived: 0, published: 0 } },
        })
      }
      if (url.startsWith('/api/v1/seller/dashboard/sales-series')) return jsonResponse(200, { success: true, data: { available: false, series: [] } })
      if (url.startsWith('/api/v1/seller/dashboard/best-products')) return jsonResponse(200, { success: true, data: { available: false, products: [] } })
      if (url.startsWith('/api/v1/seller/dashboard/low-stock')) return jsonResponse(200, { success: true, data: { products: [] } })
      if (url.startsWith('/api/v1/seller/dashboard/recent-orders')) return jsonResponse(200, { success: true, data: { orders: [] } })
      return sellerAuthMe()
    })

    const unavail = await screen.findAllByText('Unavailable', {}, { timeout: 4000 })
    expect(unavail).toHaveLength(3)
    expect(screen.queryByText(/price unavailable/i)).not.toBeInTheDocument()
  })

  it('keeps legal/KYC fields read-only and updates permitted seller profile fields', async () => {
    const user = userEvent.setup()
    const patchCalls = []

    renderSellerRoute('/seller/profile', async (url, init) => {
      if (url === '/api/v1/auth/me') return sellerAuthMe()
      if (url === '/api/v1/seller/profile' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: {
            profile: {
              id: 9,
              storeName: 'SunVolt',
              businessName: 'SunVolt Pvt Ltd',
              stateCode: 'MH',
              gstin: null,
              serviceRegion: 'Maharashtra',
              supportEmail: 'help@sunvolt.in',
              supportPhone: '',
              kycStatus: 'draft',
            },
          },
        })
      }
      if (url === '/api/v1/seller/profile' && init.method === 'PATCH') {
        patchCalls.push(JSON.parse(init.body))
        return jsonResponse(200, {
          success: true,
          data: { profile: { id: 9, storeName: 'SunVolt Energy', businessName: 'SunVolt Pvt Ltd', kycStatus: 'draft' } },
        })
      }
      return sellerAuthMe()
    })

    expect(await screen.findByLabelText(/legal business name \(read-only\)/i, {}, { timeout: 3000 })).toBeDisabled()
    expect(screen.getByLabelText(/kyc status \(read-only\)/i)).toBeDisabled()

    const storeInput = screen.getByLabelText(/store name/i)
    await user.clear(storeInput)
    await user.type(storeInput, 'SunVolt Energy')
    await user.click(screen.getByRole('button', { name: /save business profile/i }))

    await waitFor(() => expect(screen.getByText(/business contact profile updated/i)).toBeInTheDocument())
    expect(patchCalls[0].storeName).toBe('SunVolt Energy')
    expect(patchCalls[0].kycStatus).toBeUndefined()
  })

  it('displays verification status and honest empty states for products and inventory', async () => {
    const first = renderSellerRoute('/seller/verification', async (url) => {
      if (url === '/api/v1/auth/me') return sellerAuthMe()
      if (url === '/api/v1/seller/verification') {
        return jsonResponse(200, {
          success: true,
          data: {
            kycStatus: 'draft',
            isEditable: true,
            reviewNote: null,
            business: {
              storeName: 'SunVolt',
              businessName: 'SunVolt Pvt Ltd',
              businessType: 'private_limited',
              gstin: '',
              stateCode: 'MH',
              serviceRegion: '',
              supportEmail: '',
              supportPhone: '',
            },
            profileCompleteness: { completed: 4, total: 7, isComplete: false },
            completeness: {
              completedFieldsCount: 4,
              totalFieldsCount: 7,
              completedDocsCount: 0,
              totalDocsCount: 4,
              readyToSubmit: false,
            },
            requiredDocuments: [{ docType: 'gst_certificate', label: 'GST Registration Certificate (sample)' }],
            documents: [],
          },
        })
      }
      return sellerAuthMe()
    })
    expect(await screen.findByText(/not uploaded yet/i, {}, { timeout: 3000 })).toBeInTheDocument()
    first.unmount()

    renderSellerRoute('/seller/inventory', async (url) => {
      if (url === '/api/v1/auth/me') return sellerAuthMe()
      if (url.startsWith('/api/v1/seller/inventory')) {
        return jsonResponse(200, {
          success: true,
          data: { items: [], pagination: { page: 1, totalPages: 1, total: 0 } },
        })
      }
      return sellerAuthMe()
    })
    expect(await screen.findByText(/no inventory records yet/i, {}, { timeout: 3000 })).toBeInTheDocument()
  })
})
