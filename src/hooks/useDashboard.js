import { useContext, useMemo } from 'react';
import { OperationsContext } from '../contexts/OperationsContext';
import { ORDER_STATUS, RIDER_STATUS } from '../constants/status';
import { USE_MOCK_API } from '../api/axiosClient';

export function useDashboard() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useDashboard must be used inside OperationsProvider');

  const stats = useMemo(() => {
    if (!USE_MOCK_API && ctx.dashboardOverview) {
      return {
        totalOrders: ctx.dashboardOverview.totalOrders,
        deliveredToday: ctx.dashboardOverview.deliveredToday,
        activeRiders: ctx.dashboardOverview.activeRiders,
        totalRiders: ctx.dashboardOverview.totalRiders,
        revenue: ctx.dashboardOverview.revenue,
        statusCounts: ctx.dashboardOverview.statusCounts,
      };
    }
    const deliveredCount = ctx.orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length +
      (USE_MOCK_API ? 1280 : 0);
    const activeRidersCount = ctx.riders.filter(
      (r) => r.status !== RIDER_STATUS.OFFLINE
    ).length;
    const totalRevenue =
      ctx.orders.reduce(
        (acc, o) => acc + (o.status !== ORDER_STATUS.CANCELLED ? o.amount : 0),
        0
      ) + (USE_MOCK_API ? 28410 : 0);

    return {
      totalOrders: ctx.orders.length + (USE_MOCK_API ? 1482 : 0),
      deliveredToday: deliveredCount,
      activeRiders: activeRidersCount,
      totalRiders: ctx.riders.length,
      revenue: totalRevenue,
    };
  }, [ctx.orders, ctx.riders, ctx.dashboardOverview]);

  return {
    stats,
    notifications: ctx.notifications,
    markAllNotificationsRead: ctx.markAllNotificationsRead,
    globalSearch: ctx.globalSearch,
    setGlobalSearch: ctx.setGlobalSearch,
    loading: ctx.loading,
    error: ctx.error,
  };
}
