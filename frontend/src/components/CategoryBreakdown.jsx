import { currency } from '../lib/format.js';

/** Ranked share-of-spend rows per category. */
export default function CategoryBreakdown({ byCategory, total }) {
  if (!byCategory?.length) {
    return <p className="muted">No categories to break down yet.</p>;
  }
  return (
    <ul className="category-list">
      {byCategory.map((row) => {
        const share = total > 0 ? (row.total / total) * 100 : 0;
        return (
          <li key={row.category}>
            <div className="category-row">
              <span>
                {row.category} <span className="muted">({row.count})</span>
              </span>
              <span>
                {currency(row.total)} · {share.toFixed(1)}%
              </span>
            </div>
            <div className="share-track">
              <div className="share-fill" style={{ width: `${Math.max(share, 1)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
