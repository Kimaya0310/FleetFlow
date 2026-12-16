import React, { useState, useMemo } from 'react';
import {
  Truck,
  Navigation,
  Package,
  MapPin,
  Star,
  Clock,
  Battery,
  Phone,
  X,
  Route,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchInput } from '../components/ui/SearchInput';
import { LiveOperationsMap } from '../components/map/LiveOperationsMap';

export function RidersPage() {
  const { riders, orders, globalSearch } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedRiderId, setSelectedRiderId] = useState(null);

  const filteredRiders = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return riders.filter((r) => {
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.vehicle.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [riders, search, globalSearch, statusFilter]);

  const selectedRider = useMemo(
    () => riders.find((r) => r.id === selectedRiderId) || null,
    [riders, selectedRiderId]
  );

  const riderOrders = useMemo(() => {
    if (!selectedRider) return [];
    return orders.filter(
      (o) => o.riderId === selectedRider.id || selectedRider.assignedOrderIds.includes(o.id)
    );
  }, [orders, selectedRider]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search riders by name, ID, or vehicle..."
          className="w-full sm:w-80"
        />
        <div className="flex items-center gap-2">
          {['All', 'Online', 'Busy', 'Offline'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                statusFilter === st
                  ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#2563EB] dark:border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Rider Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredRiders.map((rider) => (
          <Card
            key={rider.id}
            hover
            onClick={() => setSelectedRiderId(rider.id)}
            className={`p-5 ${
              selectedRiderId === rider.id ? 'ring-2 ring-[#2563EB]' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  <div className="w-12 h-12 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] font-heading font-bold text-base flex items-center justify-center">
                    {rider.initials}
                  </div>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                      rider.status === 'Online'
                        ? 'bg-[#22C55E]'
                        : rider.status === 'Busy'
                        ? 'bg-[#F59E0B]'
                        : 'bg-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                    {rider.name}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">{rider.vehicle}</p>
                </div>
              </div>
              <StatusBadge status={rider.status} />
            </div>

            <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              <div>
                <p className="text-[11px] text-[#64748B]">Current Orders</p>
                <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-0.5">
                  {rider.currentOrders}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Distance</p>
                <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-0.5">
                  {rider.distanceTravelled} km
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Deliveries Today</p>
                <p className="font-mono-num text-base font-bold text-[#22C55E] mt-0.5">
                  {rider.deliveriesToday}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Sliding Detail Panel */}
      {selectedRider && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs animate-fadeIn">
          <div
            className="flex-1"
            onClick={() => setSelectedRiderId(null)}
          />
          <div className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 shadow-glass overflow-y-auto animate-slideInRight flex flex-col">
            {/* Panel Header */}
            <div className="sticky top-0 z-10 px-6 py-5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#2563EB] text-white font-heading font-bold flex items-center justify-center">
                  {selectedRider.initials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                      {selectedRider.name}
                    </h2>
                    <StatusBadge status={selectedRider.status} />
                  </div>
                  <p className="text-xs text-[#64748B] flex items-center gap-2 mt-0.5">
                    <span>{selectedRider.id}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {selectedRider.phone}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRiderId(null)}
                className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Current Route */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
                  Current Route
                </h3>
                <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#2563EB] flex items-center gap-1.5">
                      <Route className="w-4 h-4" /> Active Leg
                    </span>
                    <span className="font-mono-num text-[#0F172A] dark:text-slate-200">
                      ETA {selectedRider.etaMinutes > 0 ? `${selectedRider.etaMinutes} mins` : '—'}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#0F172A] dark:text-white">
                    {selectedRider.currentRouteLabel}
                  </p>
                </div>
              </div>

              {/* Performance Metrics */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
                  Performance
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500" /> Rating
                    </p>
                    <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-1">
                      {selectedRider.rating}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#22C55E]" /> On-Time
                    </p>
                    <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-1">
                      {selectedRider.onTimeRate}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <Truck className="w-3 h-3 text-[#2563EB]" /> Deliveries
                    </p>
                    <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-1">
                      {selectedRider.deliveriesToday}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <Battery className="w-3 h-3 text-[#06B6D4]" /> Battery
                    </p>
                    <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-white mt-1">
                      {selectedRider.battery}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Current Orders */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
                  Current Orders ({riderOrders.length})
                </h3>
                {riderOrders.length > 0 ? (
                  <div className="space-y-2">
                    {riderOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <Package className="w-4 h-4 text-[#2563EB]" />
                          <div>
                            <p className="font-mono-num font-semibold text-[#0F172A] dark:text-white">
                              {ord.id} • {ord.store}
                            </p>
                            <p className="text-[11px] text-[#64748B]">{ord.address}</p>
                          </div>
                        </div>
                        <StatusBadge status={ord.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B] italic">No active orders currently assigned.</p>
                )}
              </div>

              {/* Live Location Mini Map */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Live Location
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#64748B] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#2563EB]" />
                    {selectedRider.lat.toFixed(4)}, {selectedRider.lng.toFixed(4)}
                  </span>
                </div>
                <LiveOperationsMap
                  riders={[selectedRider]}
                  selectedRiderId={selectedRider.id}
                  showWarehouses={false}
                  showSidebar={false}
                  compact
                  heightClass="h-[220px]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
