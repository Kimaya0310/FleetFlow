import React from 'react';
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] dark:bg-slate-950">
      <Outlet />
    </div>
  );
}
