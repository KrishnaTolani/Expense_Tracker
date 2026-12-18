import { currency, monthName } from '../lib/format.js';

/** Horizontal bar chart of monthly totals; heights scale to the max month. */
export default function TrendChart({ monthly }) {
  if (!monthly?.length) {
    return <p className="muted">No spending recorded in the last six months.</p>;
  }
  const max = Math.max(...monthly.map((m) => m.total), 1);

  return (
    <div className="bar-chart" role="img" aria-label="Monthly spending totals">
      {monthly.map((m) => (
        <div key={`${m.year}-${m.month}`} className="bar-col" title={`${currency(m.total)}`}>
          <span className="bar-value">{currency(m.total)}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${Math.max((m.total / max) * 100, 4)}%` }} />
          </div>
          <span className="bar-label">{monthName(m.year, m.month)}</span>
        </div>
      ))}
    </div>
  );
}
