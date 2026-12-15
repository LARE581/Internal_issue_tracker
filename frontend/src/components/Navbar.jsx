import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const homePath = user?.role === 'ADMIN' ? '/admin' : user ? '/employee' : '/login';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={homePath} className="brand">
          <span className="brand-dot" />
          Internal Issue Tracker
        </Link>

        {user ? (
          <div className="nav-right">
            <div className="user-pill">
              <span className="user-name">{user.name}</span>
              <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : (
          <nav className="nav-links">
            <Link to="/login" className="nav-link">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Register
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
