import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap as useLeafletMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Navigation,
  MapPin,
  Package,
  Clock,
  Gauge,
  Route,
  X,
} from 'lucide-react';
import { WAREHOUSES, STORES, CUSTOMERS } from '../../data/mockData';
import { interpolateLatLng, formatCoords } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { USE_MOCK_API } from '../../api/axiosClient';
import { dashboardService } from '../../services/dashboardService';
import { usePolling } from '../../hooks/usePolling';

function createDivIcon(html, size = [28, 28]) {
  return L.divIcon({
    html,
    className: 'fleetflow-div-icon',
    iconSize: size,
    iconAnchor: [size[0] / 2, size[1] / 2],
  });
}

function MapCenterUpdater({ center }) {
  const map = useLeafletMap();
  useEffect(() => {
    if (center) {
      map.panTo(center, { animate: true, duration: 0.6 });
    }
  }, [center, map]);
  return null;
}

export const LiveOperationsMap = React.memo(function LiveOperationsMap({
  riders = [],
  selectedRiderId,
  onSelectRider,
  showWarehouses = true,
  showSidebar = true,
  heightClass = 'h-[460px]',
  compact = false,
}) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    let mounted = true;
    if (USE_MOCK_API || !showSidebar) return undefined;
    dashboardService.getLiveMap().then((data) => {
      if (mounted) setSnapshot(data);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [showSidebar]);
  usePolling(async () => {
    try {
      setSnapshot(await dashboardService.getLiveMap());
    } catch {
      // Keep the last successful map snapshot during a temporary API failure.
    }
  }, 5000, !USE_MOCK_API && showSidebar);

  const liveOrders = useMemo(() => riders.flatMap((rider) => rider.assignedOrders || []), [riders]);
  const mapStores = USE_MOCK_API ? STORES : snapshot
    ? snapshot.stores.map((store) => ({ ...store, lat: store.latitude, lng: store.longitude }))
    : [...new Map(liveOrders.filter((order) => order.storeCoordinates).map((order) => [
      order.storeId, {
        id: order.storeId, name: order.store,
        lat: order.storeCoordinates[0], lng: order.storeCoordinates[1],
      },
    ])).values()];
  const mapCustomers = USE_MOCK_API ? CUSTOMERS : liveOrders.filter((order) => order.customerCoordinates).map((order) => ({
    id: order.id, name: order.customer, address: order.address,
    lat: order.customerCoordinates[0], lng: order.customerCoordinates[1],
  }));
  const [layers, setLayers] = useState({
    stores: true,
    customers: true,
    routes: true,
    warehouses: showWarehouses,
  });

  const selectedRider = useMemo(
    () => riders.find((r) => r.id === selectedRiderId) || null,
    [riders, selectedRiderId]
  );

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const centerCoords = useMemo(() => {
    if (Number.isFinite(selectedRider?.lat) && Number.isFinite(selectedRider?.lng)) {
      return [selectedRider.lat, selectedRider.lng];
    }
    if (selectedRider?.routeCoords?.length) {
      return interpolateLatLng(selectedRider.routeCoords, selectedRider.routeProgress);
    }
    return [12.966, 77.624];
  }, [selectedRider?.id, selectedRider?.lat, selectedRider?.lng, selectedRider?.routeCoords, selectedRider?.routeProgress]);

  return (
    <div
      className={`relative flex flex-col lg:flex-row w-full ${heightClass} rounded-[16px] overflow-hidden border border-[#E2E8F0] dark:border-slate-800 bg-[#F1F5F9] dark:bg-slate-950`}
    >
      {/* Leaflet Map Canvas */}
      <div className="relative flex-1 h-full min-h-[260px]">
        {/* Top-left floating telemetry & layer toggles */}
        <div className="absolute top-3.5 left-3.5 z-[400] flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-sm text-xs font-medium text-[#0F172A] dark:text-slate-100">
            <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span>Live Telemetry</span>
            <span className="text-[#64748B] font-mono-num">
              {riders.filter((r) => r.status !== 'Offline').length} active
            </span>
          </div>

          {!compact && (
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-sm text-[11px]">
              {[
                { key: 'stores', label: 'Stores', color: 'bg-[#7C3AED]' },
                { key: 'customers', label: 'Customers', color: 'bg-[#06B6D4]' },
                { key: 'routes', label: 'Routes', color: 'bg-[#2563EB]' },
                ...(showWarehouses
                  ? [{ key: 'warehouses', label: 'Hubs', color: 'bg-[#0F172A] dark:bg-slate-300' }]
                  : []),
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleLayer(item.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-colors ${
                    layers[item.key]
                      ? 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-white font-medium'
                      : 'text-[#64748B] opacity-60 hover:opacity-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${item.color}`} />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom-left Legend */}
        <div className="hidden md:flex absolute bottom-3.5 left-3.5 z-[400] items-center gap-3 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-sm text-[11px] text-[#64748B] dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Rider
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#7C3AED]" /> Store
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" /> Customer
          </span>
          {showWarehouses && (
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0F172A] dark:bg-slate-200" /> Warehouse
            </span>
          )}
        </div>

        <MapContainer
          center={[12.966, 77.624]}
          zoom={13}
          scrollWheelZoom
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapCenterUpdater center={centerCoords} />

          {/* Delivery Routes */}
          {layers.routes &&
            riders.map((rider) => {
              if (!rider.routeCoords || rider.routeCoords.length < 2 || rider.status === 'Offline') {
                return null;
              }
              const isSelected = rider.id === selectedRiderId;
              return (
                <Polyline
                  key={`route-${rider.id}`}
                  positions={rider.routeCoords}
                  pathOptions={{
                    color: isSelected ? '#2563EB' : '#3B82F6',
                    weight: isSelected ? 4 : 2.5,
                    opacity: isSelected ? 0.9 : 0.45,
                    dashArray: '6 8',
                  }}
                />
              );
            })}

          {/* Warehouses */}
          {USE_MOCK_API && layers.warehouses &&
            WAREHOUSES.map((wh) => (
              <Marker
                key={wh.id}
                position={[wh.lat, wh.lng]}
                icon={createDivIcon(
                  `<div style="width:28px;height:28px;border-radius:8px;background:#0F172A;color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 4px 10px rgba(15,23,42,0.25)">H</div>`,
                  [28, 28]
                )}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <p className="font-bold">{wh.name}</p>
                    <p className="text-slate-500">Capacity: {wh.capacity} • {wh.activePacks} packs</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* Stores */}
          {layers.stores &&
            mapStores.map((store) => (
              <Marker
                key={store.id}
                position={[store.lat, store.lng]}
                icon={createDivIcon(
                  `<div style="width:22px;height:22px;border-radius:6px;background:#7C3AED;color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:9px;box-shadow:0 3px 8px rgba(124,58,237,0.3)">S</div>`,
                  [22, 22]
                )}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <p className="font-bold">{store.name}</p>
                    <p className="text-slate-500">{store.category} • {store.zone}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* Customers */}
          {layers.customers &&
            mapCustomers.map((cust) => (
              <Marker
                key={cust.id}
                position={[cust.lat, cust.lng]}
                icon={createDivIcon(
                  `<div style="width:16px;height:16px;border-radius:9999px;background:#06B6D4;border:2px solid #fff;box-shadow:0 2px 6px rgba(6,182,212,0.35)"></div>`,
                  [16, 16]
                )}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <p className="font-bold">{cust.name}</p>
                    <p className="text-slate-500">{cust.address}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* Moving Riders */}
          {riders.map((rider) => {
            const pos = Number.isFinite(rider.lat) && Number.isFinite(rider.lng)
              ? [rider.lat, rider.lng]
              : interpolateLatLng(rider.routeCoords, rider.routeProgress);
            const isSelected = rider.id === selectedRiderId;
            const isOffline = ['Offline', 'Inactive'].includes(rider.status);
            const bg = isOffline ? '#64748B' : isSelected ? '#2563EB' : '#0F172A';
            const size = isSelected ? 32 : 26;

            return (
              <Marker
                key={rider.id}
                position={pos}
                eventHandlers={{
                  click: () => onSelectRider && onSelectRider(rider.id),
                }}
                icon={createDivIcon(
                  `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#fff;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;box-shadow:0 4px 12px rgba(37,99,235,0.35);transition:all 0.3s ease;transform:rotate(${Number.isFinite(rider.heading) ? rider.heading : 0}deg)">${rider.initials}</div>`,
                  [size, size]
                )}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <p className="font-bold">{rider.name}</p>
                    <p className="text-slate-500">{rider.status}{Number.isFinite(rider.heading) ? ` • Heading ${rider.heading}°` : ''}</p>
                    <p className="mt-1 font-medium">Assigned orders: {rider.assignedOrderIds?.length || 0}</p>
                    {(rider.assignedOrders || []).map((order) => (
                      <p key={order.id} className="text-slate-500">{order.orderCode || order.id} · {order.status}</p>
                    ))}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Selected Rider Information Sidebar */}
      {showSidebar && (
        <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between overflow-y-auto z-10">
          {selectedRider ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#2563EB]/10 text-[#2563EB] font-heading font-bold text-sm flex items-center justify-center">
                    {selectedRider.initials}
                  </div>
                  <div>
                    <h4 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
                      {selectedRider.name}
                    </h4>
                    <p className="text-[11px] text-[#64748B]">{selectedRider.vehicle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={selectedRider.status} />
                  {onSelectRider && (
                    <button
                      type="button"
                      onClick={() => onSelectRider(null)}
                      className="p-1 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white lg:hidden"
                      aria-label="Clear selected rider"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/70">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <MapPin className="w-3.5 h-3.5 text-[#2563EB]" /> Coordinates
                  </div>
                  <p className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100 mt-1">
                    {formatCoords(selectedRider.lat, selectedRider.lng)}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/70">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Gauge className="w-3.5 h-3.5 text-[#22C55E]" /> Speed
                  </div>
                  <p className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100 mt-1">
                    {selectedRider.speed} km/h
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/70">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Route className="w-3.5 h-3.5 text-[#7C3AED]" /> Remaining
                  </div>
                  <p className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100 mt-1">
                    {selectedRider.assignedOrders?.[0]?.distance || '—'}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/70">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Clock className="w-3.5 h-3.5 text-[#F59E0B]" /> Est. Delivery
                  </div>
                  <p className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100 mt-1">
                    {selectedRider.etaMinutes > 0 ? `${selectedRider.etaMinutes} mins` : 'Idle'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#2563EB] dark:text-blue-400">
                  <Navigation className="w-3.5 h-3.5" /> Active Route
                </div>
                <p className="text-xs font-medium text-[#0F172A] dark:text-slate-200 mt-1">
                  {selectedRider.assignedOrders?.[0]
                    ? `${selectedRider.assignedOrders[0].status} · ${selectedRider.assignedOrders[0].store}`
                    : 'No active delivery'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#64748B] mb-2">
                  <span>Assigned Orders</span>
                  <span className="font-mono-num text-[#0F172A] dark:text-slate-200">
                    {selectedRider.assignedOrderIds.length}
                  </span>
                </div>
                {selectedRider.assignedOrderIds.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedRider.assignedOrderIds.map((oid) => {
                      const order = selectedRider.assignedOrders?.find((item) => (item.orderCode || item.id) === oid);
                      return (
                      <div
                        key={oid}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/60 text-xs"
                      >
                        <span className="flex items-center gap-2 font-mono-num font-medium text-[#0F172A] dark:text-slate-200">
                          <Package className="w-3.5 h-3.5 text-[#2563EB]" />
                          {oid}
                        </span>
                        <span className="text-[11px] text-[#22C55E] font-medium">{order?.status || 'En Route'}</span>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B] italic">No active orders assigned.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[#64748B] flex items-center justify-center mb-3">
                <Navigation className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Select a Rider on Map
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Click any moving rider marker to inspect live coordinates, speed, assigned orders, and ETA.
              </p>
            </div>
          )}

          <div className="pt-3 mt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <p className="text-[11px] font-medium text-[#64748B] mb-2">Active Fleet</p>
            <div className="flex flex-wrap gap-1.5">
              {riders.slice(0, 5).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRider && onSelectRider(r.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors border ${
                    r.id === selectedRiderId
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50'
                  }`}
                >
                  {r.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
