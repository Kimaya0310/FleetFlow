import { useContext, useMemo } from 'react';
import { OperationsContext } from '../contexts/OperationsContext';

export function useMap() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useMap must be used inside OperationsProvider');

  const selectedRider = useMemo(
    () => ctx.riders.find((r) => r.id === ctx.selectedRiderId) || null,
    [ctx.riders, ctx.selectedRiderId]
  );

  return {
    riders: ctx.riders,
    selectedRiderId: ctx.selectedRiderId,
    setSelectedRiderId: ctx.setSelectedRiderId,
    selectedRider,
    tickTelemetry: ctx.tickTelemetry,
  };
}
