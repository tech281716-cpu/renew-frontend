import { createElement, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Shield, Store, UserRound, X } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { fetchBuyerNotifications } from '@/api/buyer.js'
import { fetchSellerNotifications } from '@/api/seller.js'
import { BrandWordmark } from '@/components/shared/BrandWordmark.jsx'
import { useAuth } from '@/context/AuthContext.jsx'

const SIDEBAR_COLLAPSE_KEY = 'aw_dash_sidebar_collapsed'

function readSidebarCollapsed() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === 'true'
  } catch {
    return false
  }
}

export function DashboardShell({
  portalLabel,
  navItems,
  navGroups,
  breadcrumbs = [],
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readSidebarCollapsed())
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const menuBtnRef = useRef(null)
  const drawerRef = useRef(null)
  const wasDrawerOpenRef = useRef(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next))
      } catch {
        // Ignore storage errors when localStorage is blocked
      }
      return next
    })
  }

  const role = user?.role
  const notificationsPath = role === 'seller' ? '/seller/notifications' : role === 'buyer' ? '/account/notifications' : null
  const securityPath =
    role === 'seller'
      ? '/seller/security'
      : role === 'admin'
        ? '/admin/security'
        : role === 'image_verifier'
          ? '/image-verifier/security'
          : role === 'blog_manager'
            ? '/blog-manager/security'
            : '/account/security'

  const notifQuery = useQuery({
    queryKey: [role, 'notifications', 'shell-badge'],
    queryFn: () =>
      role === 'seller'
        ? fetchSellerNotifications({ page: 1, pageSize: 20 })
        : fetchBuyerNotifications({ page: 1, pageSize: 20 }),
    enabled: role === 'seller' || role === 'buyer',
    staleTime: 30000,
    retry: false,
  })

  const unreadCount =
    typeof notifQuery.data?.unreadCount === 'number'
      ? notifQuery.data.unreadCount
      : Array.isArray(notifQuery.data?.items)
        ? notifQuery.data.items.filter((n) => !n.readAt).length
        : 0

  useEffect(() => {
    if (!drawerOpen) {
      if (wasDrawerOpenRef.current) {
        wasDrawerOpenRef.current = false
        menuBtnRef.current?.focus()
      }
      if (!profileMenuOpen) return undefined
      const onProfileEsc = (e) => {
        if (e.key === 'Escape') setProfileMenuOpen(false)
      }
      document.addEventListener('keydown', onProfileEsc)
      return () => document.removeEventListener('keydown', onProfileEsc)
    }

    wasDrawerOpenRef.current = true
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.classList.add('aw-focus-staged')

    const drawer = drawerRef.current
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const focusables = drawer ? Array.from(drawer.querySelectorAll(focusableSelector)) : []
    const firstEl = focusables[0]
    const lastEl = focusables[focusables.length - 1]
    firstEl?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setDrawerOpen(false)
        setProfileMenuOpen(false)
        return
      }
      if (e.key !== 'Tab' || !drawer || focusables.length === 0) return
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl?.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.classList.remove('aw-focus-staged')
    }
  }, [drawerOpen, profileMenuOpen])

  async function handleLogout() {
    await logout()
    const target =
      role === 'seller'
        ? '/seller/login'
        : role === 'admin'
          ? '/admin/login'
          : role === 'image_verifier'
            ? '/image-verifier/login'
            : role === 'blog_manager'
              ? '/blog-manager/login'
              : '/login'
    navigate(target, { replace: true })
  }

  function toggleGroup(groupId) {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
  }

  const groups = navGroups || (navItems ? [{ id: 'main', label: null, items: navItems }] : [])

  const renderNavLinks = (onSelect, isRailCollapsed = false) => (
    <nav className="dash-nav" aria-label={`${portalLabel} navigation`}>
      {groups.map((group) => {
        const isCollapsed = Boolean(group.label && collapsedGroups[group.id])
        return (
          <div key={group.id} className="dash-nav-group">
            {group.label && !isRailCollapsed && (
              <button
                type="button"
                className="dash-nav-group-btn"
                aria-expanded={!isCollapsed}
                onClick={() => toggleGroup(group.id)}
              >
                <span>{group.label}</span>
                {isCollapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
              </button>
            )}
            {(!isCollapsed || isRailCollapsed) && (
              <div className="dash-nav-group-items">
                {group.items.map(({ to, label, icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onSelect}
                    aria-label={isRailCollapsed ? label : undefined}
                    title={isRailCollapsed ? label : undefined}
                    className={({ isActive }) => `dash-nav-link${isActive ? ' is-active' : ''}`}
                  >
                    {icon && createElement(icon, { size: 17, 'aria-hidden': 'true' })}
                    <span className="dash-nav-label">{label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )

  return (
    <div className={`dash-shell${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}>
      <aside className="dash-sidebar" aria-label={`${portalLabel} sidebar`}>
        <div className="dash-sidebar-top">
          {!sidebarCollapsed && <BrandWordmark />}
          {!sidebarCollapsed && <span className="dash-portal-pill">{portalLabel}</span>}
          <button
            type="button"
            className="dash-collapse-btn"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            onClick={toggleSidebarCollapsed}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          </button>
        </div>
        {renderNavLinks(undefined, sidebarCollapsed)}
        <div className="dash-sidebar-footer">
          {user && !sidebarCollapsed && (
            <div className="dash-sidebar-user">
              <span className="dash-sidebar-avatar" aria-hidden="true">
                <UserRound size={16} />
              </span>
              <div className="dash-sidebar-user-meta">
                <strong>{user.fullName || 'Account'}</strong>
                <span>{user.role}</span>
              </div>
            </div>
          )}
          <Link
            className="dash-storefront-link"
            to="/"
            aria-label={sidebarCollapsed ? 'Browse storefront' : undefined}
            title={sidebarCollapsed ? 'Browse storefront' : undefined}
          >
            <Store size={16} aria-hidden="true" />
            <span className="dash-nav-label">Browse storefront</span>
          </Link>
        </div>
      </aside>

      {drawerOpen && (
        <div className="dash-drawer-layer" role="dialog" aria-modal="true" aria-label={`${portalLabel} navigation menu`}>
          <button className="dash-drawer-scrim" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />
          <div ref={drawerRef} className="dash-drawer">
            <div className="dash-sidebar-top">
              <BrandWordmark onClick={() => setDrawerOpen(false)} />
              <button className="dash-icon-btn" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {renderNavLinks(() => setDrawerOpen(false))}
            <div className="dash-sidebar-footer">
              {user && (
                <div className="dash-sidebar-user">
                  <span className="dash-sidebar-avatar" aria-hidden="true">
                    <UserRound size={16} />
                  </span>
                  <div className="dash-sidebar-user-meta">
                    <strong>{user.fullName || 'Account'}</strong>
                    <span>{user.role}</span>
                  </div>
                </div>
              )}
              <Link className="dash-storefront-link" to="/" onClick={() => setDrawerOpen(false)}>
                <Store size={16} aria-hidden="true" />
                <span>Browse storefront</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="dash-content-wrap">
        <header className="dash-header">
          <div className="dash-header-left">
            <button
              ref={menuBtnRef}
              className="dash-menu-btn"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} />
            </button>
            <nav className="dash-breadcrumbs" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.label} className="dash-crumb">
                  {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
                  {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                </span>
              ))}
            </nav>
          </div>

          <div className="dash-account-menu">
            {notificationsPath && (
              <Link
                to={notificationsPath}
                className="dash-bell-link"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              >
                <Bell size={18} aria-hidden="true" />
                {unreadCount > 0 && <span className="dash-bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </Link>
            )}

            <div className="dash-profile-wrap">
              <button
                type="button"
                className="dash-profile-btn"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                onClick={() => setProfileMenuOpen((v) => !v)}
              >
                <UserRound size={16} aria-hidden="true" />
                <span className="dash-user-meta">
                  <span className="dash-user-name">{user?.fullName}</span>
                  <span className="dash-user-role">{user?.role}</span>
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div className="dash-profile-dropdown" role="menu">
                  <div className="dash-profile-email">{user?.email}</div>
                  <Link
                    to={securityPath}
                    className="dash-profile-menu-item"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                  >
                    <Shield size={14} aria-hidden="true" />
                    <span>Account security</span>
                  </Link>
                </div>
              )}
            </div>

            <button className="button button-outline dash-logout-btn" type="button" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main className="dash-main">{children}</main>
      </div>
    </div>
  )
}
