import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ArticleContentRenderer } from '../components/blog/ArticleContentRenderer.jsx'
import { LandingNewsPreviewPanel } from '../components/blog/ArticleHeader.jsx'
import { AuthContext } from '../context/AuthContext.jsx'
import { BlogLandingNewsPage } from '../pages/blogManager/BlogLandingNewsPage.jsx'
import { BlogPostsListPage } from '../pages/blogManager/BlogPostsListPage.jsx'

function renderWithAuth(ui, { role = 'blog_manager', route = '/blog-manager/posts' } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const authValue = {
    user: { id: 10, fullName: 'Asha Editor', email: 'asha@example.com', role, mustChangePassword: false },
    loading: false,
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

describe('Phase 6.3 Blog CMS Frontend Components', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders structured article content safely and ignores unsafe link schemes', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Solar Grid Update' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Safe Link', marks: [{ type: 'link', attrs: { href: 'https://mnre.gov.in' } }] },
            { type: 'text', text: ' | ' },
            { type: 'text', text: 'Blocked Link', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
          ],
        },
      ],
    }

    render(<ArticleContentRenderer document={doc} />)
    expect(screen.getByRole('heading', { name: /solar grid update/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /safe link/i })).toHaveAttribute('href', 'https://mnre.gov.in')
    expect(screen.queryByRole('link', { name: /blocked link/i })).not.toBeInTheDocument()
  })

  it('renders LandingNewsPreviewPanel with separate Trending and Latest sections', () => {
    render(
      <LandingNewsPreviewPanel
        trending={[{ id: 1, headline: 'Trending Solar News', contentType: 'news', isPinned: true }]}
        latest={[{ id: 2, headline: 'Latest Battery Update', contentType: 'news', isPinned: false }]}
      />,
    )
    expect(screen.getByText(/trending solar news/i)).toBeInTheDocument()
    expect(screen.getByText(/latest battery update/i)).toBeInTheDocument()
  })

  it('fetches and displays articles on BlogPostsListPage and LandingNewsPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url)
      if (u.includes('/categories')) {
        return new Response(JSON.stringify({ success: true, data: [{ id: 1, name: 'Solar Energy', slug: 'solar-energy', isActive: true }] }), { status: 200 })
      }
      if (u.includes('/landing-news')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              candidates: [{ id: 5, title: 'Grid Update', contentType: 'news', status: 'published', version: 1, showOnLanding: true, isTrending: false, isFeatured: false, isPinned: false, landingPriority: 10 }],
              preview: { trending: [], latest: [{ id: 5, headline: 'Grid Update', contentType: 'news' }] },
            },
          }),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [{ id: 5, slug: 'grid-update', title: 'Grid Update', contentType: 'news', status: 'published', version: 1, showOnLanding: true, isTrending: false, isFeatured: false, updatedAt: new Date().toISOString() }],
            total: 1,
            page: 1,
            pageSize: 15,
          },
        }),
        { status: 200 },
      )
    })

    renderWithAuth(<BlogPostsListPage scope="blog-manager" />)
    expect(await screen.findByText(/grid update/i)).toBeInTheDocument()

    renderWithAuth(<BlogLandingNewsPage scope="admin" />, { role: 'admin', route: '/admin/blog/landing-news' })
    expect(await screen.findByText(/landing news management/i)).toBeInTheDocument()
  })
})
