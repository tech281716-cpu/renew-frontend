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

describe('Phase 5 Wishlist, Verified Reviews, Moderation, and Advanced Filters Frontend', () => {
  beforeAll(async () => {
    await Promise.all([
      import('@/pages/public/ProductDetailPage.jsx'),
      import('@/pages/public/CatalogPage.jsx'),
    ])
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders buyer wishlist with unavailable product notice and allows removal', async () => {
    const user = userEvent.setup()
    let items = [
      {
        id: 1,
        productId: 501,
        slug: 'solar-panel-550w',
        title: 'Solar Panel 550W Mono',
        pricePaise: 1450000,
        categoryName: 'Solar Panels',
        storeName: 'GreenWatt Store',
        isVisible: true,
        isPurchasable: true,
        availableQty: 10,
        availability: { kind: 'in_stock', label: '10 available' },
        primaryImageUrl: null,
      },
      {
        id: 2,
        productId: 502,
        slug: 'retired-inverter',
        title: 'Retired Inverter 3kW',
        pricePaise: 3200000,
        categoryName: 'Inverters',
        storeName: 'GreenWatt Store',
        isVisible: false,
        isPurchasable: false,
        availableQty: 0,
        availability: { kind: 'unavailable', label: 'Currently unavailable' },
        primaryImageUrl: null,
      },
    ]

    renderRoute('/account/wishlist', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 101, role: 'buyer', fullName: 'Asha Buyer', email: 'asha@example.com' } },
        })
      }
      if (url === '/api/v1/cart') {
        return jsonResponse(200, { success: true, data: { items: [], summary: { totalQuantity: 0 } } })
      }
      if (url === '/api/v1/buyer/wishlist') {
        return jsonResponse(200, { success: true, data: { items, productIds: items.map((i) => i.productId) } })
      }
      if (url === '/api/v1/buyer/wishlist/501' && init?.method === 'DELETE') {
        items = items.filter((i) => i.productId !== 501)
        return jsonResponse(200, { success: true, data: { removed: true, productId: 501 } })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    expect(await screen.findByText('Solar Panel 550W Mono')).toBeInTheDocument()
    expect(screen.getByText('Retired Inverter 3kW')).toBeInTheDocument()
    expect(screen.getByText(/currently unpublished or unavailable/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Remove Solar Panel 550W Mono from wishlist/i }))

    await waitFor(() => {
      expect(screen.queryByText('Solar Panel 550W Mono')).not.toBeInTheDocument()
    })
  })

  it('displays verified reviews and allows eligible buyer to submit a review on ProductDetailPage', async () => {
    const user = userEvent.setup()
    let createdReview = null

    renderRoute('/products/solar-panel-550w', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 101, role: 'buyer', fullName: 'Asha Buyer', email: 'asha@example.com' } },
        })
      }
      if (url === '/api/v1/cart') {
        return jsonResponse(200, { success: true, data: { items: [], summary: { totalQuantity: 0 } } })
      }
      if (url === '/api/v1/buyer/wishlist') {
        return jsonResponse(200, { success: true, data: { items: [], productIds: [] } })
      }
      if (url === '/api/v1/catalog/products/solar-panel-550w') {
        return jsonResponse(200, {
          success: true,
          data: {
            id: 501,
            slug: 'solar-panel-550w',
            title: 'Solar Panel 550W Mono',
            shortSummary: 'High efficiency mono-PERC panel',
            description: 'Detailed description',
            pricePaise: 1450000,
            warrantyMonths: 120,
            availableQty: 12,
            isPurchasable: true,
            categoryName: 'Solar Panels',
            categorySlug: 'solar-panels',
            storeName: 'GreenWatt Store',
            sellerStateCode: 'MH',
            images: [],
            specifications: [],
            approvedSubsidies: [],
            relatedProducts: [],
            avgRating: createdReview ? 5 : 0,
            reviewCount: createdReview ? 1 : 0,
          },
        })
      }
      if (url === '/api/v1/catalog/products/solar-panel-550w/reviews') {
        return jsonResponse(200, {
          success: true,
          data: {
            summary: { avgRating: createdReview ? 5 : 0, reviewCount: createdReview ? 1 : 0 },
            items: createdReview ? [createdReview] : [],
          },
        })
      }
      if (url === '/api/v1/buyer/products/501/review-eligibility') {
        return jsonResponse(200, {
          success: true,
          data: {
            eligible: !createdReview,
            verifiedPurchase: true,
            hasReviewed: Boolean(createdReview),
            myReview: createdReview,
          },
        })
      }
      if (url === '/api/v1/buyer/products/501/reviews' && init?.method === 'POST') {
        const body = JSON.parse(init.body)
        createdReview = {
          id: 901,
          rating: body.rating,
          title: body.title,
          comment: body.comment,
          buyerName: 'Asha Buyer',
          verifiedPurchase: true,
          createdAt: '2026-12-11T10:00:00.000Z',
        }
        return jsonResponse(201, { success: true, data: { review: createdReview } })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    expect(await screen.findByText('Write a verified purchase review')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Review title'), 'Excellent efficiency')
    await user.type(screen.getByLabelText('Feedback'), 'Produces peak wattage cleanly.')
    await user.click(screen.getByRole('button', { name: /Submit review/i }))

    expect(await screen.findByText('Excellent efficiency')).toBeInTheDocument()
    expect(screen.getByText('By Asha Buyer')).toBeInTheDocument()
  })

  it('renders rating & specification filters on CatalogPage', async () => {
    renderRoute('/products', async (url) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 101, role: 'buyer', fullName: 'Asha Buyer', email: 'asha@example.com' } },
        })
      }
      if (url === '/api/v1/cart') {
        return jsonResponse(200, { success: true, data: { items: [], summary: { totalQuantity: 0 } } })
      }
      if (url === '/api/v1/buyer/wishlist') {
        return jsonResponse(200, { success: true, data: { items: [], productIds: [] } })
      }
      if (url === '/api/v1/catalog/categories') {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url === '/api/v1/catalog/brands') {
        return jsonResponse(200, { success: true, data: { items: [] } })
      }
      if (url.startsWith('/api/v1/catalog/products')) {
        return jsonResponse(200, {
          success: true,
          data: { items: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 } },
        })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    expect(await screen.findByLabelText('Filter by minimum rating')).toBeInTheDocument()
    expect(screen.getByLabelText('Filter by specification name')).toBeInTheDocument()
    expect(screen.getByLabelText('Filter by specification value')).toBeInTheDocument()
  })

  it('allows admin to moderate reviews on AdminReviewsPage', async () => {
    const user = userEvent.setup()
    let revStatus = 'published'

    renderRoute('/admin/reviews', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 301, role: 'admin', fullName: 'Super Admin', email: 'admin@example.com' } },
        })
      }
      if (url.startsWith('/api/v1/admin/reviews') && (!init?.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [
              {
                id: 77,
                productTitle: 'Solar Panel 550W Mono',
                buyerName: 'Asha Buyer',
                rating: 5,
                title: 'Great output',
                comment: 'Works as rated',
                status: revStatus,
                moderationNote: null,
                createdAt: '2026-12-11T10:00:00.000Z',
              },
            ],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
          },
        })
      }
      if (url === '/api/v1/admin/reviews/77/moderate' && init?.method === 'PATCH') {
        revStatus = 'hidden'
        return jsonResponse(200, { success: true, data: { reviewId: 77, status: 'hidden' } })
      }
      return jsonResponse(404, { success: false, error: { message: 'Not found' } })
    })

    expect(await screen.findByText('Great output')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Hide$/i }))
    await user.type(screen.getByLabelText(/Moderation note/i), 'Duplicate spam report')
    await user.click(screen.getByRole('button', { name: /Confirm Hide/i }))

    expect(await screen.findByText(/Review marked as hidden/i)).toBeInTheDocument()
  })
})
