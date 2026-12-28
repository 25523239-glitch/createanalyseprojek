import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/api';
import { getHomePathForRole } from '../../utils/format';
import { ForbiddenView, Skeleton } from '../ui/FeedbackStates';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading, justLoggedOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-8" aria-busy="true" aria-label="Memeriksa sesi pengguna">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!user) {
    if (justLoggedOut) {
      return <Navigate to="/" replace />;
    }
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.peran)) {
    return <ForbiddenView backTo={getHomePathForRole(user.peran)} />;
  }

  return <>{children}</>;
}
