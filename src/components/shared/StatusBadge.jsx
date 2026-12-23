import { AlertTriangle, CheckCircle2, CircleDashed, Clock, XCircle } from 'lucide-react'

const STATUS_TONE_MAP = {
  paid: 'success',
  captured: 'success',
  refunded: 'success',
  approved: 'success',
  published: 'success',
  verified: 'success',
  in_stock: 'success',
  delivered: 'success',
  completed: 'success',
  active: 'success',
  resolved: 'success',
  success: 'success',
  placed: 'warning',
  authorized: 'warning',
  partially_refunded: 'warning',
  accepted: 'warning',
  packed: 'warning',
  shipped: 'warning',
  pending: 'warning',
  pending_review: 'warning',
  pending_verification: 'warning',
  submitted: 'warning',
  under_review: 'warning',
  resubmitted: 'warning',
  needs_info: 'warning',
  in_progress: 'warning',
  low_stock: 'warning',
  open: 'warning',
  warning: 'warning',
  awaiting_payment: 'neutral',
  created: 'neutral',
  draft: 'neutral',
  unpublished: 'neutral',
  archived: 'neutral',
  inactive: 'neutral',
  deactivated: 'neutral',
  hidden: 'neutral',
  neutral: 'neutral',
  cancelled: 'danger',
  rejected: 'danger',
  failed: 'danger',
  expired: 'danger',
  deleted: 'danger',
  out_of_stock: 'danger',
  needs_review_payment: 'danger',
  suspended: 'danger',
  danger: 'danger',
}

const TONE_ICON_MAP = {
  success: CheckCircle2,
  warning: Clock,
  danger: XCircle,
  neutral: CircleDashed,
}

export function StatusBadge({ status, label, tone: explicitTone }) {
  const key = String(status || 'unknown').toLowerCase()
  const tone = explicitTone || STATUS_TONE_MAP[key] || 'neutral'
  const text = label || String(status || 'unknown').replace(/_/g, ' ')
  const Icon = key === 'needs_info' || key === 'low_stock' || key === 'needs_review_payment' ? AlertTriangle : (TONE_ICON_MAP[tone] || CircleDashed)

  return (
    <span className={`dash-status-pill is-${tone}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{text}</span>
    </span>
  )
}
