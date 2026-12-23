import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HeroNewsCard from '../components/landing/HeroNewsCard.jsx'
import { AuthContext } from '../context/AuthContext.jsx'
import { PublicArticleDetailPage } from '../pages/public/PublicArticleDetailPage.jsx'
import { PublicNewsListPage } from '../pages/public/PublicNewsListPage.jsx'

function renderPublic(ui, route = '/news') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const authValue = { user: null, loading: false, login: vi.fn(), logout: vi.fn(), refreshMe: vi.fn() }
  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/news" element={ui} />
            <Route path="/news/:slug" element={ui} />
            <Route path="/blog" element={ui} />
            <Route path="/blog/:slug" element={ui} />
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('Phase 6.4 Public News, Blog & Landing Ticker', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders dynamic Latest and Trending headlines with target=_blank and rel=noopener noreferrer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            trending: [{ id: 1, slug: 'solar-boom', contentType: 'news', headline: 'Solar Boom 2026', publishedAt: new Date().toISOString() }],
            latest: [{ id: 2, slug: 'battery-guide', contentType: 'blog', headline: 'Battery Storage Guide', publishedAt: new Date().toISOString() }],
          },
        }),
        { status: 200 },
      ),
    )

    renderPublic(<HeroNewsCard />, '/')
    const trendingLink = await screen.findByRole('link', { name: /solar boom 2026/i })
    expect(trendingLink).toHaveAttribute('href', '/news/solar-boom')
    expect(trendingLink).toHaveAttribute('target', '_blank')
    expect(trendingLink).toHaveAttribute('rel', 'noopener noreferrer')

    const blogLink = await screen.findByRole('link', { name: /battery storage guide/i })
    expect(blogLink).toHaveAttribute('href', '/blog/battery-guide')
    expect(screen.getByText(/trending news/i)).toBeInTheDocument()
    expect(screen.getByText(/latest news/i)).toBeInTheDocument()
  })

  it('renders neutral empty state when no published news exists', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { trending: [], latest: [] } }), { status: 200 }),
    )

    renderPublic(<HeroNewsCard />, '/')
    expect(await screen.findByText(/no published news updates yet/i)).toBeInTheDocument()
  })

  it('renders PublicNewsListPage and PublicArticleDetailPage with public media URLs', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url)
      if (u.includes('/api/v1/news/solar-policy')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 10,
              slug: 'solar-policy',
              contentType: 'news',
              title: 'India Solar Policy 2026',
              summary: 'Summary text',
              authorDisplayName: 'Asha Editor',
              readingTimeMinutes: 3,
              publishedAt: new Date().toISOString(),
              featuredImage: { id: 7, url: '/api/v1/content/media/7/content', altText: 'Solar panels' },
              content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Body paragraph.' }] }] },
              tags: [{ id: 1, name: 'Solar', slug: 'solar' }],
              relatedArticles: [],
            },
          }),
          { status: 200 },
        )
      }
      if (u.includes('/content/categories')) {
        return new Response(JSON.stringify({ success: true, data: [{ id: 1, name: 'Solar', slug: 'solar' }] }), { status: 200 })
      }
      if (u.includes('/news/ticker')) {
        return new Response(JSON.stringify({ success: true, data: { trending: [], latest: [] } }), { status: 200 })
      }
      return new Response(JSON.stringify({ success: true, data: { items: [], total: 0, page: 1, pageSize: 12 } }), { status: 200 })
    })

    renderPublic(<PublicNewsListPage mode="news" />, '/news')
    expect(await screen.findByText(/renewable energy news & policy updates/i)).toBeInTheDocument()

    renderPublic(<PublicArticleDetailPage mode="news" />, '/news/solar-policy')
    expect(await screen.findByRole('heading', { name: /india solar policy 2026/i })).toBeInTheDocument()
    expect(screen.getByText(/body paragraph\./i)).toBeInTheDocument()
  })
})
