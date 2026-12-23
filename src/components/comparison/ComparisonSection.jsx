import { ComparisonValue } from './ComparisonValue.jsx'

export function ComparisonSection({ title, colCount, rows }) {
  if (!rows || rows.length === 0) return null

  return (
    <>
      <tr className="cmp-sec-row">
        <th scope="colgroup" colSpan={colCount + 1} className="cmp-sec-heading">
          {title}
        </th>
      </tr>
      {rows.map((row) => (
        <tr key={row.key} className={row.hasDifference ? 'cmp-row is-different' : 'cmp-row'}>
          <th scope="row" className="cmp-row-label">
            <span className="cmp-row-label-text">{row.label}</span>
            {row.hasDifference && (
              <span className="cmp-diff-tag" aria-label="Values differ across products">
                Differs
              </span>
            )}
          </th>
          {row.cells.map((cell, idx) => (
            <td key={`${row.key}-${idx}`} className="cmp-cell">
              <ComparisonValue value={cell.display} isMissing={cell.isMissing} srLabel={cell.srLabel} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
