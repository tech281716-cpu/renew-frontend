import { CheckCircle2, Clock, History, LayoutDashboard, Shield, XCircle } from 'lucide-react'
import { DashboardShell } from './DashboardShell.jsx'

const IMAGE_VERIFIER_NAV_GROUPS = [
  {
    id: 'overview',
    label: null,
    items: [
      { to: '/image-verifier/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: 'moderation',
    label: 'Image Moderation',
    items: [
      { to: '/image-verifier/pending', label: 'Pending verification', icon: Clock },
      { to: '/image-verifier/approved', label: 'Approved images', icon: CheckCircle2 },
      { to: '/image-verifier/rejected', label: 'Rejected images', icon: XCircle },
      { to: '/image-verifier/history', label: 'Verification history', icon: History },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      { to: '/image-verifier/security', label: 'Account security', icon: Shield },
    ],
  },
]

export function ImageVerifierDashboardLayout({ breadcrumbs, children }) {
  return (
    <DashboardShell
      portalLabel="Image Verifier"
      navGroups={IMAGE_VERIFIER_NAV_GROUPS}
      breadcrumbs={[{ label: 'Image Verifier', to: '/image-verifier/dashboard' }, ...breadcrumbs]}
    >
      {children}
    </DashboardShell>
  )
}
