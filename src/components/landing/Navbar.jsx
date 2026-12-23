import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Store,
  UserRound,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchCart } from '@/api/cart.js';
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext.jsx';
import { clearRecentlyViewedStorage } from '@/hooks/useRecentlyViewed.js';
import { useLandingTheme } from '@/context/LandingThemeContext.jsx';
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js';
import { getScrollBehavior } from '@/hooks/useScrollProgress.js';
import '@/styles/landing/Navbar.css';

function ThemeIcon({ isDark }) {
  return isDark ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const NAV_ITEMS = [
  { label: 'Home', href: '#top' },
  { label: 'New Arrivals', href: '#new-arrivals' },
  { label: 'Our Products', href: '#products' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
];

export default function Navbar({ theme = 'hero', onContactClick }) {
  const { isDark, toggleTheme } = useLandingTheme();
  const { isAuthenticated, role, user, logout, isBootstrapping } = useAuth();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [shadowed, setShadowed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navRef = useRef(null);
  const searchInputRef = useRef(null);

  const isBuyer = isAuthenticated && role === 'buyer';

  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: fetchCart,
    enabled: isBuyer,
    staleTime: 30_000,
  });
  const cartCount = isBuyer ? (cartQuery.data?.summary?.totalQuantity || 0) : 0;

  const shopLinkProps = (dest) =>
    isBuyer
      ? { to: dest }
      : { to: buildBuyerLoginPath(dest), state: { from: dest, notice: 'Sign in to continue shopping.' } };

  const accountHref = isAuthenticated ? getDashboardPathForRole(role) : '/login';
  const sellerHref = role === 'seller' ? '/seller/dashboard' : '/seller/register';

  useEffect(() => {
    let frame = null;
    const onScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        const scrollY = window.scrollY || 0;
        const nextScrolled = scrollY > 36;
        const nextShadowed = scrollY > 10;
        setScrolled((prev) => (prev !== nextScrolled ? nextScrolled : prev));
        setShadowed((prev) => (prev !== nextShadowed ? nextShadowed : prev));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setSearchOpen(false);
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setAccountMenuOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const mobileDrawerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const wasMenuOpenRef = useRef(false);

  useEffect(() => {
    if (!menuOpen) {
      if (wasMenuOpenRef.current) {
        wasMenuOpenRef.current = false;
        menuBtnRef.current?.focus();
      }
      return undefined;
    }

    wasMenuOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('aw-focus-staged');

    const drawer = mobileDrawerRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusables = drawer ? Array.from(drawer.querySelectorAll(focusableSelector)) : [];
    const firstEl = focusables[0];
    const lastEl = focusables[focusables.length - 1];
    firstEl?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !drawer || focusables.length === 0) return;
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl?.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('aw-focus-staged');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const prevCartCountRef = useRef(cartCount);
  const cartBadgeRef = useRef(null);

  useEffect(() => {
    if (prevCartCountRef.current === cartCount) return undefined;
    prevCartCountRef.current = cartCount;
    const badgeEl = cartBadgeRef.current;
    if (!badgeEl) return undefined;
    badgeEl.classList.remove('is-bumping');
    void badgeEl.offsetWidth;
    badgeEl.classList.add('is-bumping');
    const timer = window.setTimeout(() => badgeEl.classList.remove('is-bumping'), 260);
    return () => window.clearTimeout(timer);
  }, [cartCount]);

  const navigateTo = (e, item) => {
    e.preventDefault();
    setMenuOpen(false);
    setSearchOpen(false);
    setAccountMenuOpen(false);

    if (item.isContact && onContactClick) {
      onContactClick();
      return;
    }

    if (item.href === '#top') {
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      return;
    }

    const target = document.querySelector(item.href);
    if (target) {
      target.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    }
  };

  const submitMarketplaceSearch = (rawQuery) => {
    const trimmed = rawQuery.trim();
    const dest = trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products';
    setMenuOpen(false);
    setSearchOpen(false);
    setAccountMenuOpen(false);
    navigate(dest);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    submitMarketplaceSearch(query);
  };

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMenuOpen(false);
    clearRecentlyViewedStorage();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header
      ref={navRef}
      className={`navbar navbar--${theme} ${scrolled ? 'navbar--scrolled' : ''} ${shadowed ? 'navbar--shadowed' : ''}`}
    >
      <nav className="navbar__pill glass glass--pill" aria-label="Primary navigation">
        {/* Left: GREEN HOUR ENERGY Logo + Leaf Emblem */}
        <a
          href="#top"
          className="navbar__brand"
          onClick={(e) => navigateTo(e, { href: '#top' })}
        >
          <span className="navbar__logo-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="navbar__brand-text">
            <span className="navbar__brand-name">Green Hour Energy</span>
            <span className="navbar__brand-sub">Renewable Energy</span>
          </span>
        </a>

        {/* Center: Section Links */}
        <ul className="navbar__links">
          {NAV_ITEMS.map((item) => (
            <li key={item.label} className="navbar__item">
              <a
                href={item.href}
                className="navbar__link"
                onClick={(e) => navigateTo(e, item)}
              >
                <span>{item.label}</span>
              </a>
            </li>
          ))}
        </ul>

        {/* Right: Search Bar + Theme + Sign In + Register + Cart + Seller + Mobile Menu */}
        <div className="navbar__actions">
          <form
            className="navbar__search-bar glass glass--inner"
            role="search"
            onSubmit={handleSearchSubmit}
          >
            <Search size={15} className="navbar__search-bar-icon" aria-hidden="true" />
            <input
              type="search"
              autoComplete="off"
              aria-label="Search marketplace products"
              placeholder="Search products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="navbar__search-input"
            />
            <button
              type="submit"
              className="navbar__search-submit"
              aria-label="Submit search"
              title="Submit search"
            >
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            className={`navbar__search-btn ${searchOpen ? 'navbar__search-btn--active' : ''}`}
            aria-label="Open marketplace search"
            title="Search marketplace"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((prev) => !prev)}
          >
            <Search size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="navbar__theme-btn"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            onClick={toggleTheme}
          >
            <ThemeIcon isDark={isDark} />
          </button>

          <div className="navbar__desktop-nav-actions">
            {isBuyer ? (
              <div className="navbar__account-wrap">
                <button
                  type="button"
                  className="navbar__auth-link"
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                >
                  <UserRound size={15} aria-hidden="true" />
                  <span>{user?.fullName?.split(' ')[0] || 'Account'}</span>
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
                {accountMenuOpen && (
                  <div className="navbar__account-dropdown glass" role="menu">
                    <Link to="/account" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <UserRound size={14} aria-hidden="true" /> My Account
                    </Link>
                    <Link to="/account/orders" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <Package size={14} aria-hidden="true" /> My Orders
                    </Link>
                    <Link to="/account/wishlist" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <Heart size={14} aria-hidden="true" /> Wishlist
                    </Link>
                    <Link to="/account/addresses" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <MapPin size={14} aria-hidden="true" /> Saved Addresses
                    </Link>
                    <Link to="/account/notifications" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <Bell size={14} aria-hidden="true" /> Notifications
                    </Link>
                    <Link to="/account/security" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <Shield size={14} aria-hidden="true" /> Account Security
                    </Link>
                    <Link to="/seller/register" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                      <Store size={14} aria-hidden="true" /> Sell on Green Hour Energy
                    </Link>
                    <button type="button" role="menuitem" onClick={handleLogout}>
                      <LogOut size={14} aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to={accountHref}
                  className="navbar__auth-link"
                  aria-label={isAuthenticated ? 'Open your dashboard' : 'Sign in to account'}
                >
                  <UserRound size={15} aria-hidden="true" />
                  <span>{isAuthenticated ? 'Dashboard' : 'Sign In'}</span>
                </Link>
                {!isAuthenticated && (
                  <Link to="/register" className="navbar__auth-link">
                    <span>Register</span>
                  </Link>
                )}
              </>
            )}

            <Link
              {...shopLinkProps('/cart')}
              className="navbar__cart-link"
              aria-label={`Shopping cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              title={`Shopping cart (${cartCount})`}
            >
              <ShoppingBag size={15} aria-hidden="true" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span ref={cartBadgeRef} className="navbar__cart-badge">{cartCount}</span>
              )}
            </Link>

            {!isBootstrapping && (!isAuthenticated || role === 'seller') && (
              <Link
                to={sellerHref}
                className="navbar__seller-link"
                aria-label={role === 'seller' ? 'Open seller dashboard' : 'Become a seller'}
              >
                <Store size={15} aria-hidden="true" />
                <span>{role === 'seller' ? 'Seller portal' : 'Become a seller'}</span>
              </Link>
            )}
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            className="navbar__menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            title={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-navigation"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="icon-swap" key={menuOpen ? 'open' : 'closed'}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                {menuOpen ? (
                  <path
                    d="M18 6 6 18M6 6l12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M4 7h16M4 12h16M4 17h16"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </span>
          </button>
        </div>
      </nav>

      {/* Tablet Search Glass Popover */}
      {searchOpen && (
        <div className="navbar__search-panel glass" role="search">
          <form className="navbar__search-input-wrap glass glass--inner" onSubmit={handleSearchSubmit}>
            <Search size={16} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              autoComplete="off"
              aria-label="Search marketplace products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search solar panels, inverters, batteries..."
              className="navbar__search-input"
            />
            <button type="submit" className="navbar__search-panel-btn">
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Glassmorphism Drawer */}
      <div
        id="landing-mobile-navigation"
        ref={mobileDrawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
        className={`navbar__mobile-drawer glass ${menuOpen ? 'navbar__mobile-drawer--open' : ''}`}
      >
        <form
          className="navbar__search-input-wrap navbar__mobile-search glass glass--inner"
          role="search"
          onSubmit={handleSearchSubmit}
        >
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            autoComplete="off"
            aria-label="Search marketplace products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search solar panels, inverters..."
            className="navbar__search-input"
          />
          <button type="submit" className="navbar__search-panel-btn">
            Search
          </button>
        </form>

        {NAV_ITEMS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="navbar__mobile-link"
            onClick={(e) => navigateTo(e, item)}
          >
            <span>{item.label}</span>
          </a>
        ))}

        <div className="navbar__mobile-utility">
          <Link
            to={accountHref}
            className="navbar__mobile-utility-link"
            onClick={() => setMenuOpen(false)}
          >
            <UserRound size={15} aria-hidden="true" />
            <span>{isBuyer ? 'My Account' : isAuthenticated ? 'Dashboard' : 'Sign In'}</span>
          </Link>

          {!isAuthenticated ? (
            <Link
              to="/register"
              className="navbar__mobile-utility-link"
              onClick={() => setMenuOpen(false)}
            >
              <span>Register</span>
            </Link>
          ) : (
            <button
              type="button"
              className="navbar__mobile-utility-link"
              onClick={handleLogout}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}

          <Link
            {...shopLinkProps('/cart')}
            className="navbar__mobile-utility-link"
            onClick={() => setMenuOpen(false)}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            <span>Cart{cartCount > 0 ? ` (${cartCount})` : ''}</span>
          </Link>

          {!isBootstrapping && (!isAuthenticated || role === 'seller') && (
            <Link
              to={sellerHref}
              className="navbar__mobile-seller-link"
              onClick={() => setMenuOpen(false)}
            >
              <Store size={15} aria-hidden="true" />
              <span>{role === 'seller' ? 'Seller portal' : 'Become a seller'}</span>
            </Link>
          )}
        </div>

        {isBuyer && (
          <div className="navbar__mobile-account-links">
            <Link to="/account/orders" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><Package size={15} aria-hidden="true" /> My Orders</span>
            </Link>
            <Link to="/account/wishlist" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><Heart size={15} aria-hidden="true" /> Wishlist</span>
            </Link>
            <Link to="/account/addresses" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><MapPin size={15} aria-hidden="true" /> Saved Addresses</span>
            </Link>
            <Link to="/account/notifications" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><Bell size={15} aria-hidden="true" /> Notifications</span>
            </Link>
            <Link to="/account/security" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><Shield size={15} aria-hidden="true" /> Account Security</span>
            </Link>
            <Link to="/seller/register" className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-2"><Store size={15} aria-hidden="true" /> Sell on Green Hour Energy</span>
            </Link>
          </div>
        )}

        <button
          type="button"
          className="navbar__mobile-theme-btn"
          aria-label="Toggle dark mode"
          aria-pressed={isDark}
          onClick={toggleTheme}
        >
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          <ThemeIcon isDark={isDark} />
        </button>
      </div>
    </header>
  );
}
