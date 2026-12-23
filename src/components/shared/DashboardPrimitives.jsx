import { createElement, useEffect } from 'react'
import { AlertCircle, Inbox, Loader2, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'

export function DashboardPageHeader({ title, description, action }) {
  return (
    <div className="dash-page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="dash-page-action">{action}</div>}
    </div>
  )
}

export function SummaryCard({ label, value, icon, note, trend, to }) {
  const TrendIcon = trend?.direction === 'up' ? TrendingUp : trend?.direction === 'down' ? TrendingDown : Minus
  const inner = (
    <div className="dash-summary-card">
      <div className="dash-summary-top">
        <span className="dash-summary-label">{label}</span>
        {icon && <span className="dash-summary-icon">{createElement(icon, { size: 17, 'aria-hidden': 'true' })}</span>}
      </div>
      <div className="dash-summary-value">{value}</div>
      {trend?.text && (
        <div className={`dash-summary-trend is-${trend.direction || 'flat'}`}>
          <TrendIcon size={14} aria-hidden="true" />
          <span>{trend.text}</span>
        </div>
      )}
      {note && <div className="dash-summary-note">{note}</div>}
    </div>
  )

  return to ? <Link className="dash-summary-link" to={to}>{inner}</Link> : inner
}

export function DashboardState({ state, title, message, onRetry, actionLabel, actionTo }) {
  return (
    <div className={`dash-state-box is-${state}`} role={state === 'error' ? 'alert' : 'status'}>
      <div className="dash-state-icon" aria-hidden="true">
        {state === 'loading' && <Loader2 size={22} className="auth-spinner" />}
        {state === 'error' && <AlertCircle size={22} />}
        {state === 'empty' && <Inbox size={22} />}
      </div>
      <h2>{title}</h2>
      <p>{message}</p>
      {state === 'error' && onRetry && (
        <button className="button button-outline" type="button" onClick={onRetry}>Try again</button>
      )}
      {state === 'empty' && actionLabel && actionTo && (
        <Link className="button button-amber" to={actionTo}>{actionLabel}</Link>
      )}
    </div>
  )
}

export function DataTable({ caption, columns, rows, getRowKey, onRowClick, pinFirstColumn }) {
  const shouldPinFirst = pinFirstColumn ?? columns.length > 2
  const isNumericCol = (col) =>
    Boolean(col.numeric || col.align === 'right' || /^(price|amount|total|qty|stock|count|revenue|payout|commission|net|gross)$/i.test(String(col.key || '')))

  return (
    <div className="dash-table-wrap">
      <table className={`dash-table${shouldPinFirst ? ' is-pin-first' : ''}`}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className={isNumericCol(col) ? 'is-numeric' : undefined}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const interactive = typeof onRowClick === 'function'
            return (
              <tr
                key={getRowKey(row)}
                className={interactive ? 'is-interactive' : undefined}
                tabIndex={interactive ? 0 : undefined}
                onClick={interactive ? () => onRowClick(row) : undefined}
                onKeyDown={
                  interactive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onRowClick(row)
                        }
                      }
                    : undefined
                }
              >
                {columns.map((col) => {
                  const rendered = col.render(row)
                  const isPlainLongText = typeof rendered === 'string' && rendered.length > 36
                  return (
                    <td
                      key={col.key}
                      className={isNumericCol(col) ? 'is-numeric' : undefined}
                      title={isPlainLongText ? rendered : undefined}
                    >
                      {isPlainLongText ? <span className="dash-table-truncate">{rendered}</span> : rendered}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function TableSkeleton({ rows = 6, columns = 5, label = 'Loading table data' }) {
  return (
    <div className="dash-table-wrap" aria-busy="true" aria-label={label}>
      <table className="dash-table dash-table-skeleton">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, idx) => (
              <th key={idx} scope="col">
                <span className="dash-skeleton-line is-sm" style={{ display: 'block', width: '70%' }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rIdx) => (
            <tr key={rIdx}>
              {Array.from({ length: columns }).map((__, cIdx) => (
                <td key={cIdx}>
                  <span
                    className="dash-skeleton-line"
                    style={{ display: 'block', width: cIdx === 0 ? '85%' : cIdx === columns - 1 ? '55%' : '70%' }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined
    document.body.classList.add('aw-focus-staged')
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('aw-focus-staged')
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div className="dash-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="dash-modal-card">
        <h2 id="confirm-dialog-title">{title}</h2>
        {(message || description) && <p>{message || description}</p>}
        {children}
        <div className="dash-modal-actions">
          <button className="button button-outline" type="button" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            className={`button ${tone === 'danger' ? 'button-danger-outline' : 'button-navy'}`}
            type="button"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
