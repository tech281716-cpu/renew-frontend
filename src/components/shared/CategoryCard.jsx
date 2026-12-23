import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'

export function CategoryCard({ title, description, image, imageAlt, id, slug }) {
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'

  const content = (
    <>
      <div className="category-image-wrap">
        <img src={image} alt={imageAlt} loading="lazy" width="640" height="460" />
        <span className="category-arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
      </div>
      <div className="category-copy">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <span className="category-index">{id}</span>
      </div>
    </>
  )

  if (slug) {
    const dest = `/products?category=${encodeURIComponent(slug)}`
    const to = isBuyer ? dest : buildBuyerLoginPath(dest)
    const state = isBuyer ? undefined : { from: dest, notice: 'Sign in to continue shopping.' }
    return (
      <Link className="category-card" to={to} state={state} aria-label={`Explore ${title}`}>
        {content}
      </Link>
    )
  }

  return (
    <a className="category-card" href="#products" aria-label={`Explore ${title}`}>
      {content}
    </a>
  )
}
