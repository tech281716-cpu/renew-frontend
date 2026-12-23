import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { BrandWordmark } from '@/components/shared/BrandWordmark.jsx'
import heroImage from '@/assets/solar-horizon-home.svg'

export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  asideTitle,
  asideBody,
  portalBadge,
  children,
}) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-label="Green Hour Energy portal overview">
        <div className="auth-aside-top">
          <BrandWordmark light />
          {portalBadge && <span className="auth-portal-badge">{portalBadge}</span>}
        </div>

        <div className="auth-aside-copy">
          <p className="section-eyebrow section-eyebrow-on-dark">Clean energy, clearly connected</p>
          <h2>{asideTitle}</h2>
          <p>{asideBody}</p>
        </div>

        <div className="auth-aside-visual" aria-hidden="true">
          <img src={heroImage} alt="" width="1800" height="1220" />
          <div className="auth-aside-visual-overlay" />
          <div className="auth-aside-note">
            <ShieldCheck size={16} />
            <span>Database-backed session security</span>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-inner">
          <div className="auth-topbar">
            <div className="auth-mobile-brand">
              <BrandWordmark />
            </div>
            <Link className="auth-home-link" to="/">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Return to homepage</span>
            </Link>
          </div>

          <motion.section
            className="auth-card"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-labelledby="auth-page-title"
          >
            <header className="auth-card-header">
              {eyebrow && <p className="auth-eyebrow">{eyebrow}</p>}
              <h1 id="auth-page-title">{title}</h1>
              {subtitle && <p className="auth-subtitle">{subtitle}</p>}
            </header>
            {children}
          </motion.section>
        </div>
      </main>
    </div>
  )
}
