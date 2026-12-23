export function ComparisonValue({ value, isMissing = false, srLabel }) {
  const text = isMissing || value === null || value === undefined || value === '' ? 'Not specified' : value

  if (isMissing || text === 'Not specified' || text === '—') {
    return (
      <span className="cmp-val cmp-val--missing">
        <span aria-hidden="true">{text === '—' ? '—' : 'Not specified'}</span>
        <span className="sr-only">{srLabel || 'Not specified'}</span>
      </span>
    )
  }

  return <span className="cmp-val">{text}</span>
}
