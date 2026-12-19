import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_ORDERS, STORES } from '../data/mockData';

const statusToUi = {
  PLACED: 'Placed', ACCEPTED: 'Accepted', RIDER_ASSIGNED: 'Assigned',
  PICKED_UP: 'Picked Up', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};
const statusToApi = Object.fromEntries(Object.entries(statusToUi).map(([api, ui]) => [ui, api]));
export const mapOrder = (o) => ({
  ...o,
  storeCoordinates: o.store && Number.isFinite(o.store.latitude) && Number.isFinite(o.store.longitude)
    ? [o.store.latitude, o.store.longitude] : o.storeCoordinates,
  customerCoordinates: Number.isFinite(o.deliveryLatitude) && Number.isFinite(o.deliveryLongitude)
    ? [o.deliveryLatitude, o.deliveryLongitude] : o.customerCoordinates,
  store: o.store?.name || o.store,
  storeCategory: o.store?.category || o.storeCategory,
  customer: o.customerName || o.customer,
  address: o.deliveryAddress || o.address,
  items: o.itemCount ?? o.items,
  status: statusToUi[o.status] || o.status,
  riderName: o.rider?.user?.fullName || o.riderName || 'Unassigned',
  eta: o.estimatedMinutes ? `${o.estimatedMinutes} min` : o.eta,
  placedAt: o.createdAt ? new Date(o.createdAt).toLocaleString() : o.placedAt,
  distance: o.distanceKm != null ? `${o.distanceKm} km` : o.distance,
});

export const orderService = {
  async createOrder(payload) {
    if (!USE_MOCK_API) {
      return mapOrder(await axiosClient.post('/orders', payload, {
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      }));
    }
    const store = STORES.find((item) => item.id === payload.storeId);
    return {
      id: `DEMO-${Date.now()}`,
      store: store?.name || 'Store',
      storeCategory: store?.category || 'Other',
      customer: payload.customerName,
      customerPhone: payload.customerPhone,
      address: payload.deliveryAddress,
      deliveryLatitude: payload.deliveryLatitude,
      deliveryLongitude: payload.deliveryLongitude,
      amount: payload.amount,
      items: payload.itemCount,
      status: 'Placed',
      riderName: 'Unassigned',
      eta: '—',
      placedAt: new Date().toLocaleString(),
    };
  },

  async getOrders(params = {}) {
    if (!USE_MOCK_API) {
      const orders = [];
      let page = 1;
      let pageItems;
      do {
        const result = await axiosClient.get('/orders', { params: { ...params, page, limit: 100 } });
        pageItems = Array.isArray(result) ? result : result?.items || [];
        orders.push(...pageItems.map(mapOrder));
        page += 1;
      } while (pageItems.length === 100);
      return orders;
    }
    return [...INITIAL_ORDERS];
  },

  async getRiderOrders(riderId, params = {}) {
    if (!USE_MOCK_API) {
      const result = await axiosClient.get(`/riders/${riderId}/orders`, { params });
      return (Array.isArray(result) ? result : result?.items || []).map(mapOrder);
    }
    return INITIAL_ORDERS.filter((order) => order.riderId === riderId);
  },

  async getOrderById(id) {
    if (!USE_MOCK_API) {
      return mapOrder(await axiosClient.get(`/orders/${id}`));
    }
    const found = INITIAL_ORDERS.find((o) => o.id === id);
    if (!found) throw { status: 404, message: `Order ${id} not found` };
    return found;
  },

  async acceptOrder(id) {
    if (!USE_MOCK_API) {
      return mapOrder(await axiosClient.post(`/orders/${id}/accept`));
    }
    return { id, status: 'Accepted' };
  },

  async cancelOrder(id) {
    if (!USE_MOCK_API) {
      return mapOrder(await axiosClient.patch(`/orders/${id}/cancel`, {}));
    }
    return { id, status: 'Cancelled', eta: 'Cancelled' };
  },

  async assignRider(orderId, riderId) {
    if (!USE_MOCK_API) {
      throw new Error('Manual rider assignment is not exposed by the current backend API.');
    }
    return { orderId, riderId, status: 'Assigned' };
  },

  async updateStatus(orderId, status) {
    if (!USE_MOCK_API) {
      return mapOrder(await axiosClient.patch(`/orders/${orderId}/status`, { status: statusToApi[status] || status }));
    }
    return { orderId, status };
  },
};
