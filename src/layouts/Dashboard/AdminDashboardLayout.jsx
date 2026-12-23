import {
  CreditCard,
  FileText,
  FolderCheck,
  FolderTree,
  Globe,
  History,
  Image,
  Landmark,
  LayoutDashboard,
  Package,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Store,
  UserCheck,
  Users,
} from 'lucide-react'
import { DashboardShell } from './DashboardShell.jsx'

const ADMIN_NAV_GROUPS = [
  {
    id: 'overview',
    label: null,
    items: [{ to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true }],
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    items: [
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/sellers', label: 'Sellers', icon: Store },
      { to: '/admin/category-requests', label: 'Category requests', icon: FolderCheck },
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/image-history', label: 'Image verification history', icon: History },
      { to: '/admin/categories', label: 'Categories & brands', icon: FolderTree },
      { to: '/admin/banners', label: 'Banner Management', icon: Image },
    ],
  },
  {
    id: 'operations',
    label: 'Commerce & Ops',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/admin/reviews', label: 'Reviews', icon: Star },
      { to: '/admin/subsidies', label: 'Subsidies', icon: Landmark },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/refunds', label: 'Refunds', icon: RotateCcw },
    ],
  },
  {
    id: 'editorial',
    label: 'Blog & News',
    items: [
      { to: '/admin/blog/posts', label: 'Articles & Oversight', icon: FileText },
      { to: '/admin/blog/landing-news', label: 'Landing News', icon: Globe },
      { to: '/admin/blog/activity', label: 'Editorial Activity', icon: History },
    ],
  },
  {
    id: 'system',
    label: 'Governance',
    items: [
      { to: '/admin/staff', label: 'Staff management', icon: UserCheck },
      { to: '/admin/audit', label: 'Audit logs', icon: FileText },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/security', label: 'Security', icon: Shield },
    ],
  },
]

export function AdminDashboardLayout({ breadcrumbs, children }) {
  return (
    <DashboardShell
      portalLabel="Super Admin"
      navGroups={ADMIN_NAV_GROUPS}
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, ...breadcrumbs]}
    >
      {children}
    </DashboardShell>
  )
}
