import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { AdminImageHistoryPage } from '@/pages/admin/AdminImageHistoryPage.jsx'
import { ImageVerifierDashboardPage } from '@/pages/imageVerifier/ImageVerifierDashboardPage.jsx'
import { ImageVerifierQueuePage } from '@/pages/imageVerifier/ImageVerifierQueuePage.jsx'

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

describe('Phase 4 Image Verifier Dashboard & Super Admin History Frontend', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders real database metrics on Image Verifier Overview and approves an image from the pending queue', async () => {
    const user = userEvent.setup()
    let approved = false

    const fetchMock = async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 10, email: 'iv@aminoweb.local', fullName: 'Verifier One', role: 'image_verifier', mustChangePassword: false } },
        })
      }
      if (url.endsWith('/api/v1/image-verifier/dashboard')) {
        return jsonResponse(200, {
          success: true,
          data: {
            status: 'active',
            pendingImagesCount: 4,
            approvedImagesCount: 12,
            rejectedImagesCount: 2,
            reviewedTodayCount: 3,
            totalPersonalReviews: 14,
          },
        })
      }
      if (url.includes('/api/v1/image-verifier/images?') && (!init.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: approved
              ? []
              : [
                  {
                    id: 71,
                    productId: 501,
                    productTitle: 'Solar Panel 550W',
                    productSku: 'SP-550',
                    productStatus: 'pending_review',
                    sellerId: 9,
                    sellerName: 'Seller A',
                    sellerBusinessName: 'SunVolt Energy Pvt Ltd',
                    categoryId: 1,
                    categoryName: 'Solar Panels',
                    brandName: 'SunVolt',
                    imageCount: 2,
                    isPrimary: true,
                    version: 1,
                    status: 'pending',
                    mimeType: 'image/png',
                    sizeBytes: 240000,
                    width: 1600,
                    height: 1600,
                    aspectRatio: '1:1',
                    sizeWarning: false,
                    createdAt: '2026-12-14T10:00:00.000Z',
                    contentUrl: '/api/v1/image-verifier/images/71/content',
                  },
                ],
            pagination: { page: 1, totalPages: 1, total: approved ? 0 : 1 },
            filterOptions: { categories: [{ id: 1, name: 'Solar Panels' }], sellers: [] },
            rejectionReasons: ['Blurry or pixelated image', 'Other'],
          },
        })
      }
      if (url.endsWith('/api/v1/image-verifier/images/71/approve') && init.method === 'POST') {
        approved = true
        return jsonResponse(200, { success: true, data: { image: { id: 71, version: 1, status: 'approved' } } })
      }
      return jsonResponse(404, { success: false })
    }

    const ov = renderWithAuth(<ImageVerifierDashboardPage />, fetchMock, '/image-verifier/dashboard')
    expect(await screen.findByText('Reviewed today')).toBeInTheDocument()
    expect(screen.getByText('Total personal reviews')).toBeInTheDocument()
    ov.unmount()

    renderWithAuth(<ImageVerifierQueuePage statusMode="pending" />, fetchMock, '/image-verifier/pending')
    expect(await screen.findByText('Solar Panel 550W')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /review/i }))
    expect(await screen.findByText(/inspect image #71/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /approve image/i }))
    await waitFor(() => expect(screen.getByText(/image #71 \(v1\) approved/i)).toBeInTheDocument())
  })

  it('renders Super Admin Image Verification History with filters and decision records', async () => {
    const fetchMock = async (url) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'admin@aminoweb.local', fullName: 'Super Admin', role: 'admin', mustChangePassword: false } },
        })
      }
      if (url.includes('/api/v1/admin/image-history')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [
              {
                id: 901,
                productImageId: 71,
                imageVersion: 2,
                productId: 501,
                productTitle: 'Solar Panel 550W',
                sellerId: 9,
                sellerBusinessName: 'SunVolt Energy Pvt Ltd',
                categoryId: 1,
                categoryName: 'Solar Panels',
                verifierId: 10,
                verifierName: 'Verifier One',
                verifierRole: 'image_verifier',
                decision: 'rejected',
                rejectionReason: 'Blurry or pixelated image',
                comments: 'Out of focus',
                metadata: { width: 1000, height: 1000, mimeType: 'image/png', sizeBytes: 180000 },
                reviewedAt: '2026-12-14T11:00:00.000Z',
                currentProductStatus: 'pending_review',
                isArchivedImage: true,
                contentUrl: '/api/v1/admin/products/501/images/71/content',
              },
            ],
            pagination: { page: 1, totalPages: 1, total: 1 },
            filterOptions: { categories: [], sellers: [], verifiers: [] },
          },
        })
      }
      return jsonResponse(404, { success: false })
    }

    renderWithAuth(<AdminImageHistoryPage />, fetchMock, '/admin/image-history')
    expect(await screen.findByText('Image Verification History')).toBeInTheDocument()
    expect(await screen.findByText('Solar Panel 550W')).toBeInTheDocument()
    expect(screen.getByText('Blurry or pixelated image')).toBeInTheDocument()
    expect(screen.getByText('Verifier One')).toBeInTheDocument()
  })
})
