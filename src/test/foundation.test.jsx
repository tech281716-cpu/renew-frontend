import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App.jsx'
import { AppProviders } from '@/app/providers.jsx'
import { fetchHealth } from '@/api/health.js'

const healthyResponse = () => ({
  ok: true,
  json: async () => ({ success: true, data: { status: 'healthy', database: 'connected' } }),
})

describe('AminoWeb foundation screen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('renders the branded Green Hour Energy landing foundation at /', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(healthyResponse()))
    render(<AppProviders><App /></AppProviders>)
    expect(await screen.findByRole('heading', { name: /trending renewable products/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /clean energy in action/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /frequently asked questions/i })).toBeInTheDocument()
    expect(screen.getAllByText(/green hour energy/i).length).toBeGreaterThanOrEqual(1)
  })

  it('calls the relative API health endpoint and reports database status', async () => {
    const fetchMock = vi.fn().mockResolvedValue(healthyResponse())
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchHealth()).resolves.toEqual({ status: 'healthy', database: 'connected' })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/health', { headers: { Accept: 'application/json' } })
  })
})
