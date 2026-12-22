import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, role }) {
  const { member, loading } = useAuth();
  const location = useLocation();
  if (loading) return <main className="auth-loading">Checking your member account…</main>;
  if (!member) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && member.role !== role) return <Navigate to="/member" replace />;
  return children;
}
