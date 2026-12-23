import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchCatalogCategories } from '@/api/catalog.js'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'
import { BrandWordmark } from './BrandWordmark.jsx'

export function SiteFooter() {
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', 'nav'],
    queryFn: () => fetchCatalogCategories({ limit: 8 }),
    staleTime: 5 * 60_000,
  })
  const categories = (categoriesQuery.data?.items || []).slice(0, 6)

  const shopLinkProps = (dest) =>
    isBuyer
      ? { to: dest }
      : { to: buildBuyerLoginPath(dest), state: { from: dest, notice: 'Sign in to continue shopping.' } }

  return (
    <footer className="site-footer footer-glossy">
      <div className="footer-main">
        <div className="footer-brand-block">
          <BrandWordmark light />
          <p>Renewable energy hardware, structured technical specifications, and multi-seller discovery across India.</p>
        </div>

        <div className="footer-group">
          <h2>Marketplace</h2>
          <ul>
            <li><Link to="/products">All Products</Link></li>
            <li><Link {...shopLinkProps('/cart')}>Shopping Cart</Link></li>
            <li><Link to="/subsidies">Government Subsidies</Link></li>
            <li><Link to="/news">Clean Energy News</Link></li>
            <li><Link to="/blog">Editorial Blog</Link></li>
          </ul>
        </div>

        <div className="footer-group">
          <h2>Categories</h2>
          <ul>
            {categories.length > 0 ? (
              categories.map((cat) => (
                <li key={cat.id || cat.slug}>
                  <Link to={`/category/${cat.slug}`}>{cat.name}</Link>
                </li>
              ))
            ) : (
              <li><Link to="/products">Browse All Categories</Link></li>
            )}
          </ul>
        </div>

        <div className="footer-group">
          <h2>Accounts &amp; Portals</h2>
          <ul>
            <li><Link to={isBuyer ? '/account' : '/login'}>{isBuyer ? 'My Account' : 'Customer Sign in'}</Link></li>
            <li><Link to="/register">Customer Registration</Link></li>
            <li><Link to="/seller/register">Become a Seller</Link></li>
            <li><Link to="/seller/login">Seller Sign in</Link></li>
          </ul>
        </div>

        <div className="footer-group">
          <h2>Official Guidance</h2>
          <ul>
            <li>
              <a href="https://pmsuryaghar.gov.in/" target="_blank" rel="noreferrer">
                PM Surya Ghar Portal <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            </li>
            <li><Link to="/subsidies">MNRE &amp; State Schemes</Link></li>
            <li><span className="footer-muted-note">Verified Multi-Vendor Marketplace</span></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Green Hour Energy · Renewable Energy Marketplace</span>
        <span>Verified sellers, structured technical specifications, and secure multi-vendor checkout across India.</span>
      </div>
    </footer>
  )
}
