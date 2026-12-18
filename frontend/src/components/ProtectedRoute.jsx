import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, booting } = useAuth();

  if (booting) {
    return <p className="muted">Loading your workspace…</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
