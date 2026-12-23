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

describe('Phase 11B Razorpay customer payment and admin reconciliation UI', () => {
  afterEach(() => {
    cleanup()
    delete window.Razorpay
    vi.unstubAllGlobals()
  })

  it('invokes Razorpay checkout on Pay Now, verifies capture with backend, and updates order to paid', async () => {
    const user = userEvent.setup()
    let paymentState = 'created'

    window.Razorpay = function MockRazorpay(opts) {
      this.open = () => {
        opts.handler({
          razorpay_order_id: opts.order_id,
          razorpay_payment_id: 'pay_rzp_ui_1',
          razorpay_signature: 'sig_ui_1234567890abcdef',
        })
      }
      this.on = () => {}
    }

    renderRoute('/account/orders?orderId=1', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer A', role: 'buyer', status: 'active' } },
        })
      }
      if (url === '/api/v1/payments/config') {
        return jsonResponse(200, { success: true, data: { provider: 'razorpay', mode: 'test', configured: true, keyId: 'rzp_test_123' } })
      }
      if (url.startsWith('/api/v1/buyer/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 1, orderNo: 'AW-20261208-0001', createdAt: new Date().toISOString(), paymentState, sellerOrderCount: 1, grandTotalPaise: 3000000 }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/buyer/orders/1') {
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 1,
              orderNo: 'AW-20261208-0001',
              paymentState,
              grandTotalPaise: 3000000,
              canCancel: paymentState === 'created',
              reservations: [{ productId: 101, quantity: 2, status: paymentState === 'paid' ? 'consumed' : 'active', expiresAt: new Date(Date.now() + 900000).toISOString() }],
              sellerOrders: [{ id: 1, storeName: 'SunVolt', suborderNo: 'AW-20261208-0001-S11', status: paymentState === 'paid' ? 'placed' : 'awaiting_payment', itemSubtotalPaise: 3000000, items: [] }],
            },
          },
        })
      }
      if (url === '/api/v1/buyer/orders/1/payment/initiate' && init.method === 'POST') {
        return jsonResponse(200, {
          success: true,
          data: { keyId: 'rzp_test_123', provider: 'razorpay', mode: 'test', orderId: 1, orderNo: 'AW-20261208-0001', providerOrderId: 'order_rzp_1001', amountPaise: 3000000, currency: 'INR' },
        })
      }
      if (url === '/api/v1/payments/verify' && init.method === 'POST') {
        paymentState = 'paid'
        return jsonResponse(200, { success: true, data: { verification: { outcome: 'paid', paymentState: 'paid' } } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    const payBtn = await screen.findByRole('button', { name: /pay now/i }, { timeout: 3000 })
    await user.click(payBtn)
    await waitFor(() => expect(screen.getByText(/payment verified and order confirmed/i)).toBeInTheDocument())
  })

  it('allows admin to inspect and reconcile a test-mode payment without manual mark-paid bypass', async () => {
    const user = userEvent.setup()

    renderRoute('/admin/payments', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 9, email: 'admin@aminoweb.local', fullName: 'Admin', role: 'admin', status: 'active' } },
        })
      }
      if (url.startsWith('/api/v1/admin/payments?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 1, orderNo: 'AW-20261208-0001', provider: 'razorpay', providerOrderId: 'order_rzp_1001', providerPaymentId: null, amountPaise: 3000000, status: 'pending', isTestMode: true, createdAt: new Date().toISOString() }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/admin/payments/1/reconcile' && init.method === 'POST') {
        return jsonResponse(200, { success: true, data: { reconciled: true, outcome: 'paid' } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /inspect/i }, { timeout: 3000 }))
    await user.type(screen.getByPlaceholderText(/reconciliation reason/i), 'Verified capture in Razorpay dashboard')
    await user.click(screen.getByRole('button', { name: /verify with razorpay/i }))
    await waitFor(() => expect(screen.getByText(/reconciliation complete/i)).toBeInTheDocument())
  })
})
