import { Bell, Heart, LayoutDashboard, MapPin, Package, Shield, ShoppingBag, Store, UserRound } from 'lucide-react'
import { DashboardShell } from './DashboardShell.jsx'

const BUYER_NAV_ITEMS = [
  { to: '/products', label: 'Shop Products', icon: Store },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/cart', label: 'Shopping Cart', icon: ShoppingBag },
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/profile', label: 'Profile', icon: UserRound },
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/notifications', label: 'Notifications', icon: Bell },
  { to: '/account/security', label: 'Security', icon: Shield },
]

export function BuyerDashboardLayout({ breadcrumbs, children }) {
  return (
    <DashboardShell
      portalLabel="Customer"
      navItems={BUYER_NAV_ITEMS}
      breadcrumbs={[{ label: 'Account', to: '/account' }, ...breadcrumbs]}
    >
      {children}
    </DashboardShell>
  )
}
