import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container page-center">
        <div className="card">Verifying session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackRoute = user.role === 'ADMIN' ? '/admin' : '/employee';
    return (
      <div className="container page-center">
        <div className="card access-denied-card">
          <h2>Access Denied (403)</h2>
          <p className="muted">
            Your account role (<strong>{user.role}</strong>) does not have permission to view this
            page.
          </p>
          <Link to={fallbackRoute} className="btn btn-primary">
            Go to Your Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
