import { Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'

export function BrandWordmark({ light = false, onClick }) {
  return (
    <Link className={`brand-wordmark${light ? ' brand-wordmark-light' : ''}`} to="/" onClick={onClick} aria-label="Green Hour Energy home">
      <span className="brand-symbol" aria-hidden="true"><Leaf size={18} strokeWidth={1.9} /></span>
      <span className="brand-name">Green Hour <span>Energy</span></span>
    </Link>
  )
}
