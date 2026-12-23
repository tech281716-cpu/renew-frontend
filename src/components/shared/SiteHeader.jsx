import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { fetchBuyerNotifications } from '@/api/buyer.js'
import { fetchCart } from '@/api/cart.js'
import { fetchCatalogCategories, fetchCatalogProducts } from '@/api/catalog.js'
import { fetchBuyerWishlist } from '@/api/wishlist.js'
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'
import { clearRecentlyViewedStorage } from '@/hooks/useRecentlyViewed.js'
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js'
import { MOTION_DURATIONS, MOTION_EASINGS, prefersReducedMotion } from '@/lib/motion/motion-config.js'
import { formatINR } from '@/utils/format.js'
import { BrandWordmark } from './BrandWordmark.jsx'

function highlightQueryMatch(text, query) {
  const source = String(text || '')
  const needle = String(query || '').trim()
  if (!needle) return source
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = source.split(new RegExp(`(${escaped})`, 'gi'))
  if (parts.length <= 1) return source
  const lowerNeedle = needle.toLowerCase()
  return parts.map((part, idx) =>
    part.toLowerCase() === lowerNeedle ? (
      <mark key={idx} className="srch-highlight">{part}</mark>
    ) : (
      part
    ),
  )
}

function SearchForm({ onSearch, onDone, mobile = false, categories = [] }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const urlQ = location.pathname === '/products' ? searchParams.get('q') || '' : ''
  const [draftState, setDraftState] = useState({ route: '', value: null })
  const [debouncedQ, setDebouncedQ] = useState('')
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const wrapRef = useRef(null)

  const currentRoute = `${location.pathname}${location.search}`
  const value = draftState.route === currentRoute && draftState.value !== null ? draftState.value : urlQ
  const setValue = (nextVal) => setDraftState({ route: currentRoute, value: nextVal })

  useEffect(() => {
    const trimmed = value.trim()
    const timer = window.setTimeout(() => {
      setDebouncedQ(trimmed.length >= 2 ? trimmed : '')
    }, trimmed.length >= 2 ? 280 : 0)
    return () => window.clearTimeout(timer)
  }, [value])

  useEffect(() => {
    if (!suggestOpen) return undefined
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setSuggestOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [suggestOpen])

  const suggestQuery = useQuery({
    queryKey: ['catalog', 'search-suggest', debouncedQ],
    queryFn: () => fetchCatalogProducts({ q: debouncedQ, page: 1, pageSize: 5 }),
    enabled: debouncedQ.length >= 2 && suggestOpen,
    staleTime: 30_000,
  })

  const suggestions = suggestQuery.data?.items || []
  const showPopover = suggestOpen && debouncedQ.length >= 2

  function submit(event) {
    event.preventDefault()
    const query = value.trim()
    if (!query) return
    setSuggestOpen(false)
    onSearch(query)
    onDone?.()
  }

  function selectSuggestion(product) {
    setSuggestOpen(false)
    onDone?.()
    navigate(`/products/${product.slug}`)
  }

  function handleKeyDown(event) {
    if (!showPopover) return
    if (event.key === 'Escape') {
      setSuggestOpen(false)
      setActiveIdx(-1)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIdx((prev) => (suggestions.length ? (prev + 1) % suggestions.length : -1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIdx((prev) => (suggestions.length ? (prev <= 0 ? suggestions.length - 1 : prev - 1) : -1))
    } else if (event.key === 'Enter' && activeIdx >= 0 && suggestions[activeIdx]) {
      event.preventDefault()
      selectSuggestion(suggestions[activeIdx])
    }
  }

  return (
    <div className="srch-wrap" ref={wrapRef}>
      <form className={`site-search${mobile ? ' site-search-mobile' : ''}`} role="search" onSubmit={submit}>
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          autoComplete="off"
          aria-label="Search the Green Hour Energy marketplace"
          aria-expanded={showPopover}
          aria-autocomplete="list"
          placeholder="Search solar panels, inverters, batteries"
          value={value}
          onFocus={() => setSuggestOpen(true)}
          onChange={(event) => {
            setValue(event.target.value)
            setActiveIdx(-1)
            setSuggestOpen(true)
          }}
          onKeyDown={handleKeyDown}
        />
        {value && (
          <button
            type="button"
            className="srch-clear-btn"
            aria-label="Clear search"
            onClick={() => {
              setValue('')
              setDebouncedQ('')
              setSuggestOpen(false)
            }}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
        <button type="submit" aria-label="Search marketplace">
          <span>Search</span>
        </button>
      </form>

      {showPopover && (
        <div className="srch-suggestions" role="listbox" aria-label="Product suggestions">
          {suggestQuery.isPending ? (
            <div className="px-3 py-2 text-xs text-(--aw-grey)">Searching catalogue…</div>
          ) : suggestQuery.isError ? (
            <div className="px-3 py-2 text-xs text-red-700">Could not load suggestions. Press Search to continue.</div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-(--aw-slate)">
              <p className="m-0 font-medium">
                No results for &ldquo;{debouncedQ}&rdquo; — try fewer words or browse categories:
              </p>
              {categories.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {categories.slice(0, 4).map((cat) => (
                    <Link
                      key={cat.id || cat.slug}
                      to={`/products?category=${encodeURIComponent(cat.slug)}`}
                      className="rounded-full border border-(--aw-border) bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-(--aw-navy) hover:bg-[rgba(21,154,146,0.1)]"
                      onClick={() => setSuggestOpen(false)}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            suggestions.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={`srch-suggestion-item${idx === activeIdx ? ' is-highlighted' : ''}`}
                onClick={() => selectSuggestion(item)}
              >
                {item.primaryImageUrl ? (
                  <img className="srch-thumb" src={item.primaryImageUrl} alt="" loading="lazy" />
                ) : (
                  <span className="srch-thumb inline-flex items-center justify-center text-(--aw-grey)">
                    <Package size={16} aria-hidden="true" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-(--aw-navy)">
                    {highlightQueryMatch(item.title, debouncedQ)}
                  </span>
                  <span className="block truncate text-[11px] text-(--aw-grey)">
                    {item.categoryName || 'Hardware'} · {formatINR(item.pricePaise)}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export function SiteHeader({ onSearch }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [openDropdown, setOpenDropdown] = useState({ name: null, route: '' })
  const reduceMotion = useReducedMotion()
  const drawerRef = useRef(null)
  const menuButtonRef = useRef(null)
  const catWrapRef = useRef(null)
  const accountWrapRef = useRef(null)
  const catMenuRef = useRef(null)
  const accountMenuRef = useRef(null)

  const { isAuthenticated, role, user, logout, isBootstrapping } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const routeKey = `${location.pathname}${location.search}`
  const catMenuOpen = openDropdown.name === 'cat' && openDropdown.route === routeKey
  const accountMenuOpen = openDropdown.name === 'account' && openDropdown.route === routeKey
  const setCatMenuOpen = (valOrUpdater) => {
    setOpenDropdown((prev) => {
      const wasOpen = prev.name === 'cat' && prev.route === routeKey
      const next = typeof valOrUpdater === 'function' ? valOrUpdater(wasOpen) : valOrUpdater
      return next ? { name: 'cat', route: routeKey } : { name: null, route: routeKey }
    })
  }
  const setAccountMenuOpen = (valOrUpdater) => {
    setOpenDropdown((prev) => {
      const wasOpen = prev.name === 'account' && prev.route === routeKey
      const next = typeof valOrUpdater === 'function' ? valOrUpdater(wasOpen) : valOrUpdater
      return next ? { name: 'account', route: routeKey } : { name: null, route: routeKey }
    })
  }

  const isBuyer = isAuthenticated && role === 'buyer'

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', 'nav'],
    queryFn: () => fetchCatalogCategories({ limit: 8 }),
    staleTime: 5 * 60_000,
  })

  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: fetchCart,
    enabled: isBuyer,
    staleTime: 30_000,
  })

  const wishlistQuery = useQuery({
    queryKey: ['buyer-wishlist'],
    queryFn: fetchBuyerWishlist,
    enabled: isBuyer,
    staleTime: 30_000,
  })

  const notifQuery = useQuery({
    queryKey: [role, 'notifications', 'shell-badge'],
    queryFn: () => fetchBuyerNotifications({ page: 1, pageSize: 20 }),
    enabled: isBuyer,
    staleTime: 30_000,
    retry: false,
  })

  const categories = categoriesQuery.data?.items || []
  const cartCount = isBuyer ? cartQuery.data?.summary?.totalQuantity || 0 : 0
  const prevCartCountRef = useRef(cartCount)
  const cartBadgeRef = useRef(null)

  useEffect(() => {
    if (prevCartCountRef.current === cartCount) return undefined
    prevCartCountRef.current = cartCount
    const badgeEl = cartBadgeRef.current
    if (!badgeEl) return undefined
    badgeEl.classList.remove('is-bumping')
    void badgeEl.offsetWidth
    badgeEl.classList.add('is-bumping')
    const timer = window.setTimeout(() => badgeEl.classList.remove('is-bumping'), 260)
    return () => window.clearTimeout(timer)
  }, [cartCount])
  const wishlistCount = isBuyer
    ? wishlistQuery.data?.items?.length ?? wishlistQuery.data?.productIds?.length ?? 0
    : 0
  const unreadNotifCount = isBuyer
    ? typeof notifQuery.data?.unreadCount === 'number'
      ? notifQuery.data.unreadCount
      : Array.isArray(notifQuery.data?.items)
        ? notifQuery.data.items.filter((n) => !n.readAt).length
        : 0
    : 0

  const shopLinkProps = (dest) =>
    isBuyer
      ? { to: dest }
      : { to: buildBuyerLoginPath(dest), state: { from: dest, notice: 'Sign in to continue shopping.' } }

  const accountHref = isAuthenticated ? getDashboardPathForRole(role) : '/login'

  useGSAP(
    () => {
      if (!catMenuOpen || prefersReducedMotion() || !catMenuRef.current) return
      gsap.fromTo(
        catMenuRef.current,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: MOTION_DURATIONS.fast, ease: MOTION_EASINGS.smooth, clearProps: 'transform,opacity' },
      )
    },
    { dependencies: [catMenuOpen], scope: catWrapRef },
  )

  useGSAP(
    () => {
      if (!accountMenuOpen || prefersReducedMotion() || !accountMenuRef.current) return
      gsap.fromTo(
        accountMenuRef.current,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: MOTION_DURATIONS.fast, ease: MOTION_EASINGS.smooth, clearProps: 'transform,opacity' },
      )
    },
    { dependencies: [accountMenuOpen], scope: accountWrapRef },
  )

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!catMenuOpen && !accountMenuOpen) return undefined
    const onPointerDown = (e) => {
      if (catMenuOpen && catWrapRef.current && !catWrapRef.current.contains(e.target)) {
        setOpenDropdown({ name: null, route: routeKey })
      }
      if (accountMenuOpen && accountWrapRef.current && !accountWrapRef.current.contains(e.target)) {
        setOpenDropdown({ name: null, route: routeKey })
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [catMenuOpen, accountMenuOpen, routeKey])

  useEffect(() => {
    if (!menuOpen && !accountMenuOpen && !catMenuOpen) return undefined
    const drawer = drawerRef.current
    const menuButton = menuButtonRef.current
    const previousOverflow = document.body.style.overflow
    if (menuOpen) {
      document.body.style.overflow = 'hidden'
      document.body.classList.add('aw-focus-staged')
    }
    const focusable = () => [...(drawer?.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled)') ?? [])]
    if (menuOpen) focusable()[0]?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setOpenDropdown({ name: null, route: routeKey })
        return
      }
      if (!menuOpen || event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) return
      const first = items[0]
      const last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.classList.remove('aw-focus-staged')
      if (menuOpen) menuButton?.focus()
    }
  }, [menuOpen, accountMenuOpen, catMenuOpen, routeKey])

  const closeMenu = () => setMenuOpen(false)

  const submitSearch = (query) => {
    const dest = `/products?q=${encodeURIComponent(query)}`
    if (onSearch) {
      onSearch(query)
    } else {
      navigate(dest)
    }
    setShowSearch(false)
  }

  async function handleLogout() {
    setAccountMenuOpen(false)
    setMenuOpen(false)
    clearRecentlyViewedStorage()
    await logout()
    navigate('/login', { replace: true })
  }

  const isActivePath = (prefix, exact = false) =>
    exact ? location.pathname === prefix : location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)

  return (
    <>
      <header className={`site-header nav-glossy${scrolled ? ' is-scrolled' : ''}`}>
        <div className="header-inner">
          <BrandWordmark />

          <nav className="desktop-nav" aria-label="Main navigation">
            <div className="nav-cat-wrap" ref={catWrapRef}>
              <button
                type="button"
                className={`nav-link nav-cat-trigger${isActivePath('/category') || isActivePath('/products') ? ' is-active' : ''}`}
                aria-expanded={catMenuOpen}
                aria-haspopup="menu"
                onClick={() => setCatMenuOpen((v) => !v)}
              >
                <span>Categories</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {catMenuOpen && (
                <div ref={catMenuRef} className="nav-cat-dropdown" role="menu" aria-label="Product categories">
                  <Link
                    to="/products"
                    role="menuitem"
                    className="nav-dropdown-item"
                    onClick={() => setCatMenuOpen(false)}
                  >
                    <span>Browse All Products</span>
                  </Link>
                  {categoriesQuery.isPending ? (
                    <span className="px-2.5 py-1.5 text-xs text-(--aw-grey)">Loading categories…</span>
                  ) : categoriesQuery.isError ? (
                    <span className="px-2.5 py-1.5 text-xs text-red-700">Categories unavailable</span>
                  ) : categories.length === 0 ? (
                    <span className="px-2.5 py-1.5 text-xs text-(--aw-grey)">No categories available</span>
                  ) : (
                    categories.map((cat) => (
                      <Link
                        key={cat.id || cat.slug}
                        to={`/category/${cat.slug}`}
                        role="menuitem"
                        className="nav-dropdown-item"
                        onClick={() => setCatMenuOpen(false)}
                      >
                        <span>{cat.name}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <Link
              className={`nav-link${isActivePath('/subsidies') ? ' is-active' : ''}`}
              to="/subsidies"
              aria-current={isActivePath('/subsidies') ? 'page' : undefined}
            >
              Subsidies
            </Link>
          </nav>

          <div className="header-actions">
            <div className="desktop-search">
              <SearchForm onSearch={submitSearch} categories={categories} />
            </div>
            <button
              className="icon-action search-toggle"
              type="button"
              aria-label={showSearch ? 'Close search' : 'Open search'}
              title={showSearch ? 'Close search' : 'Search marketplace'}
              aria-expanded={showSearch}
              aria-controls={showSearch ? 'site-search-popover' : undefined}
              onClick={() => setShowSearch((value) => !value)}
            >
              <Search size={19} aria-hidden="true" />
            </button>

            {isBuyer ? (
              <>
                <Link
                  className="icon-action"
                  to="/account/wishlist"
                  aria-label={`Wishlist (${wishlistCount} saved items)`}
                  title="Wishlist"
                >
                  <Heart size={18} aria-hidden="true" />
                  {wishlistCount > 0 && <span className="nav-count-pill">{wishlistCount}</span>}
                </Link>

                <div className="header-account-wrap" ref={accountWrapRef}>
                  <button
                    type="button"
                    className="account-action header-account-trigger"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((v) => !v)}
                  >
                    <UserRound size={17} aria-hidden="true" />
                    <span>{user?.fullName?.split(' ')[0] || 'Account'}</span>
                    {unreadNotifCount > 0 && <span className="nav-count-pill">{unreadNotifCount}</span>}
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  {accountMenuOpen && (
                    <div ref={accountMenuRef} className="nav-account-dropdown" role="menu">
                      <Link className="nav-dropdown-item" to="/account" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><UserRound size={14} aria-hidden="true" /> My Account</span>
                      </Link>
                      <Link className="nav-dropdown-item" to="/account/orders" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><Package size={14} aria-hidden="true" /> My Orders</span>
                      </Link>
                      <Link className="nav-dropdown-item" to="/account/wishlist" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><Heart size={14} aria-hidden="true" /> Wishlist</span>
                        {wishlistCount > 0 && <span className="nav-count-pill">{wishlistCount}</span>}
                      </Link>
                      <Link className="nav-dropdown-item" to="/account/addresses" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><MapPin size={14} aria-hidden="true" /> Saved Addresses</span>
                      </Link>
                      <Link className="nav-dropdown-item" to="/account/notifications" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><Bell size={14} aria-hidden="true" /> Notifications</span>
                        {unreadNotifCount > 0 && <span className="nav-count-pill">{unreadNotifCount}</span>}
                      </Link>
                      <Link className="nav-dropdown-item" to="/account/security" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><Shield size={14} aria-hidden="true" /> Account Security</span>
                      </Link>
                      <Link className="nav-dropdown-item" to="/seller/register" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                        <span className="inline-flex items-center gap-2"><Store size={14} aria-hidden="true" /> Sell on Green Hour Energy</span>
                      </Link>
                      <button type="button" className="nav-dropdown-item" role="menuitem" onClick={handleLogout}>
                        <span className="inline-flex items-center gap-2"><LogOut size={14} aria-hidden="true" /> Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : !isBootstrapping ? (
              <div className="header-auth-links">
                {role === 'seller' ? (
                  <Link className="account-action" to="/seller/dashboard" aria-label="Open seller portal">
                    <Store size={17} aria-hidden="true" />
                    <span>Seller portal</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      className="account-action"
                      to={accountHref}
                      aria-label={isAuthenticated ? 'Open your dashboard' : 'Sign in to account'}
                    >
                      <UserRound size={17} aria-hidden="true" />
                      <span>{isAuthenticated ? 'Dashboard' : 'Sign in'}</span>
                    </Link>
                    {!isAuthenticated && (
                      <Link className="header-register-link" to="/register">
                        Register
                      </Link>
                    )}
                  </>
                )}
              </div>
            ) : null}

            <Link
              className="cart-action"
              {...shopLinkProps('/cart')}
              aria-label={`Shopping cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              title={`Shopping cart (${cartCount})`}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>
                Cart{cartCount > 0 ? (
                  <> (<span ref={cartBadgeRef} className="cart-count-bump">{cartCount}</span>)</>
                ) : ''}
              </span>
            </Link>

            <button
              ref={menuButtonRef}
              className="icon-action menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              title={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'mobile-navigation' : undefined}
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span className="icon-swap" key={menuOpen ? 'open' : 'closed'}>
                {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
              </span>
            </button>
          </div>
        </div>
        {showSearch && (
          <div className="search-popover" id="site-search-popover">
            <SearchForm onSearch={submitSearch} categories={categories} />
          </div>
        )}
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-menu-layer"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
          >
            <button className="menu-scrim" type="button" aria-label="Close navigation menu" onClick={closeMenu} />
            <motion.nav
              id="mobile-navigation"
              ref={drawerRef}
              className="mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={reduceMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="drawer-top">
                <BrandWordmark onClick={closeMenu} />
                <button className="icon-action" type="button" aria-label="Close navigation menu" onClick={closeMenu}>
                  <X size={20} />
                </button>
              </div>
              <SearchForm mobile onSearch={submitSearch} onDone={closeMenu} categories={categories} />
              <div className="drawer-links">
                <Link to="/" onClick={closeMenu} aria-current={isActivePath('/', true) ? 'page' : undefined}>
                  Home <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/products" onClick={closeMenu} aria-current={isActivePath('/products') ? 'page' : undefined}>
                  Marketplace <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id || cat.slug}
                    to={`/category/${cat.slug}`}
                    onClick={closeMenu}
                    aria-current={isActivePath(`/category/${cat.slug}`) ? 'page' : undefined}
                  >
                    {cat.name} <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))}
                <Link to="/subsidies" onClick={closeMenu} aria-current={isActivePath('/subsidies') ? 'page' : undefined}>
                  Subsidies <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/news" onClick={closeMenu} aria-current={isActivePath('/news') ? 'page' : undefined}>
                  News <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/blog" onClick={closeMenu} aria-current={isActivePath('/blog') ? 'page' : undefined}>
                  Blog <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <div className="drawer-utility">
                {!isBootstrapping && (
                  <Link to={accountHref} onClick={closeMenu}>
                    <UserRound size={18} />{' '}
                    {isBuyer
                      ? 'My Account'
                      : role === 'seller'
                        ? 'Seller portal'
                        : isAuthenticated
                          ? 'Dashboard'
                          : 'Customer Sign in'}
                    <span>{isAuthenticated ? 'Signed in' : 'Sign in'}</span>
                  </Link>
                )}
                {isBuyer && (
                  <>
                    <Link to="/account/orders" onClick={closeMenu}>
                      <Package size={18} aria-hidden="true" /> My Orders <span>View</span>
                    </Link>
                    <Link to="/account/wishlist" onClick={closeMenu}>
                      <Heart size={18} aria-hidden="true" /> Wishlist <span>{wishlistCount}</span>
                    </Link>
                    <Link to="/account/addresses" onClick={closeMenu}>
                      <MapPin size={18} aria-hidden="true" /> Saved Addresses <span>View</span>
                    </Link>
                    <Link to="/account/notifications" onClick={closeMenu}>
                      <Bell size={18} aria-hidden="true" /> Notifications <span>{unreadNotifCount > 0 ? `${unreadNotifCount} unread` : 'View'}</span>
                    </Link>
                    <Link to="/account/security" onClick={closeMenu}>
                      <Shield size={18} aria-hidden="true" /> Account Security <span>View</span>
                    </Link>
                    <Link to="/seller/register" onClick={closeMenu}>
                      <Store size={18} aria-hidden="true" /> Sell on Green Hour Energy <span>Join</span>
                    </Link>
                  </>
                )}
                {isAuthenticated && (
                  <button type="button" onClick={handleLogout}>
                    <LogOut size={18} aria-hidden="true" /> Sign out <span>Exit</span>
                  </button>
                )}
                {!isBootstrapping && !isAuthenticated && (
                  <Link to="/register" onClick={closeMenu}>
                    <UserRound size={18} /> Create Account <span>Register</span>
                  </Link>
                )}
                <Link {...shopLinkProps('/cart')} onClick={closeMenu}>
                  <ShoppingBag size={18} /> Shopping Cart <span>{cartCount > 0 ? `${cartCount} items` : 'View'}</span>
                </Link>
                {!isBootstrapping && !isAuthenticated && (
                  <Link to="/seller/register" onClick={closeMenu}>
                    <Store size={18} aria-hidden="true" /> Sell on Green Hour Energy <span>Register</span>
                  </Link>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
