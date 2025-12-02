import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../lib/authContext';

interface ProtectedRouteProps {
  redirectTo?: string;
}

export default function ProtectedRoute({ redirectTo = '/login' }: ProtectedRouteProps) {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600">
        Checking admin session...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
