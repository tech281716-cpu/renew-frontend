import { LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandWordmark } from '@/components/shared/BrandWordmark.jsx'
import { useAuth } from '@/context/AuthContext.jsx'

export function PortalPlaceholder({
  title,
  description,
  nextPhaseNote,
  extraBadges = [],
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    const role = user?.role
    await logout()
    const target = role === 'seller' ? '/seller/login' : role === 'admin' ? '/admin/login' : '/login'
    navigate(target, { replace: true })
  }

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <div className="portal-header-inner">
          <BrandWordmark />
          <div className="portal-header-actions">
            <Link className="button button-outline" to="/">Storefront home</Link>
            <button className="button button-navy" type="button" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="portal-main">
        <section className="portal-placeholder-card" aria-labelledby="portal-heading">
          <div className="portal-badges">
            <span className="portal-badge">Role: {user?.role}</span>
            {extraBadges.map((badge) => (
              <span className="portal-badge is-status" key={badge}>{badge}</span>
            ))}
          </div>
          <h1 id="portal-heading">{title}</h1>
          <p>
            Signed in as <strong>{user?.fullName}</strong> ({user?.email}).
          </p>
          <p>{description}</p>
          <p>{nextPhaseNote}</p>
        </section>
      </main>
    </div>
  )
}
