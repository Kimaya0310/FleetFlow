import { useContext } from 'react';
import { OperationsContext } from '../contexts/OperationsContext';

export function useOrders() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useOrders must be used inside OperationsProvider');
  return {
    orders: ctx.orders,
    loading: ctx.loading,
    error: ctx.error,
    acceptOrder: ctx.acceptOrder,
    cancelOrder: ctx.cancelOrder,
    assignRider: ctx.assignRider,
    updateOrderStatus: ctx.updateOrderStatus,
    refetch: ctx.refetch,
  };
}
