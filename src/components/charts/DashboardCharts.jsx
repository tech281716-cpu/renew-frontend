import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatINR } from '@/utils/format.js'

const DONUT_COLORS = ['#159A92', '#E9AC32', '#087F78', '#38B2AC', '#64748B', '#F59E0B', '#DC2626']

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.94)',
  border: '1px solid rgba(21, 154, 146, 0.22)',
  borderRadius: '12px',
  boxShadow: '0 10px 26px rgba(23, 43, 42, 0.12)',
  color: '#172B2A',
  fontSize: '12px',
}

function shortDateLabel(isoDate) {
  if (!isoDate) return ''
  const [, m, d] = String(isoDate).split('-')
  return m && d ? `${d}/${m}` : isoDate
}

export function SalesLineChart({ data = [], primaryKey = 'gmvPaise', primaryLabel = 'GMV', secondaryKey, secondaryLabel }) {
  const totalPrimary = data.reduce((sum, item) => sum + Number(item?.[primaryKey] || 0), 0)
  const summary = `${primaryLabel} trend across ${data.length} ${data.length === 1 ? 'period' : 'periods'}, total ${formatINR(totalPrimary)}.`

  return (
    <figure className="dash-chart-figure">
      <div className="dash-chart-box" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height={250} minWidth={200} minHeight={220}>
          <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(23, 43, 42, 0.1)" />
            <XAxis dataKey="date" tickFormatter={shortDateLabel} tick={{ fontSize: 11, fill: '#475569' }} />
            <YAxis
              tickFormatter={(v) => `₹${Math.round(Number(v || 0) / 100).toLocaleString('en-IN')}`}
              tick={{ fontSize: 11, fill: '#475569' }}
              width={76}
            />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [formatINR(Number(value || 0)), name]}
            labelFormatter={(label) => `Date (IST): ${label}`}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey={primaryKey}
            name={primaryLabel}
            stroke="#159A92"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#E9AC32', stroke: '#FFFFFF', strokeWidth: 2 }}
          />
          {secondaryKey && (
            <Line
              type="monotone"
              dataKey={secondaryKey}
              name={secondaryLabel}
              stroke="#E9AC32"
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4, fill: '#087F78', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="dash-chart-summary">{summary}</figcaption>
    </figure>
  )
}

export function StatusDonutChart({ data = [] }) {
  const totalCount = data.reduce((sum, item) => sum + Number(item?.count || 0), 0)
  const summary = `Status distribution across ${totalCount} ${totalCount === 1 ? 'record' : 'records'}: ${data
    .slice(0, 4)
    .map((d) => `${String(d.status || '').replace(/_/g, ' ')} (${d.count})`)
    .join(', ')}.`

  return (
    <figure className="dash-chart-figure">
      <div className="dash-chart-box" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height={250} minWidth={200} minHeight={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={86}
              paddingAngle={2}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.status} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value, name) => [Number(value || 0), String(name).replace(/_/g, ' ')]} />
            <Legend formatter={(value) => String(value).replace(/_/g, ' ')} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="dash-chart-summary">{summary}</figcaption>
    </figure>
  )
}

export function RankedBarChart({ data = [], nameKey, valueKey, valueLabel = 'Revenue', fill = '#159A92' }) {
  const top = data[0]
  const summary = top
    ? `Top ${valueLabel.toLowerCase()} by ${data.length} entries; leading: ${top[nameKey]} (${formatINR(Number(top[valueKey] || 0))}).`
    : `${valueLabel} breakdown.`

  return (
    <figure className="dash-chart-figure">
      <div className="dash-chart-box" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height={240} minWidth={200} minHeight={200}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(23, 43, 42, 0.1)" />
            <XAxis
              type="number"
              tickFormatter={(v) => `₹${Math.round(Number(v || 0) / 100).toLocaleString('en-IN')}`}
              tick={{ fontSize: 11, fill: '#475569' }}
            />
            <YAxis type="category" dataKey={nameKey} width={118} tick={{ fontSize: 11, fill: '#142625' }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [formatINR(Number(value || 0)), valueLabel]} />
            <Bar dataKey={valueKey} name={valueLabel} fill={fill} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="dash-chart-summary">{summary}</figcaption>
    </figure>
  )
}
