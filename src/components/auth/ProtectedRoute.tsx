import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/authContextValue';
import { RedThreadLoader } from '@/components/common/RedThreadLoader';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <RedThreadLoader label="Verifying explorer seal..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  if (loading) {
    return <RedThreadLoader label="Checking expedition log..." />;
  }

  if (user) {
    return <Navigate to={from} replace />;
  }

  return <Outlet />;
}
