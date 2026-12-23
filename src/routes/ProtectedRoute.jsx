import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { buildBuyerLoginPath, sanitizeSafeRedirectPath } from '@/features/auth/redirectSafety.js'
import { getDashboardPathForRole, getLoginPathForRole, useAuth } from '@/context/AuthContext.jsx'
import { BrandWordmark } from '@/components/shared/BrandWordmark.jsx'

export function ProtectedRoute({ allowedRole, children }) {
  const { user, isAuthenticated, isLoading, isSessionError, sessionError, refreshSession, logout } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <main className="auth-guard-screen" aria-busy="true">
        <div className="auth-guard-card">
          <BrandWordmark />
          <p className="auth-guard-status">Checking your session…</p>
        </div>
      </main>
    )
  }

  if (isSessionError) {
    return (
      <main className="auth-guard-screen">
        <div className="auth-guard-card" role="alert">
          <BrandWordmark />
          <div className="auth-guard-icon is-warning"><AlertTriangle size={22} /></div>
          <h1>Unable to verify your session</h1>
          <p>{sessionError?.message || 'A network or server error occurred while checking your session.'}</p>
          <div className="auth-guard-actions">
            <button className="button button-amber" type="button" onClick={() => refreshSession()}>Retry session check</button>
            <Link className="button button-outline" to="/">Return to homepage</Link>
          </div>
        </div>
      </main>
    )
  }

  if (!isAuthenticated) {
    const fullPath = `${location.pathname}${location.search || ''}${location.hash || ''}`
    if (allowedRole === 'buyer') {
      const safeTarget = sanitizeSafeRedirectPath(fullPath) || '/products'
      return (
        <Navigate
          to={buildBuyerLoginPath(safeTarget)}
          state={{ from: safeTarget, notice: 'Sign in to continue shopping.' }}
          replace
        />
      )
    }
    return <Navigate to={getLoginPathForRole(allowedRole)} state={{ from: location.pathname }} replace />
  }

  if (user.role !== allowedRole) {
    const ownDashboard = getDashboardPathForRole(user.role)
    return (
      <main className="auth-guard-screen">
        <div className="auth-guard-card" role="alert">
          <BrandWordmark />
          <div className="auth-guard-icon is-danger"><ShieldAlert size={22} /></div>
          <h1>Access restricted for this role</h1>
          <p>
            You are signed in as <strong>{user.role}</strong>. This route requires <strong>{allowedRole}</strong> access.
          </p>
          <div className="auth-guard-actions">
            <Link className="button button-amber" to={ownDashboard}>Go to your {user.role} dashboard <ArrowRight size={15} /></Link>
            <button className="button button-outline" type="button" onClick={() => logout()}>Sign out</button>
          </div>
        </div>
      </main>
    )
  }

  if (user.role === 'image_verifier' && user.mustChangePassword && location.pathname !== '/image-verifier/security') {
    return <Navigate to="/image-verifier/security" replace />
  }
  if (user.role === 'blog_manager' && user.mustChangePassword && location.pathname !== '/blog-manager/security') {
    return <Navigate to="/blog-manager/security" replace />
  }

  return children
}
