import React, { useState, useMemo } from 'react';
import { Clock, XCircle, Award, Route, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HOURLY_ORDERS, REVENUE_SERIES } from '../data/mockData';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Dropdown } from '../components/ui/Dropdown';
import { LineChart, BarChart, DonutChart, AreaChart } from '../components/charts/Charts';

export function AnalyticsPage() {
  const { orders, riders, addToast } = useApp();
  const [range, setRange] = useState('7d');

  const topRider = useMemo(
    () => [...riders].sort((a, b) => b.deliveriesToday - a.deliveriesToday)[0],
    [riders]
  );

  const riderBarData = useMemo(
    () =>
      riders
        .slice(0, 5)
        .map((r) => ({ label: r.name, value: r.deliveriesToday })),
    [riders]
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
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(colors).map(([label, color]) => ({
      label,
      color,
      value: counts[label] || 0,
    }));
  }, [orders]);

  const stats = [
    {
      label: 'Average Delivery Time',
      value: '14.2 mins',
      sub: '-1.8 mins vs last week',
      icon: Clock,
      accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Cancellation Rate',
      value: '1.8%',
      sub: 'Within 2.5% SLA target',
      icon: XCircle,
      accent: 'text-[#EF4444] bg-red-50 dark:bg-red-950/50',
    },
    {
      label: 'Top Rider',
      value: topRider?.name || 'Deepak Nair',
      sub: `${topRider?.deliveriesToday || 22} deliveries today`,
      icon: Award,
      accent: 'text-[#22C55E] bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Average Distance',
      value: '2.64 km',
      sub: 'Optimized zone routing',
      icon: Route,
      accent: 'text-[#7C3AED] bg-violet-50 dark:bg-violet-950/50',
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Controls */}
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
            onClick={() => addToast('Analytics CSV report exported.', 'success', 'Export Complete')}
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* 4 Statistics Cards */}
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

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                Orders per Hour
              </h3>
              <p className="text-xs text-[#64748B]">Hourly dispatch volume across all zones</p>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#2563EB]">Peak: 312/hr</span>
          </div>
          <LineChart data={HOURLY_ORDERS} color="#2563EB" />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                Revenue
              </h3>
              <p className="text-xs text-[#64748B]">Gross delivery &amp; platform fee revenue</p>
            </div>
            <span className="text-xs font-mono-num font-semibold text-[#7C3AED]">+$145.8k</span>
          </div>
          <AreaChart data={REVENUE_SERIES} color="#7C3AED" prefix="$" />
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
    </div>
  );
}
