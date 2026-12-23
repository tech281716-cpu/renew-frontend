import {
  FileCheck,
  FileEdit,
  FilePlus,
  FileText,
  Flame,
  FolderTree,
  Globe,
  History,
  Image,
  LayoutDashboard,
  Shield,
} from 'lucide-react'
import { DashboardShell } from './DashboardShell.jsx'

const BLOG_MANAGER_NAV_GROUPS = [
  {
    id: 'overview',
    label: null,
    items: [
      { to: '/blog-manager/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: 'editorial',
    label: 'Editorial',
    items: [
      { to: '/blog-manager/posts', label: 'All Articles', icon: FileText, end: true },
      { to: '/blog-manager/posts/new', label: 'Create Article', icon: FilePlus },
      { to: '/blog-manager/drafts', label: 'Drafts', icon: FileEdit },
      { to: '/blog-manager/published', label: 'Published News', icon: FileCheck },
      { to: '/blog-manager/trending', label: 'Trending News', icon: Flame },
      { to: '/blog-manager/landing-news', label: 'Landing News', icon: Globe },
    ],
  },
  {
    id: 'library',
    label: 'Taxonomy & Media',
    items: [
      { to: '/blog-manager/categories', label: 'Categories', icon: FolderTree },
      { to: '/blog-manager/media', label: 'Media Library', icon: Image },
      { to: '/blog-manager/activity', label: 'Activity History', icon: History },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      { to: '/blog-manager/security', label: 'Account security', icon: Shield },
    ],
  },
]

export function BlogManagerDashboardLayout({ breadcrumbs, children }) {
  return (
    <DashboardShell
      portalLabel="Blog Manager"
      navGroups={BLOG_MANAGER_NAV_GROUPS}
      breadcrumbs={[{ label: 'Blog Manager', to: '/blog-manager/dashboard' }, ...breadcrumbs]}
    >
      {children}
    </DashboardShell>
  )
}
