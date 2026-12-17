import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Navigation,
  MapPin,
  Package,
  CheckCircle2,
  Clock,
  LogOut,
  Sun,
  Moon,
  Shield,
  ArrowRight,
  Star,
} from 'lucide-react';
import { ROUTES } from '../constants/routes';
import { ORDER_STATUS, USER_ROLES } from '../constants/status';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useRiders } from '../hooks/useRiders';
import { useOrders } from '../hooks/useOrders';
import { RIDER_DELIVERY_HISTORY } from '../data/mockData';
import { USE_MOCK_API } from '../api/axiosClient';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LiveOperationsMap } from '../components/map/LiveOperationsMap';
import { pageTransition } from '../animations/motionVariants';

export default function RiderDashboard() {
  const navigate = useNavigate();
  const { logout, switchRole } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { riders, loading, error } = useRiders();
  const { orders, updateOrderStatus } = useOrders();
  const rider = riders[0];
  const [onlineOverride, setOnlineOverride] = useState(true);
  const online = USE_MOCK_API ? onlineOverride : riders[0]?.status !== 'Offline';
  const activeOrder = orders.find((o) => o.id === 'ORD-8492') || orders[0];

  const toggleStatus = () => {
    if (!USE_MOCK_API) return;
    const next = !online;
    setOnlineOverride(next);
    toast.success(
      next ? 'You are now Online and visible for dispatch.' : 'You are now Offline.'
    );
  };

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  if (!rider) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-[#64748B]" role="status">
        {loading ? 'Loading rider profile…' : error || 'Rider profile is unavailable.'}
      </div>
    );
  }

  return (
    <motion.div {...pageTransition}>
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <span className="font-heading font-bold text-base">FleetFlow Rider</span>
            <p className="text-[11px] text-[#64748B] leading-none">{rider.name} • {rider.id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleStatus}
            disabled={!USE_MOCK_API}
            title={!USE_MOCK_API ? 'Rider availability updates are not exposed by the current API.' : undefined}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
              online
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${online ? 'bg-[#22C55E] animate-pulse' : 'bg-slate-400'}`} />
            {online ? 'Online' : 'Offline'}
          </button>

          <button
            type="button"
            onClick={() => {
              switchRole(USER_ROLES.ADMIN);
              navigate(ROUTES.DASHBOARD);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Shield className="w-3.5 h-3.5 text-[#2563EB]" />
            Admin View
          </button>

          <button
            type="button"
            aria-label="Toggle theme"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center text-[#64748B]"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            aria-label="Sign out"
            onClick={handleLogout}
            className="w-9 h-9 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-center text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5">
            <p className="text-xs text-[#64748B]">Current Status</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-lg font-heading font-bold">
                {online ? 'Active on Shift' : 'Off Duty'}
              </span>
              <StatusBadge status={online ? 'Online' : 'Offline'} />
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs text-[#64748B]">Today&apos;s Deliveries</p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-heading font-bold font-mono-num">
                {rider.deliveriesToday}
              </span>
              <span className="text-xs font-mono-num text-[#22C55E] font-medium">
                {rider.distanceTravelled} km covered
              </span>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs text-[#64748B]">Partner Rating</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-2xl font-heading font-bold font-mono-num flex items-center gap-1.5">
                {rider.rating} <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              </span>
              <span className="text-xs text-[#64748B]">{rider.onTimeRate} on-time</span>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Current Delivery
                </span>
                <StatusBadge status={activeOrder.status} />
              </div>

              <div>
                <h2 className="text-xl font-heading font-bold font-mono-num">{activeOrder.id}</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {activeOrder.items} items • {activeOrder.distance} • ETA {activeOrder.eta}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                  <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#7C3AED]" /> Pickup Store
                  </p>
                  <p className="text-sm font-semibold mt-1">{activeOrder.store}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                  <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#06B6D4]" /> Drop-off Customer
                  </p>
                  <p className="text-sm font-semibold mt-1">{activeOrder.customer}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{activeOrder.address}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {activeOrder.status !== ORDER_STATUS.DELIVERED ? (
                <Button
                  size="lg"
                  variant="success"
                  className="w-full"
                  onClick={() => updateOrderStatus(activeOrder.id, ORDER_STATUS.DELIVERED)}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark as Delivered
                </Button>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium text-center">
                  Delivery completed! Waiting for next dispatch.
                </div>
              )}
            </div>
          </Card>

          <div className="lg:col-span-7">
            <Card padding="p-3" className="h-full">
              <div className="px-2 pb-2.5 flex items-center justify-between">
                <span className="text-xs font-heading font-bold">Delivery Route Map</span>
                <span className="text-[11px] font-mono-num text-[#64748B]">
                  {rider.remainingDistance} km remaining
                </span>
              </div>
              <LiveOperationsMap
                riders={[rider]}
                selectedRiderId={rider.id}
                showWarehouses={false}
                showSidebar={false}
                compact
                heightClass="h-[320px]"
              />
            </Card>
          </div>
        </div>

        <Card padding="p-0" className="overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-heading font-bold">Delivery History</h3>
            <span className="text-xs text-[#64748B]">Today</span>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {RIDER_DELIVERY_HISTORY.map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#22C55E] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-mono-num font-semibold text-[#0F172A] dark:text-white">
                      {item.id} • {item.store}
                    </p>
                    <p className="text-[#64748B]">
                      {item.customer} <ArrowRight className="w-3 h-3 inline mx-1" /> {item.distance}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 sm:text-right">
                  <span className="text-[#64748B] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {item.time}
                  </span>
                  <span className="font-mono-num font-bold text-[#22C55E]">{item.payout}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </motion.div>
  );
}
