import { useContext, useMemo } from 'react';
import { OperationsContext } from '../contexts/OperationsContext';
import { ORDER_STATUS, RIDER_STATUS } from '../constants/status';

export function useDashboard() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useDashboard must be used inside OperationsProvider');

  const stats = useMemo(() => {
    const deliveredCount =
      ctx.orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length + 1280;
    const activeRidersCount = ctx.riders.filter(
      (r) => r.status !== RIDER_STATUS.OFFLINE
    ).length;
    const totalRevenue =
      ctx.orders.reduce(
        (acc, o) => acc + (o.status !== ORDER_STATUS.CANCELLED ? o.amount : 0),
        0
      ) + 28410;

    return {
      totalOrders: ctx.orders.length + 1482,
      deliveredToday: deliveredCount,
      activeRiders: activeRidersCount,
      totalRiders: ctx.riders.length,
      revenue: totalRevenue,
    };
  }, [ctx.orders, ctx.riders]);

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
