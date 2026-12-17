import { orderRepository } from '../repositories/order.repository.js';
import { riderRepository } from '../repositories/rider.repository.js';

export const analyticsService = {
  async getDashboardOverview() {
    const [statusCounts, revenueAgg, riderStatusCounts, deliveredToday] = await Promise.all([
      orderRepository.countByStatus(),
      orderRepository.aggregateRevenue(),
      riderRepository.countByStatus(),
      orderRepository.countDeliveredToday(),
    ]);
    const activeRiders = ['ONLINE', 'AVAILABLE', 'BUSY'].reduce((count, status) => count + (riderStatusCounts[status] || 0), 0);
    const totalRiders = Object.values(riderStatusCounts).reduce((count, value) => count + value, 0);

    return {
      totalOrders: revenueAgg.totalOrders,
      deliveredToday,
      activeRiders,
      totalRiders,
      revenue: revenueAgg.totalRevenue,
      statusCounts,
    };
  },

  async getAnalyticsReport() {
    const [statusCounts, revenueAgg, riders, deliveryMetrics] = await Promise.all([
      orderRepository.countByStatus(),
      orderRepository.aggregateRevenue(),
      riderRepository.findForAnalytics(),
      orderRepository.getDeliveryMetrics(),
    ]);

    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0) || 1;
    const cancelled = statusCounts.CANCELLED || 0;

    const topRider = [...riders].sort((a, b) => b.deliveriesToday - a.deliveriesToday)[0];

    return {
      summary: {
        averageDeliveryMinutes: deliveryMetrics.averageDeliveryMinutes == null
          ? null : Number(deliveryMetrics.averageDeliveryMinutes.toFixed(1)),
        averageDistanceKm: deliveryMetrics.averageDistanceKm == null
          ? null : Number(deliveryMetrics.averageDistanceKm.toFixed(2)),
        cancellationRatePercent: Number(((cancelled / total) * 100).toFixed(2)),
        topRider: topRider?.user?.fullName || null,
        topRiderDeliveries: topRider?.deliveriesToday || 0,
        totalRevenue: revenueAgg.totalRevenue,
      },
      statusDistribution: statusCounts,
      ordersPerRider: riders.map((r) => ({
        riderId: r.id,
        name: r.user?.fullName,
        deliveries: r.deliveriesToday,
      })),
    };
  },
};
