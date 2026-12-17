import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_RIDERS } from '../data/mockData';

const statusToUi = { ONLINE: 'Online', BUSY: 'Busy', OFFLINE: 'Offline' };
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
  assignedOrderIds: r.orders?.map((o) => o.id) || r.assignedOrderIds || [],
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

};
