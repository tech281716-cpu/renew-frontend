import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { ComparisonProvider } from '@/features/comparison/ComparisonProvider.jsx'

export function AppProviders({ children }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, err) => (err?.status >= 400 && err?.status < 500 ? false : failureCount < 1),
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  }))

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ComparisonProvider>{children}</ComparisonProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
