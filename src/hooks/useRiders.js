import { useContext } from 'react';
import { OperationsContext } from '../contexts/OperationsContext';

export function useRiders() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useRiders must be used inside OperationsProvider');
  return {
    riders: ctx.riders,
    riderDashboard: ctx.riderDashboard,
    loading: ctx.loading,
    error: ctx.error,
    refetch: ctx.refetch,
  };
}
