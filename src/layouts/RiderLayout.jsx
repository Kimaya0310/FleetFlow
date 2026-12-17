import React from 'react';
import { Outlet } from 'react-router-dom';
import { useMap } from '../hooks/useMap';
import { usePolling } from '../hooks/usePolling';
import { USE_MOCK_API } from '../api/axiosClient';

export function RiderLayout() {
  const { refetch } = useMap();
  usePolling(() => refetch({ silent: true }), 5000, !USE_MOCK_API);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <Outlet />
    </div>
  );
}
