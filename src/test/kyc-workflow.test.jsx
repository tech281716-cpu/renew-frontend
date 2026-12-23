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

describe('Phase 9 seller verification and admin approval UI', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('allows seller to save business details and submit complete verification', async () => {
    const user = userEvent.setup()
    let submitted = false

    renderRoute('/seller/verification', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 1, email: 'seller@example.com', fullName: 'Seller A', role: 'seller', status: 'active' },
            sellerProfile: { id: 11, storeName: 'Alpha Solar', businessName: 'Alpha Solar Pvt Ltd', kycStatus: submitted ? 'submitted' : 'draft' },
          },
        })
      }
      if (url === '/api/v1/seller/verification') {
        return jsonResponse(200, {
          success: true,
          data: {
            kycStatus: submitted ? 'submitted' : 'draft',
            isEditable: !submitted,
            business: {
              storeName: 'Alpha Solar',
              businessName: 'Alpha Solar Pvt Ltd',
              businessType: 'private_limited',
              gstin: '',
              stateCode: 'MH',
              serviceRegion: 'Pune',
              supportEmail: 'ops@alpha.in',
              supportPhone: '+91 9876543210',
            },
            profileCompleteness: { completed: 7, total: 7, isComplete: true },
            completeness: { completedFieldsCount: 7, totalFieldsCount: 7, completedDocsCount: 4, totalDocsCount: 4, readyToSubmit: true },
            requiredDocuments: [{ docType: 'gst_certificate', label: 'GST Registration Certificate (sample)' }],
            documents: [{ id: 1, docType: 'gst_certificate', originalFilename: 'gst.pdf', status: 'pending' }],
            availableCategories: [{ id: 1, name: 'Solar Panels', slug: 'solar-panels', description: 'PV modules' }],
            categoryRequests: [],
            approvedCategories: [],
          },
        })
      }
      if (url === '/api/v1/seller/verification/submit' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        expect(body.categoryIds).toEqual([1])
        submitted = true
        return jsonResponse(200, { success: true, data: { kycStatus: 'submitted', isEditable: false } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    const catCheckbox = await screen.findByRole('checkbox', { name: /solar panels/i }, { timeout: 3000 })
    await user.click(catCheckbox)
    const submitBtn = await screen.findByRole('button', { name: /submit application/i }, { timeout: 3000 })
    expect(submitBtn).toBeEnabled()
    await user.click(submitBtn)
    await waitFor(() => expect(screen.getByText(/submitted for administrator review/i)).toBeInTheDocument())
  })

  it('allows admin to review and approve a submitted seller with confirmation dialog', async () => {
    const user = userEvent.setup()
    let approved = false

    renderRoute('/admin/sellers', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 9, email: 'admin@aminoweb.local', fullName: 'Admin', role: 'admin', status: 'active' } },
        })
      }
      if (url.startsWith('/api/v1/admin/sellers?')) {
        return jsonResponse(200, {
          success: true,
          data: {
            items: [{ id: 11, storeName: 'Alpha Solar', businessName: 'Alpha Solar Pvt Ltd', email: 'seller@example.com', stateCode: 'MH', kycStatus: approved ? 'approved' : 'submitted' }],
            pagination: { page: 1, totalPages: 1, total: 1 },
          },
        })
      }
      if (url === '/api/v1/admin/sellers/11') {
        return jsonResponse(200, {
          success: true,
          data: {
            seller: {
              id: 11,
              storeName: 'Alpha Solar',
              businessName: 'Alpha Solar Pvt Ltd',
              ownerName: 'Seller A',
              email: 'seller@example.com',
              stateCode: 'MH',
              kycStatus: approved ? 'approved' : 'submitted',
              kycSubmissionVersion: 1,
              userStatus: 'active',
              completeness: { completedFieldsCount: 7, totalFieldsCount: 7, completedDocsCount: 4, totalDocsCount: 4, readyToSubmit: true },
              documents: [{ id: 1, docType: 'gst_certificate', originalFilename: 'gst.pdf', status: approved ? 'approved' : 'pending' }],
              categoryRequests: [{ id: 10, categoryId: 1, categoryName: 'Solar Panels', requestType: 'initial', status: approved ? 'approved' : 'pending' }],
              categoryPermissions: [],
            },
          },
        })
      }
      if (url === '/api/v1/admin/sellers/11/approve' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        expect(body.expectedSubmissionVersion).toBe(1)
        expect(body.categoryDecisions).toEqual([{ categoryId: 1, decision: 'approved' }])
        approved = true
        return jsonResponse(200, { success: true, data: { seller: { id: 11, kycStatus: 'approved' } } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    await user.click(await screen.findByRole('button', { name: /^review$/i }, { timeout: 3000 }))
    await user.click(await screen.findByRole('button', { name: /approve application/i }))
    await user.click(await screen.findByRole('button', { name: /confirm approval/i }))
    await waitFor(() => expect(screen.getByText(/seller approved and category permissions granted/i)).toBeInTheDocument())
  })

  it('enables Upload button to trigger file selection, rejects oversized files, and uploads valid KYC documents', async () => {
    const user = userEvent.setup()
    let uploadedDocs = []

    renderRoute('/seller/verification', async (url, init) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: {
            user: { id: 1, email: 'seller@example.com', fullName: 'Seller A', role: 'seller', status: 'active' },
            sellerProfile: { id: 11, storeName: 'Alpha Solar', businessName: 'Alpha Solar Pvt Ltd', kycStatus: 'draft' },
          },
        })
      }
      if (url === '/api/v1/seller/verification') {
        return jsonResponse(200, {
          success: true,
          data: {
            kycStatus: 'draft',
            isEditable: true,
            business: {
              storeName: 'Alpha Solar',
              businessName: 'Alpha Solar Pvt Ltd',
              businessType: 'private_limited',
              gstin: '',
              stateCode: 'MH',
              serviceRegion: 'Pune',
              supportEmail: 'ops@alpha.in',
              supportPhone: '+91 9876543210',
            },
            profileCompleteness: { completed: 7, total: 7, isComplete: true },
            completeness: { completedFieldsCount: 7, totalFieldsCount: 7, completedDocsCount: uploadedDocs.length, totalDocsCount: 1, readyToSubmit: uploadedDocs.length === 1 },
            requiredDocuments: [{ docType: 'gst_certificate', label: 'GST Registration Certificate (sample)' }],
            documents: uploadedDocs,
            availableCategories: [{ id: 1, name: 'Solar Panels', slug: 'solar-panels', description: 'PV modules' }],
            categoryRequests: [],
            approvedCategories: [],
          },
        })
      }
      if (url === '/api/v1/seller/verification/documents' && init.method === 'POST') {
        expect(init.body).toBeInstanceOf(FormData)
        expect(init.body.get('docType')).toBe('gst_certificate')
        uploadedDocs = [{ id: 77, docType: 'gst_certificate', originalFilename: 'gst.pdf', status: 'pending' }]
        return jsonResponse(201, { success: true, data: { document: uploadedDocs[0], documents: uploadedDocs } })
      }
      return jsonResponse(200, { success: true, data: {} })
    })

    const uploadBtn = await screen.findByRole('button', { name: /^upload$/i }, { timeout: 3000 })
    expect(uploadBtn).toBeEnabled()

    const fileInput = screen.getByLabelText(/gst registration certificate \(sample\) file/i)
    const inputClickSpy = vi.spyOn(fileInput, 'click')
    await user.click(uploadBtn)
    expect(inputClickSpy).toHaveBeenCalledTimes(1)

    // Oversized (>2 MB) rejected client-side immediately
    const bigFile = new File([new Uint8Array(2 * 1024 * 1024 + 10)], 'huge.pdf', { type: 'application/pdf' })
    await user.upload(fileInput, bigFile)
    expect(await screen.findByText(/must not exceed 2 mb/i)).toBeInTheDocument()

    // Valid file selected via input then submitted via Upload button
    const validFile = new File(['%PDF-1.4\n%%EOF\n'], 'gst.pdf', { type: 'application/pdf' })
    await user.upload(fileInput, validFile)
    await user.click(uploadBtn)
    await waitFor(() => expect(screen.getByText(/sample kyc document uploaded/i)).toBeInTheDocument())
    expect(await screen.findByRole('button', { name: /^replace$/i })).toBeEnabled()
  })
})
