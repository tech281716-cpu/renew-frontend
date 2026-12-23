import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderRoute(initialEntry, fetchImpl) {
  globalThis.fetch = vi.fn(fetchImpl)
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('Phase 6.1 Blog Manager Frontend & Staff Management', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('allows Super Admin to create a Blog Manager account and filter staff by role', async () => {
    const user = userEvent.setup()
    const staffList = []

    renderRoute('/admin/staff', async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return jsonResponse(200, {
          success: true,
          data: { user: { id: 1, email: 'admin@example.com', fullName: 'Super Admin', role: 'admin' } },
        })
      }
      if (url.includes('/api/v1/admin/staff') && (!init.method || init.method === 'GET')) {
        return jsonResponse(200, {
          success: true,
          data: { items: staffList, pagination: { page: 1, pageSize: 10, total: staffList.length, totalPages: 1 } },
        })
      }
      if (url.endsWith('/api/v1/admin/staff') && init.method === 'POST') {
        const body = JSON.parse(init.body)
        const created = {
          id: 201,
          fullName: body.fullName,
          email: body.email,
          role: body.role,
          status: 'active',
          mustChangePassword: true,
          lastLoginAt: null,
          createdAt: '2026-12-15T10:00:00.000Z',
        }
        staffList.push(created)
        return jsonResponse(201, { success: true, data: { staff: created } })
      }
      return jsonResponse(404, { success: false })
    })

    await user.click(await screen.findByRole('button', { name: /create staff account/i }))
    await user.type(screen.getByLabelText(/full name/i), 'Asha Editor')
    await user.type(screen.getByLabelText(/email address/i), 'asha.editor@example.com')
    await user.selectOptions(screen.getByLabelText(/staff role/i), 'blog_manager')
    await user.type(screen.getByLabelText(/^temporary password/i), 'TempBlog#2026!')
    await user.type(screen.getByLabelText(/confirm temporary password/i), 'TempBlog#2026!')
    await user.click(screen.getByRole('button', { name: /create blog manager account/i }))

    expect((await screen.findAllByText(/asha\.editor@example\.com/i)).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByLabelText(/filter staff by role/i)).toBeInTheDocument()
  })

  it('enforces mandatory first-login password change for Blog Manager and unlocks dashboard', async () => {
    const user = userEvent.setup()
    let currentUser = null

    renderRoute('/blog-manager/login', async (url, init = {}) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return currentUser
          ? jsonResponse(200, { success: true, data: { user: currentUser } })
          : jsonResponse(401, { success: false })
      }
      if (url.endsWith('/api/v1/auth/login')) {
        const body = JSON.parse(init.body)
        expect(body.portal).toBe('blog_manager')
        currentUser = {
          id: 201,
          email: 'asha.editor@example.com',
          fullName: 'Asha Editor',
          role: 'blog_manager',
          mustChangePassword: true,
        }
        return jsonResponse(200, { success: true, data: { user: currentUser } })
      }
      if (url.endsWith('/api/v1/auth/change-password')) {
        currentUser = { ...currentUser, mustChangePassword: false }
        return jsonResponse(200, { success: true, data: { user: currentUser } })
      }
      if (url.endsWith('/api/v1/blog-manager/dashboard')) {
        return jsonResponse(200, {
          success: true,
          data: { status: 'foundation', role: 'blog_manager', message: 'Blog & News CMS modules will be enabled in Phases 6.2 and 6.3.' },
        })
      }
      return jsonResponse(404, { success: false })
    })

    await user.type(await screen.findByLabelText(/email address/i, {}, { timeout: 5000 }), 'asha.editor@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'TempBlog#2026!')
    await user.click(screen.getByRole('button', { name: /sign in as blog manager/i }))

    expect(await screen.findByText(/temporary password change required/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/current password/i), 'TempBlog#2026!')
    await user.type(screen.getByLabelText(/^new password/i), 'NewBlogPass#2026!')
    await user.type(screen.getByLabelText(/confirm new password/i), 'NewBlogPass#2026!')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(screen.getByText(/blog & news cms foundation/i)).toBeInTheDocument())
  })
})
