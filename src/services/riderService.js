import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_RIDERS } from '../data/mockData';
import { mapOrder } from './orderService';

const statusToUi = { ONLINE: 'Online', AVAILABLE: 'Available', BUSY: 'Busy', ON_DELIVERY: 'On Delivery', OFFLINE: 'Offline', INACTIVE: 'Inactive' };
const mapRider = (r) => ({
  ...r,
  name: r.user?.fullName || r.name,
  initials: (r.user?.fullName || r.name || '').split(/\s+/).map((part) => part[0]).join('').slice(0, 2),
  vehicle: r.vehicleNumber || r.vehicle || '—',
  status: statusToUi[r.status] || r.status,
  currentOrders: r.activeOrdersCount ?? r.currentOrders ?? 0,
  lat: r.latitude ?? r.lat,
  lng: r.longitude ?? r.lng,
  speed: r.speedKmh ?? r.speed ?? 0,
  heading: r.heading ?? null,
  deliveriesToday: r.deliveriesToday ?? 0,
  assignedOrders: (r.orders || []).map(mapOrder),
  assignedOrderIds: r.orders?.map((o) => o.orderCode || o.id) || r.assignedOrderIds || [],
  routeCoords: r.orders?.[0]
    ? [[r.latitude ?? r.lat, r.longitude ?? r.lng],
      ...(r.orders[0].status === 'PICKED_UP' ? [] : [[r.orders[0].store?.latitude, r.orders[0].store?.longitude]]),
      [r.orders[0].deliveryLatitude, r.orders[0].deliveryLongitude]]
        .filter(([latitude, longitude]) => Number.isFinite(latitude) && Number.isFinite(longitude))
    : r.routeCoords,
});

export const riderService = {
  async getRiders(params = {}) {
    if (!USE_MOCK_API) {
      const result = await axiosClient.get('/riders', { params });
      return (Array.isArray(result) ? result : result?.items || []).map(mapRider);
    }
    return [...INITIAL_RIDERS];
  },

  async getRiderById(id) {
    if (!USE_MOCK_API) {
      return mapRider(await axiosClient.get(`/riders/${id}`));
    }
    return INITIAL_RIDERS.find((r) => r.id === id) || null;
  },

  async getCurrentRider(id) {
    const rider = await this.getRiderById(id);
    return rider ? [rider] : [];
  },

  async getDashboard(id) {
    if (USE_MOCK_API) {
      const rider = await this.getRiderById(id);
      return { profile: rider, currentOrders: [], deliveryHistory: [], todayDeliveries: rider?.deliveriesToday || 0, currentLocation: null };
    }
    const dashboard = await axiosClient.get(`/riders/${id}/dashboard`);
    return {
      ...dashboard,
      profile: mapRider(dashboard.profile),
      currentOrders: (dashboard.currentOrders || []).map(mapOrder),
      deliveryHistory: (dashboard.deliveryHistory || []).map(mapOrder),
    };
  },

};
