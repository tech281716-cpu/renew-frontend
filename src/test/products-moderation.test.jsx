import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { inrToPaise } from '@/utils/format.js'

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

describe('Phase 10A seller product management and admin moderation UI', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('converts INR inputs accurately to integer paise and creates a product draft', async () => {
    expect(inrToPaise('14500.50')).toBe(1450050)
    expect(inrToPaise('-10')).toBeNull()

    const sellerAuth = {
      user: { id: 1, email: 'seller@example.com', fullName: 'Seller A', role: 'seller', status: 'active' },
      sellerProfile: { id: 11, storeName: 'Alpha Solar', kycStatus: 'approved' },
    }
    const createdProduct = {
      id: 77,
      title: 'AminoSolar 550W Panel',
      sku: 'AM-550',
      categoryId: 1,
      brandId: 1,
      pricePaise: 1450050,
      stockOnHand: 10,
      reservedQty: 0,
      availableQty: 10,
      warrantyMonths: 120,
      status: 'draft',
      isPublished: false,
      completeness: { readyToSubmit: false, missing: ['images', 'specifications'] },
      images: [],
      specifications: [],
      subsidies: [],
    }

    let postedBody = null
    renderRoute('/seller/products/new', (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(200, { success: true, data: sellerAuth })
      if (url.endsWith('/api/v1/seller/catalog-options')) {
        return jsonResponse(200, {
          success: true,
          data: {
            categories: [{ id: 1, name: 'Solar Panels' }],
            brands: [{ id: 1, name: 'SunPeak' }],
            subsidies: [],
          },
        })
      }
      if (url.endsWith('/api/v1/seller/products') && init.method === 'POST') {
        postedBody = JSON.parse(init.body)
        return jsonResponse(201, { success: true, data: createdProduct })
      }
      if (url.endsWith('/api/v1/seller/products/77')) {
        return jsonResponse(200, { success: true, data: createdProduct })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    const user = userEvent.setup()
    await waitFor(() => expect(screen.getByLabelText(/Product title/i)).toBeInTheDocument())
    await user.type(screen.getByLabelText(/Product title/i), 'AminoSolar 550W Panel')
    await user.type(screen.getByLabelText(/Seller SKU/i), 'am-550')
    await user.selectOptions(screen.getByLabelText(/Category/i), '1')
    await user.type(screen.getByLabelText(/Selling price/i), '14500.50')
    await user.type(screen.getByLabelText(/Detailed description/i), 'High efficiency 550W PV')
    await user.click(screen.getByRole('button', { name: /Create draft/i }))

    await waitFor(() => expect(postedBody).not.toBeNull())
    expect(postedBody.pricePaise).toBe(1450050)
    expect(postedBody.sku).toBe('AM-550')
  }, 15000)

  it('allows admin to inspect and approve a pending product with confirmation dialog', async () => {
    const adminAuth = {
      user: { id: 9, email: 'admin@aminoweb.local', fullName: 'Admin', role: 'admin', status: 'active' },
      sellerProfile: null,
    }
    let productState = {
      id: 77,
      title: 'AminoSolar 550W Panel',
      sku: 'AM-550',
      storeName: 'Alpha Solar',
      sellerEmail: 'seller@example.com',
      sellerKycStatus: 'approved',
      sellerUserStatus: 'active',
      categoryName: 'Solar Panels',
      categoryActive: true,
      brandName: 'SunPeak',
      pricePaise: 1450050,
      stockOnHand: 10,
      reservedQty: 0,
      availableQty: 10,
      description: 'High efficiency 550W monocrystalline PERC solar module.',
      status: 'pending_review',
      isPublished: false,
      updatedAt: '2026-12-07T12:00:00.000Z',
      images: [{ id: 1, altText: 'Panel', isPrimary: true }],
      specifications: [{ id: 1, specKey: 'Rated Power', specValue: '550', unit: 'W' }],
      subsidies: [],
    }

    renderRoute('/admin/products/77', (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) return jsonResponse(200, { success: true, data: adminAuth })
      if (url.endsWith('/api/v1/admin/products/77')) return jsonResponse(200, { success: true, data: productState })
      if (url.endsWith('/api/v1/admin/products/77/approve') && init.method === 'POST') {
        productState = { ...productState, status: 'approved' }
        return jsonResponse(200, { success: true, data: productState })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    const user = userEvent.setup()
    await waitFor(() => expect(screen.getByRole('button', { name: /Approve product/i })).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: /Approve product/i }))
    await user.click(screen.getByRole('button', { name: /Confirm approval/i }))

    await waitFor(() => expect(screen.getByText(/Product approve completed/i)).toBeInTheDocument())
  })
})
