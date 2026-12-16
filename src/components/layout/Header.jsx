import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Sun,
  Moon,
  Menu,
  ChevronRight,
  User,
  Settings,
  LogOut,
  Truck,
  Check,
} from 'lucide-react';
import { ROUTES, ROUTE_LABELS } from '../../constants/routes';
import { USER_ROLES } from '../../constants/status';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useDashboard } from '../../hooks/useDashboard';
import { SearchInput } from '../ui/SearchInput';

export const Header = React.memo(function Header({ onOpenMobileMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, switchRole } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { notifications, markAllNotificationsRead, globalSearch, setGlobalSearch } = useDashboard();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const isOrderDetail = location.pathname.startsWith('/orders/') && location.pathname !== ROUTES.ORDERS;
  const pageTitle = isOrderDetail
    ? 'Order Details'
    : ROUTE_LABELS[location.pathname] || 'Operations';

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <span>FleetFlow</span>
            <ChevronRight className="w-3 h-3" />
            <span>Console</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#2563EB] font-medium">{pageTitle}</span>
          </nav>
          <h1 className="text-base sm:text-lg font-heading font-bold text-[#0F172A] dark:text-white truncate">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden md:block w-64">
          <SearchInput
            value={globalSearch}
            onChange={setGlobalSearch}
            placeholder="Search orders, riders..."
            shortcut="⌘K"
          />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-[#64748B] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            className="relative w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-[#64748B] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-elevated overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                  Notifications ({unreadCount})
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[#2563EB] hover:underline flex items-center gap-1"
                >
                  <Check className="w-3 h-3" /> Mark all read
                </button>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 text-xs ${n.unread ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A] dark:text-white">{n.title}</span>
                      <span className="text-[10px] text-[#64748B]">{n.time}</span>
                    </div>
                    <p className="text-[#64748B] dark:text-slate-400 mt-1">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-label="Profile menu"
            className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-[#2563EB] text-white text-xs font-heading font-bold flex items-center justify-center">
              VS
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white leading-none">
                {user?.name || 'Admin'}
              </p>
              <p className="text-[10px] text-[#64748B] mt-0.5 leading-none">
                {user?.title || 'Operations Lead'}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-elevated py-1.5">
              <div className="px-4 py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-white">{user?.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigate(ROUTES.SETTINGS);
                  setProfileOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-xs text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <User className="w-3.5 h-3.5 text-[#64748B]" /> Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate(ROUTES.SETTINGS);
                  setProfileOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-xs text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <Settings className="w-3.5 h-3.5 text-[#64748B]" /> Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  switchRole(USER_ROLES.RIDER);
                  setProfileOpen(false);
                  navigate(ROUTES.RIDER_DASHBOARD);
                }}
                className="w-full px-4 py-2 text-left text-xs text-[#2563EB] hover:bg-blue-50/60 dark:hover:bg-blue-950/30 flex items-center gap-2.5"
              >
                <Truck className="w-3.5 h-3.5" /> Switch to Rider Console
              </button>
              <div className="my-1 border-t border-[#E2E8F0] dark:border-slate-800" />
              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-4 py-2 text-left text-xs text-[#EF4444] hover:bg-red-50/60 dark:hover:bg-red-950/30 flex items-center gap-2.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
