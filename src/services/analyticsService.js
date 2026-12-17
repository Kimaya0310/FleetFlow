import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { HOURLY_ORDERS, REVENUE_SERIES } from '../data/mockData';

export const analyticsService = {
  async getMetrics(range = '7d') {
    if (!USE_MOCK_API) {
      const report = await axiosClient.get('/analytics/report', { params: { range } });
      return {
        hourlyOrders: [],
        revenueSeries: [],
        avgDeliveryTimeMins: report.summary.averageDeliveryMinutes,
        topRider: report.summary.topRider,
        topRiderDeliveries: report.summary.topRiderDeliveries,
        ordersPerRider: report.ordersPerRider || [],
        statusDistribution: report.statusDistribution || {},
        totalRevenue: report.summary.totalRevenue,
        cancellationRate: report.summary.cancellationRatePercent,
        avgDistanceKm: report.summary.averageDistanceKm,
      };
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
