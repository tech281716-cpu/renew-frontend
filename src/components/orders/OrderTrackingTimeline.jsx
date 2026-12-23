import { AlertTriangle, Check, Clock, Package, PackageCheck, Truck } from 'lucide-react'

const STAGES = [
  { key: 'placed', label: 'Placed', icon: Clock },
  { key: 'accepted', label: 'Accepted', icon: Check },
  { key: 'packed', label: 'Packed', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
]

const STAGE_ORDER = {
  placed: 0,
  accepted: 1,
  packed: 2,
  shipped: 3,
  delivered: 4,
  completed: 5,
}

export function OrderTrackingTimeline({ status, events = [], cancellationReason = null, cancelledRole = null }) {
  const normalized = String(status || '').toLowerCase()
  const isCancelled = normalized === 'cancelled' || normalized === 'rejected'
  const isAwaitingPayment = normalized === 'awaiting_payment'

  const eventMap = new Map()
  for (const ev of events || []) {
    if (ev?.toStatus && !eventMap.has(ev.toStatus)) {
      eventMap.set(ev.toStatus, ev)
    }
  }

  const reachedIndex = STAGE_ORDER[normalized] ?? -1

  return (
    <div className="space-y-3">
      {isAwaitingPayment && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Awaiting payment confirmation before seller fulfilment begins.
        </div>
      )}

      {isCancelled && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 flex items-start gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="capitalize">{normalized}</strong>
            {cancelledRole ? ` by ${cancelledRole}` : ''}
            {cancellationReason ? `: ${cancellationReason}` : '.'}
          </div>
        </div>
      )}

      <ol
        className="grid grid-cols-1 sm:grid-cols-5 gap-2"
        aria-label="Order fulfilment timeline"
      >
        {STAGES.map((stage, idx) => {
          const ev = eventMap.get(stage.key)
          const reached = !isAwaitingPayment && (reachedIndex >= idx || Boolean(ev))
          const Icon = stage.icon
          const timestamp = ev?.createdAt
            ? new Date(ev.createdAt).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })
            : null

          return (
            <li
              key={stage.key}
              className={`rounded-xl border px-3 py-2 flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1 text-xs ${
                reached
                  ? 'border-teal-300 bg-teal-50/70 text-teal-950'
                  : 'border-slate-200 bg-white/60 text-slate-400'
              }`}
            >
              <span
                className={`inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${
                  reached ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
                aria-hidden="true"
              >
                <Icon size={13} />
              </span>
              <div className="min-w-0">
                <div className="font-semibold">{stage.label}</div>
                {timestamp && <div className="text-[11px] opacity-80">{timestamp}</div>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
