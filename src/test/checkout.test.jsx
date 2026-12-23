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

describe('Phase 11A.2 checkout and buyer order summary UI', () => {
  beforeAll(async () => {
    await import('@/pages/public/CheckoutPage.jsx')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('previews seller-grouped checkout, confirms order with idempotencyKey, and renders awaiting-payment order summary', async () => {
    const user = userEvent.setup()
    let created = false

    renderRoute('/checkout', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer A', role: 'buyer', status: 'active' } },
        })
      }
      if (url === '/api/v1/buyer/addresses') {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [
              { id: 10, label: 'Home', recipientName: 'Buyer A', phone: '9876543210', line1: '12 Solar St', city: 'Pune', stateCode: 'MH', pincode: '411001', isDefault: true },
            ],
          },
        })
      }
      if (url === '/api/v1/checkout/preview' && init.method === 'POST') {
        return jsonResponse(200, {
          success: true,
          data: {
            valid: true,
            previewToken: 'tok-preview-1234567890abcdef',
            sellerGroups: [
              { sellerId: 11, storeName: 'SunVolt', sellerStateCode: 'MH', itemSubtotalPaise: 3000000, items: [{ productId: 101, title: 'Solar 550W', quantity: 2, unitPricePaise: 1500000, lineTotalPaise: 3000000 }] },
              { sellerId: 12, storeName: 'GreenGrid', sellerStateCode: 'KA', itemSubtotalPaise: 1000000, items: [{ productId: 103, title: 'GreenGrid 3kW', quantity: 1, unitPricePaise: 1000000, lineTotalPaise: 1000000 }] },
            ],
            unavailableItems: [],
            summary: { itemSubtotalPaise: 4000000, shippingTotalPaise: 0, grandTotalPaise: 4000000, sellerOrderCount: 2 },
          },
        })
      }
      if (url === '/api/v1/checkout' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        expect(body.addressId).toBe(10)
        expect(body.previewToken).toBe('tok-preview-1234567890abcdef')
        expect(body.idempotencyKey.length).toBeGreaterThanOrEqual(8)
        created = true
        return jsonResponse(201, {
          success: true,
          data: {
            idempotentReplay: false,
            order: {
              id: 501,
              orderNo: 'AW-20261208-TEST01',
              paymentState: 'created',
              grandTotalPaise: 4000000,
              canCancel: true,
              addressSnapshot: { recipientName: 'Buyer A', phone: '9876543210', line1: '12 Solar St', city: 'Pune', stateCode: 'MH', pincode: '411001' },
              reservations: [{ productId: 101, quantity: 2, status: 'active', expiresAt: new Date(Date.now() + 900000).toISOString() }],
              sellerOrders: [
                { id: 1, storeName: 'SunVolt', suborderNo: 'AW-20261208-TEST01-S11', status: 'awaiting_payment', itemSubtotalPaise: 3000000, items: [{ id: 1, titleSnapshot: 'Solar 550W', quantity: 2, unitPricePaise: 1500000, lineTotalPaise: 3000000 }] },
                { id: 2, storeName: 'GreenGrid', suborderNo: 'AW-20261208-TEST01-S12', status: 'awaiting_payment', itemSubtotalPaise: 1000000, items: [{ id: 2, titleSnapshot: 'GreenGrid 3kW', quantity: 1, unitPricePaise: 1000000, lineTotalPaise: 1000000 }] },
              ],
            },
          },
        })
      }
      if (url.startsWith('/api/v1/buyer/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: created ? [{ id: 501, orderNo: 'AW-20261208-TEST01', createdAt: new Date().toISOString(), paymentState: 'created', sellerOrderCount: 2, grandTotalPaise: 4000000 }] : [],
            pagination: { page: 1, totalPages: 1, total: created ? 1 : 0 },
          },
        })
      }
      if (url === '/api/v1/buyer/orders/501') {
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 501,
              orderNo: 'AW-20261208-TEST01',
              paymentState: 'created',
              grandTotalPaise: 4000000,
              canCancel: true,
              addressSnapshot: { recipientName: 'Buyer A', phone: '9876543210', line1: '12 Solar St', city: 'Pune', stateCode: 'MH', pincode: '411001' },
              reservations: [{ productId: 101, quantity: 2, status: 'active', expiresAt: new Date(Date.now() + 900000).toISOString() }],
              sellerOrders: [
                { id: 1, storeName: 'SunVolt', suborderNo: 'AW-20261208-TEST01-S11', status: 'awaiting_payment', itemSubtotalPaise: 3000000, items: [{ id: 1, titleSnapshot: 'Solar 550W', quantity: 2, unitPricePaise: 1500000, lineTotalPaise: 3000000 }] },
              ],
            },
          },
        })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    expect(await screen.findByText(/SunVolt/i, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText(/Seller: GreenGrid/i)).toBeInTheDocument()
    const confirmBtn = screen.getByRole('button', { name: /confirm order/i })
    expect(confirmBtn).toBeEnabled()
    await user.click(confirmBtn)

    await waitFor(() => expect(screen.getByText(/AW-20261208-TEST01-S11/i)).toBeInTheDocument())
    expect(screen.getByText(/online payment gateway is currently disabled/i)).toBeInTheDocument()
  })
})
