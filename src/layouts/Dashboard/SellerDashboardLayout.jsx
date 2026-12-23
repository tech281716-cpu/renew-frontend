import {
  BadgeCheck,
  Bell,
  Boxes,
  FolderCheck,
  IndianRupee,
  LayoutDashboard,
  Package,
  Shield,
  ShoppingBag,
  Store,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext.jsx'
import { DashboardShell } from './DashboardShell.jsx'

const SELLER_NAV_GROUPS = [
  {
    id: 'overview',
    label: null,
    items: [{ to: '/seller/dashboard', label: 'Overview', icon: LayoutDashboard, end: true }],
  },
  {
    id: 'store',
    label: 'Store & KYC',
    items: [
      { to: '/seller/profile', label: 'Business profile', icon: Store },
      { to: '/seller/verification', label: 'Verification', icon: BadgeCheck },
      { to: '/seller/categories', label: 'Categories', icon: FolderCheck },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog & Orders',
    items: [
      { to: '/seller/products', label: 'Products', icon: Package },
      { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
      { to: '/seller/orders', label: 'Orders', icon: ShoppingBag },
    ],
  },
  {
    id: 'account',
    label: 'Finance & Account',
    items: [
      { to: '/seller/earnings', label: 'Earnings', icon: IndianRupee },
      { to: '/seller/notifications', label: 'Notifications', icon: Bell },
      { to: '/seller/security', label: 'Security', icon: Shield },
    ],
  },
]

export function SellerDashboardLayout({ breadcrumbs, children }) {
  const { sellerProfile } = useAuth()
  const storeLabel = sellerProfile?.storeName || 'Seller'
  const kycStatus = sellerProfile?.kycStatus || 'draft'

  return (
    <DashboardShell
      portalLabel={`Seller · ${kycStatus}`}
      navGroups={SELLER_NAV_GROUPS}
      breadcrumbs={[{ label: storeLabel, to: '/seller/dashboard' }, ...breadcrumbs]}
    >
      {children}
    </DashboardShell>
  )
}
