import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/AuthContext.jsx'
import { SellerEarningsPage } from '../pages/seller/SellerEarningsPage.jsx'

function renderSeller(ui, route = '/seller/earnings') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const authValue = {
    isAuthenticated: true,
    isLoading: false,
    role: 'seller',
    user: { id: 3, fullName: 'SunVolt Seller', email: 'seller@example.com', role: 'seller' },
    login: vi.fn(),
    logout: vi.fn(),
    refreshMe: vi.fn(),
  }
  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('Phase D3 SellerEarningsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides commission card when commission is disabled and historical commission is zero', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            ledgerImplemented: false,
            settlementImplemented: false,
            commissionEnabled: false,
            totalSuborders: 1,
            paidOrderGrossPaise: 1480000,
            commissionPaise: 0,
            effectiveNetEarningsPaise: 1480000,
            cancelledOrderPaise: 0,
            obligatedRefundPaise: 0,
            confirmedRefundedPaise: 0,
            outstandingRefundPaise: 0,
            items: [],
            pagination: { page: 1, totalPages: 1, total: 0 },
            note: 'Bank settlement and payouts are not yet enabled.',
          },
        }),
        { status: 200 },
      ),
    )

    renderSeller(<SellerEarningsPage />)
    expect(await screen.findByText(/effective net earnings/i)).toBeInTheDocument()
    expect(screen.queryByText(/platform commission/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /withdraw/i })).not.toBeInTheDocument()
  })
})
