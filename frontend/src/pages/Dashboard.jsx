import { useAuth } from '../context/AuthContext.jsx';

/**
 * Phase 4 placeholder; replaced by the full dashboard (totals, category
 * breakdown, monthly trend) in Phase 5.
 */
export default function Dashboard() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Dashboard</h1>
      <p className="muted">
        Signed in as {user.email}. Expense management screens arrive in the next phase.
      </p>
    </section>
  );
}
