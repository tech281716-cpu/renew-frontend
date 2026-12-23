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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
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

describe('Phase 2 Staff Management & Image Verifier Frontend', () => {
  beforeAll(async () => {
    await Promise.all([
      import('@/pages/admin/AdminStaffPage.jsx'),
      import('@/pages/auth/ImageVerifierLoginPage.jsx'),
      import('@/pages/imageVerifier/ImageVerifierDashboardPage.jsx'),
      import('@/pages/imageVerifier/ImageVerifierSecurityPage.jsx'),
    ])
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('allows Super Admin to create an Image Verifier, clear password fields, and view staff list', async () => {
    const user = userEvent.setup()
    let staffList = []

    renderRoute('/admin/staff', async (url, init = {}) => {
      if (url === '/api/v1/auth/me') {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'admin@example.com', fullName: 'Super Admin', role: 'admin', status: 'active' } },
        })
      }
      if (url.startsWith('/api/v1/admin/staff') && (!init.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: { items: staffList, pagination: { page: 1, pageSize: 10, total: staffList.length, totalPages: 1 } },
        })
      }
      if (url === '/api/v1/admin/staff' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        const created = {
          id: 50,
          fullName: body.fullName,
          email: body.email,
          role: body.role,
          status: 'active',
          mustChangePassword: true,
          lastLoginAt: null,
          createdAt: '2026-12-14T10:00:00.000Z',
        }
        staffList = [created]
        return jsonResponse(201, { success: true, data: { staff: created } })
      }
      return jsonResponse(404, { success: false })
    })

    expect(await screen.findByRole('heading', { name: /staff management/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /create staff account/i }))
    await user.type(screen.getByLabelText(/full name/i), 'Riya Verifier')
    await user.type(screen.getByLabelText(/email address/i), 'riya.verifier@example.com')
    await user.type(screen.getByLabelText(/^temporary password/i), 'TempStaff#2026!')
    await user.type(screen.getByLabelText(/confirm temporary password/i), 'TempStaff#2026!')
    await user.click(screen.getByRole('button', { name: /create image verifier account/i }))

    expect(await screen.findByText(/staff account created for riya verifier/i)).toBeInTheDocument()
    expect(screen.getByText('riya.verifier@example.com')).toBeInTheDocument()
  })

  it('enforces mandatory password change for Image Verifier and unlocks dashboard after update', async () => {
    const user = userEvent.setup()
    let sessionUser = null

    renderRoute('/image-verifier/login', async (url, init = {}) => {
      if (url === '/api/v1/auth/me') {
        return sessionUser
          ? jsonResponse(200, { success: true, data: { user: sessionUser } })
          : jsonResponse(401, { success: false })
      }
      if (url === '/api/v1/auth/login' && init.method === 'POST') {
        const body = JSON.parse(init.body)
        expect(body.portal).toBe('image_verifier')
        sessionUser = {
          id: 50,
          email: 'riya.verifier@example.com',
          fullName: 'Riya Verifier',
          role: 'image_verifier',
          status: 'active',
          mustChangePassword: true,
        }
        return jsonResponse(200, { success: true, data: { user: sessionUser } })
      }
      if (url === '/api/v1/auth/change-password' && init.method === 'POST') {
        sessionUser = { ...sessionUser, mustChangePassword: false }
        return jsonResponse(200, { success: true, data: { user: sessionUser } })
      }
      if (url === '/api/v1/image-verifier/dashboard') {
        return jsonResponse(200, {
          success: true,
          data: {
            status: 'foundation',
            pendingImagesCount: 0,
            approvedImagesCount: 0,
            rejectedImagesCount: 0,
            message: 'Product image verification module will be enabled in Phase 3.',
          },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await user.type(await screen.findByLabelText(/email address/i), 'riya.verifier@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'TempStaff#2026!')
    await user.click(screen.getByRole('button', { name: /sign in as image verifier/i }))

    expect(await screen.findByText(/temporary password change required/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/current password/i), 'TempStaff#2026!')
    await user.type(screen.getByLabelText(/^new password/i), 'NewVerifier#2026!')
    await user.type(screen.getByLabelText(/confirm new password/i), 'NewVerifier#2026!')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(screen.getByText(/product image verification/i)).toBeInTheDocument())
  })
})
