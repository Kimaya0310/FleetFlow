import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Package,
  CheckCircle2,
  Truck,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  Check,
  X,
  Eye,
  ArrowUpRight,
  Navigation,
  XCircle,
} from 'lucide-react';
import { ROUTES } from '../constants/routes';
import { ORDER_STATUS } from '../constants/status';
import { USE_MOCK_API } from '../api/axiosClient';
import { useOrders } from '../hooks/useOrders';
import { useDashboard } from '../hooks/useDashboard';
import { useMap } from '../hooks/useMap';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { MiniSparkline } from '../components/charts/Charts';
import { LiveOperationsMap } from '../components/map/LiveOperationsMap';
import { DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { pageTransition } from '../animations/motionVariants';
import { formatCurrency } from '../utils/formatters';

const STATUS_CARD_META = [
  { status: ORDER_STATUS.PLACED, color: 'text-[#06B6D4]', bg: 'bg-cyan-50 dark:bg-cyan-950/35', border: 'border-cyan-200/80 dark:border-cyan-800/60', icon: Clock },
  { status: ORDER_STATUS.ACCEPTED, color: 'text-[#2563EB]', bg: 'bg-blue-50 dark:bg-blue-950/35', border: 'border-blue-200/80 dark:border-blue-800/60', icon: Check },
  { status: ORDER_STATUS.ASSIGNED, color: 'text-[#7C3AED]', bg: 'bg-violet-50 dark:bg-violet-950/35', border: 'border-violet-200/80 dark:border-violet-800/60', icon: Navigation },
  { status: ORDER_STATUS.PICKED_UP, color: 'text-[#F59E0B]', bg: 'bg-amber-50 dark:bg-amber-950/35', border: 'border-amber-200/80 dark:border-amber-800/60', icon: Truck },
  { status: ORDER_STATUS.DELIVERED, color: 'text-[#22C55E]', bg: 'bg-emerald-50 dark:bg-emerald-950/35', border: 'border-emerald-200/80 dark:border-emerald-800/60', icon: CheckCircle2 },
  { status: ORDER_STATUS.CANCELLED, color: 'text-[#EF4444]', bg: 'bg-red-50 dark:bg-red-950/35', border: 'border-red-200/80 dark:border-red-800/60', icon: XCircle },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { orders, acceptOrder, cancelOrder } = useOrders();
  const { stats, globalSearch } = useDashboard();
  const { riders, selectedRiderId, setSelectedRiderId } = useMap();
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const kpis = useMemo(
    () => [
      {
        title: 'Total Orders',
        value: stats.totalOrders,
        change: '+14.2%',
        up: true,
        icon: Package,
        accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
        spark: [22, 34, 29, 45, 52, 49, 64, 71],
        sparkColor: '#2563EB',
      },
      {
        title: 'Delivered Today',
        value: stats.deliveredToday,
        change: '+9.8%',
        up: true,
        icon: CheckCircle2,
        accent: 'text-[#22C55E] bg-emerald-50 dark:bg-emerald-950/50',
        spark: [18, 24, 31, 29, 38, 44, 51, 58],
        sparkColor: '#22C55E',
      },
      {
        title: 'Active Riders',
        value: stats.activeRiders,
        suffix: ` / ${stats.totalRiders}`,
        change: '+4.1%',
        up: true,
        icon: Truck,
        accent: 'text-[#06B6D4] bg-cyan-50 dark:bg-cyan-950/50',
        spark: [4, 4, 5, 5, 4, 6, 5, stats.activeRiders],
        sparkColor: '#06B6D4',
      },
      {
        title: 'Revenue',
        value: stats.revenue,
        prefix: '$',
        change: '-1.4%',
        up: false,
        icon: DollarSign,
        accent: 'text-[#7C3AED] bg-violet-50 dark:bg-violet-950/50',
        spark: [420, 460, 445, 510, 495, 530, 515, 508],
        sparkColor: '#7C3AED',
      },
    ],
    [stats]
  );

  const statusCounts = useMemo(() => {
    const map = {};
    STATUS_CARD_META.forEach((m) => (map[m.status] = 0));
    if (!USE_MOCK_API && stats.statusCounts) {
      const apiStatusByUiStatus = {
        [ORDER_STATUS.PLACED]: 'PLACED',
        [ORDER_STATUS.ACCEPTED]: 'ACCEPTED',
        [ORDER_STATUS.ASSIGNED]: 'RIDER_ASSIGNED',
        [ORDER_STATUS.PICKED_UP]: 'PICKED_UP',
        [ORDER_STATUS.DELIVERED]: 'DELIVERED',
        [ORDER_STATUS.CANCELLED]: 'CANCELLED',
      };
      STATUS_CARD_META.forEach(({ status }) => {
        map[status] = stats.statusCounts[apiStatusByUiStatus[status]] || 0;
      });
      return map;
    }
    orders.forEach((o) => {
      if (map[o.status] !== undefined) map[o.status] += 1;
    });
    return map;
  }, [orders, stats.statusCounts]);

  const recentOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders
      .filter(
        (o) =>
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.store.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.riderName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [orders, globalSearch]);

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'Order ID',
        render: (o) => (
          <span className="font-mono-num text-xs font-semibold text-[#2563EB]">{o.id}</span>
        ),
      },
      {
        key: 'store',
        header: 'Store',
        render: (o) => (
          <div>
            <p className="text-xs font-medium text-[#0F172A] dark:text-slate-100">{o.store}</p>
            <p className="text-[11px] text-[#64748B]">{o.storeCategory}</p>
          </div>
        ),
      },
      {
        key: 'customer',
        header: 'Customer',
        render: (o) => <span className="text-xs text-[#0F172A] dark:text-slate-200">{o.customer}</span>,
      },
      {
        key: 'amount',
        header: 'Amount',
        render: (o) => (
          <span className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100">
            {formatCurrency(o.amount)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (o) => <StatusBadge status={o.status} />,
      },
      {
        key: 'riderName',
        header: 'Assigned Rider',
        render: (o) => <span className="text-xs text-[#64748B] dark:text-slate-300">{o.riderName}</span>,
      },
      {
        key: 'eta',
        header: 'ETA',
        render: (o) => (
          <span className="font-mono-num text-xs text-[#0F172A] dark:text-slate-200">{o.eta}</span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (o) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="xs" onClick={() => navigate(`/orders/${o.id}`)}>
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View</span>
            </Button>
            {o.status === ORDER_STATUS.PLACED && (
              <Button variant="success" size="xs" onClick={() => acceptOrder(o.id)}>
                <Check className="w-3.5 h-3.5" />
                <span>Accept</span>
              </Button>
            )}
            {[ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED].includes(o.status) && (
              <Button
                variant="outline"
                size="xs"
                className="text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/30 border-red-200 dark:border-red-900/50"
                onClick={() => setConfirmCancelId(o.id)}
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cancel</span>
              </Button>
            )}
          </div>
        ),
      },
    ],
    [navigate, acceptOrder]
  );

  return (
    <motion.div {...pageTransition} className="space-y-6">
      {/* Top Section: Four KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title} hover className="p-5">
              <div className="flex items-start justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium font-mono-num ${
                    kpi.up
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                  }`}
                >
                  {kpi.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {kpi.change}
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{kpi.title}</p>
                  <p className="text-2xl sm:text-[28px] font-heading font-bold text-[#0F172A] dark:text-white mt-1 leading-none">
                    <AnimatedCounter
                      value={kpi.value}
                      prefix={kpi.prefix || ''}
                      suffix={kpi.suffix || ''}
                    />
                  </p>
                </div>
                <MiniSparkline data={kpi.spark} color={kpi.sparkColor} />
              </div>
            </Card>
          );
        })}
      </section>

      {/* Second Section: Order Status Overview */}
      <section aria-label="Order Status Overview">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
            Order Status Overview
          </h2>
          <button
            type="button"
            onClick={() => navigate(ROUTES.ORDERS)}
            className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
          >
            View all orders <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {STATUS_CARD_META.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.status}
                onClick={() => navigate(ROUTES.ORDERS)}
                className={`p-4 rounded-[16px] border ${item.bg} ${item.border} cursor-pointer transition-all duration-150 hover:-translate-y-0.5 hover:shadow-soft`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${item.color}`}>{item.status}</span>
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <p className="text-2xl font-heading font-bold font-mono-num text-[#0F172A] dark:text-white mt-2">
                  {statusCounts[item.status]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Third Section: Large Live Map Centerpiece */}
      <section aria-label="Live Fleet Map">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
              Live Fleet Operations Map
            </h2>
            <p className="text-xs text-[#64748B]">
              Real-time rider trajectories, store pickups, and active delivery routes
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.LIVE_MAP)}>
            Full-Screen Map <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        <LiveOperationsMap
          riders={riders}
          selectedRiderId={selectedRiderId}
          onSelectRider={setSelectedRiderId}
          showWarehouses={false}
          heightClass="h-[460px]"
        />
      </section>

      {/* Fourth Section: Recent Orders Table */}
      <section aria-label="Recent Orders">
        <Card padding="p-0" className="overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                Recent Orders
              </h2>
              <p className="text-xs text-[#64748B]">Live dispatch queue across partner stores</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.ORDERS)}>
              Manage All
            </Button>
          </div>
          <DataTable
            columns={columns}
            data={recentOrders}
            onRowClick={(row) => navigate(`/orders/${row.id}`)}
          />
        </Card>
      </section>

      <ConfirmDialog
        isOpen={Boolean(confirmCancelId)}
        onClose={() => setConfirmCancelId(null)}
        onConfirm={() => confirmCancelId && cancelOrder(confirmCancelId)}
        title="Cancel Order"
        message={`Are you sure you want to cancel ${confirmCancelId}? Orders can only be cancelled before rider assignment.`}
        confirmText="Yes, Cancel Order"
      />
    </motion.div>
  );
}
