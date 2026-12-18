import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        SpendWise
      </Link>
      <nav className="nav-links">
        {user ? (
          <>
            <Link className="nav-link" to="/">
              Dashboard
            </Link>
            <Link className="nav-link" to="/expenses">
              Expenses
            </Link>
            <span className="muted">Hi, {user.name}</span>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link className="btn btn-ghost" to="/login">
              Sign in
            </Link>
            <Link className="btn btn-primary" to="/register">
              Create account
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
