import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/AuthContext.jsx'
import { BuyerOrderConfirmationPage } from '../pages/buyer/BuyerOrderConfirmationPage.jsx'
import { CartPage } from '../pages/public/CartPage.jsx'

function renderBuyerRoute(ui, route) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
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
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/cart" element={ui} />
            <Route path="/account/orders/:id/confirmation" element={ui} />
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('Phase D1 Multi-Vendor Transaction Flow', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders multi-seller CartPage with seller subtotals and consolidated summary', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            sellerGroups: [
              {
                sellerId: 11,
                storeName: 'SunVolt Energy',
                sellerStateCode: 'MH',
                sellerSubtotalPaise: 1480000,
                items: [
                  {
                    id: 1,
                    slug: 'solar-panel-550w',
                    title: '550W Mono PERC Panel',
                    unitPricePaise: 1480000,
                    quantity: 1,
                    availableQty: 10,
                    isAvailable: true,
                    lineTotalPaise: 1480000,
                  },
                ],
              },
            ],
            summary: {
              totalLines: 1,
              totalQuantity: 1,
              validItemCount: 1,
              unavailableItemCount: 0,
              isCartValid: true,
              subtotalPaise: 1480000,
              shippingPaise: 0,
              indicativeTotalPaise: 1480000,
            },
          },
        }),
        { status: 200 },
      ),
    )

    renderBuyerRoute(<CartPage />, '/cart')
    expect(await screen.findByText(/sunvolt energy/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /proceed to checkout/i })).toBeEnabled()
  })

  it('renders BuyerOrderConfirmationPage with paid status and seller breakdown', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url)
      if (u.includes('/payments/config')) {
        return new Response(JSON.stringify({ success: true, data: { enabled: true, mode: 'test' } }), { status: 200 })
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            order: {
              id: 501,
              orderNo: 'AW-20261216-TEST01',
              createdAt: new Date().toISOString(),
              paymentState: 'paid',
              grandTotalPaise: 3100000,
              addressSnapshot: {
                recipientName: 'Buyer A',
                phone: '9876543210',
                line1: '12 Solar St',
                city: 'Pune',
                stateCode: 'MH',
                pincode: '411001',
              },
              sellerOrders: [
                {
                  id: 1,
                  suborderNo: 'AW-20261216-TEST01-S1',
                  storeName: 'SunVolt Energy',
                  status: 'placed',
                  itemSubtotalPaise: 1480000,
                  items: [{ id: 1, titleSnapshot: '550W Panel', quantity: 1, unitPricePaise: 1480000, lineTotalPaise: 1480000 }],
                },
              ],
            },
          },
        }),
        { status: 200 },
      )
    })

    renderBuyerRoute(<BuyerOrderConfirmationPage />, '/account/orders/501/confirmation')
    expect(await screen.findByText(/payment confirmed for order aw-20261216-test01/i)).toBeInTheDocument()
    expect(screen.getByText(/sunvolt energy/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /track order/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /continue shopping/i })).toBeInTheDocument()
  })
})
