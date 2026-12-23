export function StatusIndicator({ tone = 'neutral', children, className = '' }) {
  return <span className={`status-indicator status-indicator-${tone} ${className}`.trim()}><span className="status-indicator-mark" aria-hidden="true" />{children}</span>
}
