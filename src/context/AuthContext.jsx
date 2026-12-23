import { createContext, useContext } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchCurrentUser, loginAccount, logoutAccount } from '@/api/auth.js'

export const AuthContext = createContext(null)

export const AUTH_QUERY_KEY = ['auth', 'me']

export function getDashboardPathForRole(role) {
  if (role === 'seller') return '/seller/dashboard'
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'image_verifier') return '/image-verifier/dashboard'
  if (role === 'blog_manager') return '/blog-manager/dashboard'
  return '/account'
}

export function getLoginPathForRole(role) {
  if (role === 'seller') return '/seller/login'
  if (role === 'admin') return '/admin/login'
  if (role === 'image_verifier') return '/image-verifier/login'
  if (role === 'blog_manager') return '/blog-manager/login'
  return '/login'
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const sessionQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 60_000,
  })

  const user = sessionQuery.data?.user ?? null
  const sellerProfile = sessionQuery.data?.sellerProfile ?? null

  async function login({ email, password, portal }) {
    const data = await loginAccount({ email, password, portal })
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' })
    queryClient.setQueryData(AUTH_QUERY_KEY, {
      user: data.user,
      sellerProfile: data.sellerProfile ?? null,
    })
    return data
  }

  async function logout() {
    try {
      await logoutAccount()
    } finally {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' })
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
    }
  }

  function refreshSession() {
    return queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY })
  }

  const value = {
    user,
    role: user?.role ?? null,
    sellerProfile,
    isAuthenticated: Boolean(user),
    isLoading: sessionQuery.isPending,
    isSessionError: sessionQuery.isError,
    sessionError: sessionQuery.error ?? null,
    login,
    logout,
    refreshSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
