import { useComparison } from '@/features/comparison/useComparison.js'

export function ComparisonFeedback({ className = '' }) {
  const { lastFeedback, selectedCount } = useComparison()

  const text =
    lastFeedback?.message ||
    (selectedCount === 1 ? 'Select one more product to compare.' : '')

  return (
    <div
      className={`cmp-feedback${lastFeedback?.type ? ` is-${lastFeedback.type}` : ''}${className ? ` ${className}` : ''}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {text ? <span>{text}</span> : null}
    </div>
  )
}
