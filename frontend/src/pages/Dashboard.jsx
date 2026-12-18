import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchExpenseSummary, listExpenses } from '../api/expenses.js';
import { currency, shortDate } from '../lib/format.js';
import StatCard from '../components/StatCard.jsx';
import TrendChart from '../components/TrendChart.jsx';
import CategoryBreakdown from '../components/CategoryBreakdown.jsx';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchExpenseSummary(), listExpenses({ limit: 5 })])
      .then(([sum, list]) => {
        if (!cancelled) {
          setSummary(sum);
          setRecent(list.data);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="banner banner-error">{error}</p>;
  if (!summary) return <p className="muted">Loading dashboard…</p>;

  const average = summary.count > 0 ? summary.total / summary.count : 0;
  const thisMonth = summary.monthly.at(-1)?.total ?? 0;

  return (
    <section>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link className="btn btn-primary" to="/expenses">
          Manage expenses
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard label="Total spent" value={currency(summary.total)} hint={`${summary.count} expenses recorded`} />
        <StatCard label="This month" value={currency(thisMonth)} hint="Latest month in the trend" />
        <StatCard label="Average expense" value={currency(average)} hint="Total / number of expenses" />
      </div>

      <div className="panel-grid">
        <section className="panel">
          <h2>Monthly trend</h2>
          <TrendChart monthly={summary.monthly} />
        </section>
        <section className="panel">
          <h2>Spend by category</h2>
          <CategoryBreakdown byCategory={summary.byCategory} total={summary.total} />
        </section>
      </div>

      <section className="panel">
        <h2>Recent expenses</h2>
        {recent.length === 0 ? (
          <p className="muted">
            Nothing recorded yet. <Link to="/expenses">Add your first expense</Link>.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((e) => (
                <tr key={e.id}>
                  <td>{shortDate(e.date)}</td>
                  <td>{e.category}</td>
                  <td>{e.note || '—'}</td>
                  <td className="num">{currency(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </section>
  );
}
