import { ExternalLink, Truck } from 'lucide-react'
import { formatINR } from '@/utils/format.js'

function isSafeHttpUrl(raw) {
  if (!raw) return false
  try {
    const u = new URL(String(raw).trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export function ShipmentInfoCard({ courier, trackingNumber, trackingUrl, shippedAt, deliveredAt, estimatedDeliveryAt }) {
  if (!courier && !trackingNumber) return null
  const safeUrl = isSafeHttpUrl(trackingUrl) ? String(trackingUrl).trim() : null

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs space-y-1">
      <div className="font-semibold text-slate-800 flex flex-wrap items-center gap-1.5">
        <Truck size={14} className="text-teal-700" aria-hidden="true" />
        <span>Shipment: {courier || 'Courier'}</span>
        {trackingNumber && <span className="font-mono text-slate-700">· {trackingNumber}</span>}
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-teal-700 underline ml-auto"
          >
            Track package <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
      </div>
      {(shippedAt || deliveredAt || estimatedDeliveryAt) && (
        <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-2">
          {shippedAt && <span>Shipped: {new Date(shippedAt).toLocaleString('en-IN')}</span>}
          {deliveredAt && <span>Delivered: {new Date(deliveredAt).toLocaleString('en-IN')}</span>}
          {estimatedDeliveryAt && !deliveredAt && (
            <span>
              Est. delivery (seller-provided, not guaranteed):{' '}
              {new Date(estimatedDeliveryAt).toLocaleDateString('en-IN')}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export function RefundSummaryCard({ refundSummary, refunds = [] }) {
  if (!refundSummary || (refundSummary.obligatedPaise <= 0 && refunds.length === 0)) {
    return null
  }

  return (
    <div style={{ border: '1px solid var(--aw-border)', borderRadius: 10, padding: 14, display: 'grid', gap: 6 }}>
      <strong>Refund summary &amp; timeline</strong>
      <p style={{ margin: 0, fontSize: 13 }}>
        Obligated: <strong>{formatINR(refundSummary.obligatedPaise)}</strong> · Confirmed refunded:{' '}
        <strong>{formatINR(refundSummary.confirmedRefundedPaise)}</strong> · Processing:{' '}
        <strong>{formatINR(refundSummary.pendingRefundPaise)}</strong> · Outstanding:{' '}
        <strong>{formatINR(refundSummary.outstandingPaise)}</strong>
      </p>
      {refunds.length === 0 ? (
        <p style={{ margin: 0, fontSize: 12, color: 'var(--aw-grey)' }}>
          Refund obligation recorded and awaiting administrator initiation.
        </p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          {refunds.map((rf) => (
            <li key={rf.id}>
              {formatINR(rf.amountPaise)} ({rf.refundType}) —{' '}
              <strong>
                {rf.status === 'processed'
                  ? 'Confirmed processed by payment provider'
                  : rf.status === 'failed'
                    ? 'Refund attempt failed (under review)'
                    : 'Refund initiated / awaiting provider confirmation'}
              </strong>{' '}
              · Ref: {rf.providerRefundId || rf.receipt}
              {rf.confirmedAt ? ` · Confirmed ${new Date(rf.confirmedAt).toLocaleString('en-IN')}` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
