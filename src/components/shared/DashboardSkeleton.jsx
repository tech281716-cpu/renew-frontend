export function SummarySkeletonGrid({ count = 6 }) {
  return (
    <div className="dash-summary-grid" aria-busy="true" aria-label="Loading summary metrics">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="dash-summary-card dash-skeleton-card">
          <div className="dash-skeleton-line is-sm" />
          <div className="dash-skeleton-line is-lg" />
          <div className="dash-skeleton-line is-md" />
        </div>
      ))}
    </div>
  )
}

export function WidgetSkeleton({ height = 220, label = 'Loading widget' }) {
  return (
    <div className="dash-skeleton-widget" style={{ minHeight: `${height}px` }} aria-busy="true" aria-label={label}>
      <div className="dash-skeleton-line is-md" />
      <div className="dash-skeleton-block" />
    </div>
  )
}

const RANGES = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
]

export function RangeSelector({ value, onChange, label = 'Date range' }) {
  return (
    <div className="dash-range-group" role="group" aria-label={label}>
      {RANGES.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`dash-range-btn${value === opt.value ? ' is-active' : ''}`}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
