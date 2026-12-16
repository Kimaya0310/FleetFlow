import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { USER_ROLES } from '../constants/status';

export function RiderRoute() {
  const { user } = useAuth();
  if (user?.role !== USER_ROLES.RIDER) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }
  return <Outlet />;
}
