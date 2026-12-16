import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Truck,
  MapPin,
  BarChart3,
  Settings,
  LogOut,
  Navigation,
  ChevronLeft,
  ChevronRight,
  Shield,
  X,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';

const ADMIN_NAV = [
  { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.ORDERS, label: 'Orders', icon: Package },
  { to: ROUTES.RIDERS, label: 'Riders', icon: Truck },
  { to: ROUTES.LIVE_MAP, label: 'Live Map', icon: MapPin },
  { to: ROUTES.ANALYTICS, label: 'Analytics', icon: BarChart3 },
  { to: ROUTES.SETTINGS, label: 'Settings', icon: Settings },
];

export const Sidebar = React.memo(function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    onCloseMobile?.();
    navigate(ROUTES.LOGIN);
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#0F172A] text-slate-300 border-r border-slate-800/80 flex flex-col justify-between transition-all duration-300 ease-in-out ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[256px]'
        } ${mobileOpen ? 'translate-x-0 w-[256px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div>
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/20">
                <Navigation className="w-4 h-4" />
              </div>
              {!collapsed && (
                <span className="font-heading font-bold text-base text-white tracking-tight whitespace-nowrap">
                  FleetFlow
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex w-7 h-7 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {!collapsed && (
              <p className="px-3 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Operations
              </p>
            )}
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isActive
                        ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-600/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                    } ${collapsed ? 'justify-center' : ''}`
                  }
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}

            <div className="pt-2 mt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleLogout}
                title={collapsed ? 'Logout' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all ${
                  collapsed ? 'justify-center' : ''
                }`}
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span>Logout</span>}
              </button>
            </div>
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800/80">
          <div
            className={`flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-800 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-[#2563EB]/20 text-blue-400 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 leading-none">Logged in as</p>
                <p className="text-xs font-semibold text-white mt-1 truncate">
                  Admin • {user?.name?.split(' ')[0] || 'Ops'}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
});
