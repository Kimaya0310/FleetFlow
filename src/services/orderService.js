import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_ORDERS } from '../data/mockData';

export const orderService = {
  async getOrders(params = {}) {
    if (!USE_MOCK_API) {
      return axiosClient.get('/orders', { params });
    }
    return [...INITIAL_ORDERS];
  },

  async getOrderById(id) {
    if (!USE_MOCK_API) {
      return axiosClient.get(`/orders/${id}`);
    }
    const found = INITIAL_ORDERS.find((o) => o.id === id);
    if (!found) throw { status: 404, message: `Order ${id} not found` };
    return found;
  },

  async acceptOrder(id) {
    if (!USE_MOCK_API) {
      return axiosClient.post(`/orders/${id}/accept`);
    }
    return { id, status: 'Accepted' };
  },

  async cancelOrder(id) {
    if (!USE_MOCK_API) {
      return axiosClient.post(`/orders/${id}/cancel`);
    }
    return { id, status: 'Cancelled', eta: 'Cancelled' };
  },

  async assignRider(orderId, riderId) {
    if (!USE_MOCK_API) {
      return axiosClient.post(`/orders/${orderId}/assign`, { riderId });
    }
    return { orderId, riderId, status: 'Assigned' };
  },

  async updateStatus(orderId, status) {
    if (!USE_MOCK_API) {
      return axiosClient.patch(`/orders/${orderId}/status`, { status });
    }
    return { orderId, status };
  },
};
