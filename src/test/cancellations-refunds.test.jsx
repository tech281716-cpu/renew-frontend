import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { AdminRefundsPage } from '@/pages/admin/AdminRefundsPage.jsx'
import { BuyerOrdersPage } from '@/pages/buyer/BuyerOrdersPage.jsx'

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderWithAuth(ui, fetchImpl, initialEntry = '/') {
  globalThis.fetch = vi.fn(fetchImpl)
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('Phase 5 Buyer Cancellation & Admin Refund Management UI', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('allows buyer to cancel an eligible paid seller order and shows refund summary', async () => {
    const user = userEvent.setup()
    let suborderCancelled = false

    const fetchMock = async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'buyer@example.com', fullName: 'Buyer One', role: 'buyer' } },
        })
      }
      if (url.endsWith('/api/v1/payments/config')) {
        return jsonResponse(200, { success: true, data: { configured: true } })
      }
      if (url.includes('/api/v1/buyer/orders?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [
              { id: 500, orderNo: 'AW-ORD-500', grandTotalPaise: 300000, paymentState: 'paid', fulfilmentStatus: 'placed', createdAt: '2026-12-15T00:00:00Z' },
            ],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url.endsWith('/api/v1/buyer/orders/500')) {
        return jsonResponse(200, {
          success: true,
          data: {
            order: {
              id: 500,
              orderNo: 'AW-ORD-500',
              grandTotalPaise: 300000,
              paymentState: 'paid',
              fulfilmentStatus: suborderCancelled ? 'in_progress' : 'placed',
              canCancel: !suborderCancelled,
              refundSummary: suborderCancelled
                ? { obligatedPaise: 100000, confirmedRefundedPaise: 0, pendingRefundPaise: 0, outstandingPaise: 100000 }
                : { obligatedPaise: 0, confirmedRefundedPaise: 0, pendingRefundPaise: 0, outstandingPaise: 0 },
              refunds: [],
              sellerOrders: [
                {
                  id: 601,
                  suborderNo: 'AW-ORD-500-S10',
                  storeName: 'SunVolt Store',
                  status: suborderCancelled ? 'cancelled' : 'placed',
                  canCancel: !suborderCancelled,
                  itemSubtotalPaise: 100000,
                  shippingTotalPaise: 0,
                  items: [{ id: 1, titleSnapshot: 'Solar Panel', quantity: 1, unitPricePaise: 100000, lineTotalPaise: 100000 }],
                  events: [],
                },
              ],
            },
          },
        })
      }
      if (url.endsWith('/api/v1/buyer/suborders/601/cancel') && init.method === 'POST') {
        suborderCancelled = true
        return jsonResponse(200, {
          success: true,
          data: { suborderNo: 'AW-ORD-500-S10', status: 'cancelled', restoration: { refundAmountPaise: 100000 } },
        })
      }
      return jsonResponse(404, { success: false })
    }

    renderWithAuth(<BuyerOrdersPage />, fetchMock, '/account/orders?orderId=500')
    expect(await screen.findByText('SunVolt Store')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /cancel seller order/i }))
    expect(await screen.findByText(/cancel this seller order/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }))
    await waitFor(() => expect(screen.getByText(/refund summary & timeline/i)).toBeInTheDocument())
  })

  it('renders Admin Refund Management and initiates a pending obligation refund', async () => {
    const user = userEvent.setup()
    let initiated = false

    const fetchMock = async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 5, email: 'admin@example.com', fullName: 'Super Admin', role: 'admin' } },
        })
      }
      if (url.includes('/api/v1/admin/refunds?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            obligations: [
              {
                id: 1,
                orderId: 500,
                orderNo: 'AW-ORD-500',
                suborderNo: 'AW-ORD-500-S10',
                storeName: 'SunVolt Store',
                amountPaise: 100000,
                reason: 'Cancelled by buyer',
                status: initiated ? 'refunded' : 'pending',
                cancelledRole: 'buyer',
                providerPaymentId: 'pay_rzp_500',
                paymentAmountPaise: 300000,
                paymentRefundedPaise: initiated ? 100000 : 0,
              },
            ],
            refunds: [],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url.endsWith('/api/v1/admin/refund-obligations/1/initiate') && init.method === 'POST') {
        initiated = true
        return jsonResponse(200, {
          success: true,
          data: { refund: { id: 1, receipt: 'RF-500-O1-A1', status: 'processed' } },
        })
      }
      return jsonResponse(404, { success: false })
    }

    renderWithAuth(<AdminRefundsPage />, fetchMock, '/admin/refunds')
    expect(await screen.findByText('Refund Management')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /initiate refund/i }))
    expect(await screen.findByText(/initiate razorpay refund/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirm refund initiation/i }))
    await waitFor(() => expect(screen.getByText(/refund initiated/i)).toBeInTheDocument())
  })
})
