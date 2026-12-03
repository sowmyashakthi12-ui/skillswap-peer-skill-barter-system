import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="content">Loading…</div>;
  if (!user) return <Navigate to="/signin" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/app/dashboard" replace />;
  return children;
}
