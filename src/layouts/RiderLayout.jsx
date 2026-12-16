import React from 'react';
import { Outlet } from 'react-router-dom';
import { useMap } from '../hooks/useMap';
import { usePolling } from '../hooks/usePolling';

export function RiderLayout() {
  const { tickTelemetry } = useMap();
  usePolling(tickTelemetry, 1200, true);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <Outlet />
    </div>
  );
}
