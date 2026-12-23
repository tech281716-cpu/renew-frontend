import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { SellerProductEditorPage } from '@/pages/seller/SellerProductEditorPage.jsx'

const jsonResponse = (status, body) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })

describe('Phase 3 Seller Product Image Manager UI', () => {
  beforeAll(async () => {
    await import('@/pages/seller/SellerProductEditorPage.jsx')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders image policy, image metadata/statuses, <50KB warning, and triggers replace/primary actions', async () => {
    const user = userEvent.setup()
    let replaceCalled = false
    let primaryCalled = false

    const productState = {
      id: 10,
      title: 'Solar Panel 550W',
      sku: 'SP-550',
      categoryId: 1,
      brandId: 1,
      pricePaise: 1450000,
      stockOnHand: 10,
      reservedQty: 0,
      availableQty: 10,
      warrantyMonths: 120,
      capacityValue: 550,
      capacityUnit: 'W',
      shortSummary: 'Mono PERC',
      description: 'High efficiency monocrystalline solar module for commercial rooftops.',
      status: 'draft',
      isPublished: false,
      totalImageBytes: 180000,
      completeness: { readyToSubmit: true, missing: [], imagesCount: 2, specsCount: 1 },
      specifications: [{ id: 1, specKey: 'Power', specValue: '550', unit: 'W' }],
      subsidies: [],
      images: [
        {
          id: 101,
          altText: 'Front panel view',
          isPrimary: true,
          status: 'approved',
          version: 1,
          mimeType: 'image/webp',
          sizeBytes: 150000,
          width: 1600,
          height: 1600,
          sizeWarning: false,
          reviewNote: null,
        },
        {
          id: 102,
          altText: 'Side junction box',
          isPrimary: false,
          status: 'rejected',
          version: 1,
          mimeType: 'image/png',
          sizeBytes: 30000,
          width: 1000,
          height: 1000,
          sizeWarning: true,
          reviewNote: 'Watermark visible on corner',
        },
      ],
    }

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init = {}) => {
        if (url === '/api/v1/auth/me') {
          return jsonResponse(200, {
            success: true,
            data: {
              user: { id: 2, email: 'seller@example.com', fullName: 'Seller A', role: 'seller', status: 'active' },
              sellerProfile: { id: 11, storeName: 'SunVolt', businessName: 'SunVolt Pvt Ltd', kycStatus: 'approved' },
            },
          })
        }
        if (url === '/api/v1/seller/notifications?page=1&pageSize=20') {
          return jsonResponse(200, { success: true, data: { items: [], unreadCount: 0 } })
        }
        if (url === '/api/v1/seller/catalog-options') {
          return jsonResponse(200, {
            success: true,
            data: { categories: [{ id: 1, name: 'Solar Panels' }], brands: [{ id: 1, name: 'SunPeak' }], subsidies: [] },
          })
        }
        if (url === '/api/v1/seller/products/10' && (!init.method || init.method === 'GET')) {
          return jsonResponse(200, { success: true, data: productState })
        }
        if (url === '/api/v1/seller/products/10/images/102/replace' && init.method === 'POST') {
          replaceCalled = true
          productState.images[1] = {
            ...productState.images[1],
            id: 103,
            status: 'pending',
            version: 2,
            reviewNote: null,
            sizeWarning: false,
            sizeBytes: 220000,
          }
          return jsonResponse(200, { success: true, data: productState })
        }
        if (url === '/api/v1/seller/products/10/images/103' && init.method === 'PATCH') {
          primaryCalled = true
          return jsonResponse(200, { success: true, data: productState })
        }
        return jsonResponse(404, { success: false })
      }),
    )

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/seller/products/10']}>
          <AuthProvider>
            <Routes>
              <Route path="/seller/products/:id" element={<SellerProductEditorPage />} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText(/4\. Product images \(2 \/ 5\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Watermark visible on corner/i)).toBeInTheDocument()
    expect(screen.getByText(/< 50 KB/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Browse Images/i })).toBeInTheDocument()

    const replaceInput = screen.getByLabelText(/Replacement product image file/i)
    const replaceBtns = screen.getAllByRole('button', { name: /Replace/i })
    await user.click(replaceBtns[1])
    const validFile = new File([new Uint8Array(100_000)], 'clean-side.webp', { type: 'image/webp' })
    await user.upload(replaceInput, validFile)

    await waitFor(() => expect(replaceCalled).toBe(true))
    expect(await screen.findByText(/v2/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Set primary/i }))
    await waitFor(() => expect(primaryCalled).toBe(true))
  })
})
