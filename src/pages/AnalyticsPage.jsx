import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Clock, XCircle, Award, Route, Download } from 'lucide-react';
import { useOrders } from '../hooks/useOrders';
import { useRiders } from '../hooks/useRiders';
import { analyticsService } from '../services/analyticsService';
import { HOURLY_ORDERS, REVENUE_SERIES } from '../data/mockData';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Dropdown } from '../components/ui/Dropdown';
import { LineChart, BarChart, DonutChart, AreaChart } from '../components/charts/Charts';
import { pageTransition } from '../animations/motionVariants';
import { USE_MOCK_API } from '../api/axiosClient';

export default function AnalyticsPage() {
  const { orders } = useOrders();
  const { riders } = useRiders();
  const [range, setRange] = useState('7d');
  const [metrics, setMetrics] = useState({
    hourlyOrders: USE_MOCK_API ? HOURLY_ORDERS : [],
    revenueSeries: USE_MOCK_API ? REVENUE_SERIES : [],
    avgDeliveryTimeMins: USE_MOCK_API ? 14.2 : null,
    cancellationRate: USE_MOCK_API ? 1.8 : null,
    avgDistanceKm: USE_MOCK_API ? 2.64 : null,
    ordersPerRider: [],
    statusDistribution: {},
  });

  useEffect(() => {
    analyticsService.getMetrics(range).then(setMetrics).catch(() => {});
  }, [range]);

  const calculatedTopRider = useMemo(
    () => [...riders].sort((a, b) => b.deliveriesToday - a.deliveriesToday)[0],
    [riders]
  );
  const topRider = !USE_MOCK_API && metrics.topRider
    ? { name: metrics.topRider, deliveriesToday: metrics.topRiderDeliveries }
    : calculatedTopRider;

  const riderBarData = useMemo(
    () => !USE_MOCK_API && metrics.ordersPerRider?.length
      ? metrics.ordersPerRider.slice(0, 5).map((r) => ({ label: r.name, value: r.deliveries }))
      : riders.slice(0, 5).map((r) => ({ label: r.name, value: r.deliveriesToday })),
    [riders, metrics.ordersPerRider]
  );

  const statusSegments = useMemo(() => {
    const colors = {
      Placed: '#06B6D4',
      Accepted: '#2563EB',
      Assigned: '#7C3AED',
      'Picked Up': '#F59E0B',
      Delivered: '#22C55E',
      Cancelled: '#EF4444',
    };
    const counts = {};
    if (!USE_MOCK_API && Object.keys(metrics.statusDistribution || {}).length) {
      Object.entries(metrics.statusDistribution).forEach(([status, count]) => {
        const label = { PLACED: 'Placed', ACCEPTED: 'Accepted', RIDER_ASSIGNED: 'Assigned', PICKED_UP: 'Picked Up', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' }[status] || status;
        counts[label] = count;
      });
    } else {
      orders.forEach((o) => {
        counts[o.status] = (counts[o.status] || 0) + 1;
      });
    }
    return Object.entries(colors).map(([label, color]) => ({
      label,
      color,
      value: counts[label] || 0,
    }));
  }, [orders, metrics.statusDistribution]);

  const stats = [
    {
      label: 'Average Delivery Time',
      value: metrics.avgDeliveryTimeMins == null ? '—' : `${metrics.avgDeliveryTimeMins} mins`,
      sub: USE_MOCK_API ? '-1.8 mins vs last week' : 'Average for completed deliveries',
      icon: Clock,
      accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Cancellation Rate',
      value: metrics.cancellationRate == null ? '—' : `${metrics.cancellationRate}%`,
      sub: USE_MOCK_API ? 'Within 2.5% SLA target' : 'Of all recorded orders',
      icon: XCircle,
      accent: 'text-[#EF4444] bg-red-50 dark:bg-red-950/50',
    },
    {
      label: 'Top Rider',
      value: topRider?.name || (USE_MOCK_API ? 'Deepak Nair' : '—'),
      sub: `${topRider?.deliveriesToday || 0} deliveries today`,
      icon: Award,
      accent: 'text-[#22C55E] bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Average Distance',
      value: metrics.avgDistanceKm == null ? '—' : `${metrics.avgDistanceKm} km`,
      sub: USE_MOCK_API ? 'Optimized zone routing' : 'Average for completed deliveries',
      icon: Route,
      accent: 'text-[#7C3AED] bg-violet-50 dark:bg-violet-950/50',
    },
  ];

  return (
    <motion.div {...pageTransition} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
            Operational Performance &amp; Telemetry
          </h2>
          <p className="text-xs text-[#64748B]">
            Real-time throughput, rider efficiency, and revenue velocity
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Dropdown
            value={range}
            onChange={setRange}
            options={[
              { value: '24h', label: 'Last 24 Hours' },
              { value: '7d', label: 'Last 7 Days' },
              { value: '30d', label: 'Last 30 Days' },
            ]}
            className="w-40"
          />
          <Button
            variant="outline"
            size="md"
            onClick={() => toast.success('Analytics CSV report exported.')}
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <Card key={st.label} hover className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#64748B]">{st.label}</p>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${st.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-heading font-bold font-mono-num text-[#0F172A] dark:text-white mt-3">
                {st.value}
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">{st.sub}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                Orders per Hour
              </h3>
              <p className="text-xs text-[#64748B]">Hourly dispatch volume across all zones</p>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#2563EB]">
              {USE_MOCK_API ? 'Peak: 312/hr' : 'Series unavailable'}
            </span>
          </div>
          <LineChart data={metrics.hourlyOrders} color="#2563EB" />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                Revenue
              </h3>
              <p className="text-xs text-[#64748B]">Gross delivery &amp; platform fee revenue</p>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#7C3AED]">
              {USE_MOCK_API ? '+$145.8k' : (metrics.totalRevenue == null ? 'Series unavailable' : `$${Number(metrics.totalRevenue).toLocaleString()}`)}
            </span>
          </div>
          <AreaChart data={metrics.revenueSeries} color="#7C3AED" prefix="$" />
        </Card>

        <Card className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
              Orders per Rider
            </h3>
            <p className="text-xs text-[#64748B]">Completed deliveries by active fleet partners</p>
          </div>
          <BarChart data={riderBarData} color="#2563EB" />
        </Card>

        <Card className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
              Order Status Distribution
            </h3>
            <p className="text-xs text-[#64748B]">Current live queue breakdown</p>
          </div>
          <DonutChart segments={statusSegments} />
        </Card>
      </div>
    </motion.div>
  );
}
