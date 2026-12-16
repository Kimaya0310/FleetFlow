import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { USER_ROLES } from '../constants/status';

export function AdminRoute() {
  const { user } = useAuth();
  if (user?.role !== USER_ROLES.ADMIN) {
    return <Navigate to={ROUTES.RIDER_DASHBOARD} replace />;
  }
  return <Outlet />;
}
