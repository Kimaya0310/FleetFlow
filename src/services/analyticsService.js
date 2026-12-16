import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { HOURLY_ORDERS, REVENUE_SERIES } from '../data/mockData';

export const analyticsService = {
  async getMetrics(range = '7d') {
    if (!USE_MOCK_API) {
      return axiosClient.get('/analytics/metrics', { params: { range } });
    }
    return {
      range,
      hourlyOrders: HOURLY_ORDERS,
      revenueSeries: REVENUE_SERIES,
      avgDeliveryTimeMins: 14.2,
      cancellationRate: 1.8,
      avgDistanceKm: 2.64,
    };
  },
};
