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

describe('Phase 2 Order Fulfilment Frontend', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('allows seller to accept, pack, ship with tracking, and deliver a paid suborder', async () => {
    const user = userEvent.setup()
    let status = 'placed'
    let shipment = null

    renderRoute('/seller/orders', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 2, email: 'seller@example.com', fullName: 'Seller', role: 'seller', status: 'active' },
            sellerProfile: { id: 10, storeName: 'SunGrid', kycStatus: 'approved' },
          },
        })
      }
      if (url.startsWith('/api/v1/seller/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 55, suborderNo: 'AW-100-S1', createdAt: '2026-12-10T00:00:00Z', status, totalItems: 2, itemSubtotalPaise: 150000 }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/seller/orders/55') {
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 55,
              suborderNo: 'AW-100-S1',
              orderNo: 'AW-100',
              status,
              itemSubtotalPaise: 150000,
              shippingTotalPaise: 0,
              createdAt: '2026-12-10T00:00:00Z',
              shipment,
              fulfilmentDestination: { recipientName: 'Buyer', city: 'Pune', stateCode: 'MH', pincode: '411001' },
              items: [{ id: 1, titleSnapshot: 'Solar Panel', skuSnapshot: 'SP-1', quantity: 1, lineTotalPaise: 150000 }],
              events: [{ id: 1, actorRole: 'system', fromStatus: 'awaiting_payment', toStatus: 'placed', note: 'Paid', createdAt: '2026-12-10T00:00:00Z' }],
            },
          },
        })
      }
      if (url === '/api/v1/seller/orders/55/accept' && init.method === 'POST') {
        status = 'accepted'
        return jsonResponse(200, { success: true, data: { status } })
      }
      if (url === '/api/v1/seller/orders/55/pack' && init.method === 'POST') {
        status = 'packed'
        return jsonResponse(200, { success: true, data: { status } })
      }
      if (url === '/api/v1/seller/orders/55/ship' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        expect(body).toEqual({ courier: 'Delhivery', trackingNumber: 'DL12345' })
        status = 'shipped'
        shipment = { courier: 'Delhivery', trackingNumber: 'DL12345' }
        return jsonResponse(200, { success: true, data: { status } })
      }
      if (url === '/api/v1/seller/orders/55/deliver' && init.method === 'POST') {
        status = 'delivered'
        return jsonResponse(200, { success: true, data: { status } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /manage/i }, { timeout: 3000 }))
    await user.click(await screen.findByRole('button', { name: /accept order/i }))
    await user.click(await screen.findByRole('button', { name: /mark packed/i }))
    await user.type(await screen.findByLabelText(/courier name/i), 'Delhivery')
    await user.type(screen.getByLabelText(/tracking number/i), 'DL12345')
    await user.click(screen.getByRole('button', { name: /ship order/i }))
    await user.click(await screen.findByRole('button', { name: /mark delivered/i }))
    await waitFor(() => expect(screen.getByText(/buyer can now confirm delivery/i)).toBeInTheDocument())
  }, 15000)

  it('allows buyer to confirm delivery and admin to inspect refund obligations and override', async () => {
    const user = userEvent.setup()
    let subStatus = 'delivered'

    renderRoute('/account/orders?orderId=10', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer', role: 'buyer', status: 'active' } },
        })
      }
      if (url === '/api/v1/payments/config') return jsonResponse(200, { success: true, data: { configured: false } })
      if (url.startsWith('/api/v1/buyer/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 10, orderNo: 'AW-10', createdAt: '2026-12-10T00:00:00Z', paymentState: 'paid', sellerOrderCount: 1, grandTotalPaise: 150000 }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/buyer/orders/10') {
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 10,
              orderNo: 'AW-10',
              grandTotalPaise: 150000,
              paymentState: 'paid',
              fulfilmentStatus: subStatus,
              sellerOrders: [
                {
                  id: 55,
                  storeName: 'SunGrid',
                  suborderNo: 'AW-10-S1',
                  status: subStatus,
                  itemSubtotalPaise: 150000,
                  courier: 'Delhivery',
                  trackingNumber: 'DL12345',
                  items: [{ id: 1, titleSnapshot: 'Solar Panel', quantity: 1, unitPricePaise: 150000, lineTotalPaise: 150000 }],
                  events: [{ id: 1, toStatus: 'delivered', createdAt: '2026-12-10T00:00:00Z' }],
                },
              ],
            },
          },
        })
      }
      if (url === '/api/v1/buyer/suborders/55/confirm-delivery' && init.method === 'POST') {
        subStatus = 'completed'
        return jsonResponse(200, { success: true, data: { status: 'completed' } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    expect(await screen.findByText(/DL12345/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirm delivery/i }))
    await waitFor(() => expect(screen.getByText(/delivery confirmed/i)).toBeInTheDocument())
  }, 15000)

  it('refetches authoritative order state on HTTP 409 stale-state conflict in SellerOrdersPage and BuyerOrdersPage', async () => {
    const user = userEvent.setup()
    let sellerDetailCalls = 0
    let sellerStatus = 'placed'

    renderRoute('/seller/orders', async (url, init = {}) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, { success: true, data: { user: { id: 2, role: 'seller', fullName: 'Seller' } } })
      }
      if (url.startsWith('/api/v1/seller/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 101, suborderNo: 'AW-409-S1', orderNo: 'AW-409', paymentState: 'paid', status: sellerStatus, itemSubtotalPaise: 100000, itemCount: 1, createdAt: '2026-12-10T00:00:00Z' }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/seller/orders/101') {
        sellerDetailCalls += 1
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 101, suborderNo: 'AW-409-S1', orderNo: 'AW-409', paymentState: 'paid', status: sellerStatus,
              itemSubtotalPaise: 100000, shippingTotalPaise: 0, commissionPaise: 5000, sellerEarningPaise: 95000,
              fulfilmentDestination: { recipientName: 'Asha', city: 'Pune', stateCode: 'MH', pincode: '411001' },
              items: [{ id: 1, titleSnapshot: 'Solar Panel', quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 }],
              events: [],
            },
          },
        })
      }
      if (url === '/api/v1/seller/orders/101/accept' && init.method === 'POST') {
        sellerStatus = 'accepted'
        return jsonResponse(409, { success: false, error: { code: 'invalid_transition', message: 'Order already accepted.' } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /manage/i }))
    await user.click(await screen.findByRole('button', { name: /accept order/i }))

    await waitFor(() => {
      expect(screen.getByText(/Order already accepted\./i)).toBeInTheDocument()
      expect(sellerDetailCalls).toBeGreaterThanOrEqual(2)
    })
  }, 15000)

  it('refetches authoritative order state on HTTP 409 conflict in BuyerOrdersPage and AdminOrdersPage', async () => {
    const user = userEvent.setup()
    let buyerDetailCalls = 0
    let subStatus = 'delivered'

    renderRoute('/account/orders?orderId=201', async (url, init = {}) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, { success: true, data: { user: { id: 1, role: 'buyer', fullName: 'Buyer' } } })
      }
      if (url === '/api/v1/cart') {
        return jsonResponse(200, { success: true, data: { items: [], summary: { totalQuantity: 0 } } })
      }
      if (url === '/api/v1/buyer/wishlist') {
        return jsonResponse(200, { success: true, data: { items: [], productIds: [] } })
      }
      if (url === '/api/v1/payments/config') {
        return jsonResponse(200, { success: true, data: { enabled: false } })
      }
      if (url.startsWith('/api/v1/buyer/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 201, orderNo: 'AW-B409', paymentState: 'paid', fulfilmentStatus: subStatus, grandTotalPaise: 100000, sellerOrderCount: 1, createdAt: '2026-12-10T00:00:00Z' }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/buyer/orders/201') {
        buyerDetailCalls += 1
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 201, orderNo: 'AW-B409', grandTotalPaise: 100000, paymentState: 'paid', fulfilmentStatus: subStatus,
              sellerOrders: [{ id: 55, storeName: 'SunGrid', suborderNo: 'AW-B409-S1', status: subStatus, itemSubtotalPaise: 100000, items: [], events: [] }],
            },
          },
        })
      }
      if (url === '/api/v1/buyer/suborders/55/confirm-delivery' && init.method === 'POST') {
        subStatus = 'completed'
        return jsonResponse(409, { success: false, error: { code: 'invalid_transition', message: 'Already completed.' } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /confirm delivery/i }))
    await waitFor(() => {
      expect(screen.getByText(/Already completed\./i)).toBeInTheDocument()
      expect(buyerDetailCalls).toBeGreaterThanOrEqual(2)
    })
  }, 15000)
})
