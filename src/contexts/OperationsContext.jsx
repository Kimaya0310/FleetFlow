import React, { createContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { orderService } from '../services/orderService';
import { riderService } from '../services/riderService';
import { dashboardService } from '../services/dashboardService';
import { INITIAL_ORDERS, INITIAL_RIDERS, INITIAL_NOTIFICATIONS } from '../data/mockData';
import { ORDER_STATUS, RIDER_STATUS } from '../constants/status';
import { USE_MOCK_API } from '../api/axiosClient';
import { useAuth } from '../hooks/useAuth';

export const OperationsContext = createContext(null);

export function OperationsProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [riders, setRiders] = useState(INITIAL_RIDERS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [selectedRiderId, setSelectedRiderId] = useState('RDR-01');
  const [globalSearch, setGlobalSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchInitialData = useCallback(async () => {
    if (!USE_MOCK_API && !isAuthenticated) {
      setOrders([]);
      setRiders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const isRider = user?.role === 'rider' && user?.riderId;
      const requests = isRider
        ? [
            orderService.getRiderOrders(user.riderId),
            riderService.getCurrentRider(user.riderId),
            Promise.resolve(null),
          ]
        : [orderService.getOrders(), riderService.getRiders(), dashboardService.getOverview()];
      const [ordersData, ridersData, overview] = await Promise.all(requests);
      setOrders(ordersData);
      setRiders(ridersData);
      if (overview?.notifications) setNotifications(overview.notifications);
    } catch (err) {
      setError(err?.message || 'Failed to load operational telemetry');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Smooth real-time rider telemetry tick
  const tickTelemetry = useCallback(() => {
    setRiders((prev) =>
      prev.map((rider) => {
        if (rider.status === RIDER_STATUS.OFFLINE || !rider.routeCoords || rider.routeCoords.length < 2) {
          return rider;
        }
        let nextProgress = rider.routeProgress + 0.014;
        if (nextProgress >= 1) nextProgress = 0.06;
        const deltaLat = (Math.random() - 0.5) * 0.0003;
        const deltaLng = (Math.random() - 0.5) * 0.0003;
        return {
          ...rider,
          routeProgress: nextProgress,
          lat: Number((rider.lat + deltaLat).toFixed(4)),
          lng: Number((rider.lng + deltaLng).toFixed(4)),
          speed: Math.max(18, Math.min(44, rider.speed + Math.round((Math.random() - 0.5) * 4))),
        };
      })
    );
  }, []);

  const acceptOrder = useCallback(async (orderId) => {
    const updated = await orderService.acceptOrder(orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...updated, status: updated.status || ORDER_STATUS.ACCEPTED } : o))
    );
    toast.success(`Order ${orderId} accepted and queued for dispatch.`);
  }, []);

  const cancelOrder = useCallback(async (orderId) => {
    const updated = await orderService.cancelOrder(orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, ...updated, status: ORDER_STATUS.CANCELLED, eta: 'Cancelled' } : o
      )
    );
    toast.error(`Order ${orderId} has been cancelled.`);
  }, []);

  const assignRider = useCallback(
    async (orderId, riderId) => {
      const rider = riders.find((r) => r.id === riderId);
      if (!rider) return;
      await orderService.assignRider(orderId, riderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: ORDER_STATUS.ASSIGNED, riderId: rider.id, riderName: rider.name }
            : o
        )
      );
      toast.success(`${rider.name} assigned to ${orderId}.`);
    },
    [riders]
  );

  const updateOrderStatus = useCallback(async (orderId, status) => {
    const updated = await orderService.updateStatus(orderId, status);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, ...updated, status: updated.status || status, eta: status === ORDER_STATUS.DELIVERED ? 'Delivered' : o.eta }
          : o
      )
    );
    toast.success(`${orderId} marked as ${status}.`);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  return (
    <OperationsContext.Provider
      value={{
        orders,
        riders,
        notifications,
        selectedRiderId,
        setSelectedRiderId,
        globalSearch,
        setGlobalSearch,
        loading,
        error,
        refetch: fetchInitialData,
        tickTelemetry,
        acceptOrder,
        cancelOrder,
        assignRider,
        updateOrderStatus,
        markAllNotificationsRead,
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
}
