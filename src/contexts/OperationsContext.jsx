import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { orderService } from '../services/orderService';
import { riderService } from '../services/riderService';
import { dashboardService } from '../services/dashboardService';
import { INITIAL_ORDERS, INITIAL_RIDERS, INITIAL_NOTIFICATIONS } from '../data/mockData';
import { ORDER_STATUS } from '../constants/status';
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
  const [dashboardOverview, setDashboardOverview] = useState(null);
  const [riderDashboard, setRiderDashboard] = useState(null);
  const refreshInFlight = useRef(false);

  const fetchInitialData = useCallback(async ({ silent = false } = {}) => {
    if (refreshInFlight.current) return;
    if (!USE_MOCK_API && !isAuthenticated) {
      setOrders([]);
      setRiders([]);
      setDashboardOverview(null);
      setRiderDashboard(null);
      setLoading(false);
      return;
    }
    refreshInFlight.current = true;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const isRider = user?.role === 'rider' && user?.riderId;
      if (isRider) {
        let dashboard;
        if (USE_MOCK_API) {
          const [riderProfiles, riderOrders] = await Promise.all([
            riderService.getCurrentRider(user.riderId),
            orderService.getRiderOrders(user.riderId),
          ]);
          dashboard = {
            profile: riderProfiles[0] || null,
            currentOrders: riderOrders.filter((order) => [ORDER_STATUS.ASSIGNED, ORDER_STATUS.PICKED_UP].includes(order.status)),
            deliveryHistory: riderOrders.filter((order) => order.status === ORDER_STATUS.DELIVERED),
          };
        } else {
          dashboard = await riderService.getDashboard(user.riderId);
        }
        setRiderDashboard(dashboard);
        setOrders([...(dashboard.currentOrders || []), ...(dashboard.deliveryHistory || [])]);
        setRiders(dashboard.profile ? [dashboard.profile] : []);
      } else {
        const [ordersData, ridersData, overview] = await Promise.all([
          orderService.getOrders({ limit: 100 }),
          riderService.getRiders({ limit: 100 }),
          dashboardService.getOverview(),
        ]);
        setOrders(ordersData);
        setRiders(ridersData);
        setDashboardOverview(overview);
        if (overview?.notifications) setNotifications(overview.notifications);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load operational telemetry');
    } finally {
      refreshInFlight.current = false;
      if (!silent) setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const acceptOrder = useCallback(async (orderId) => {
    const updated = await orderService.acceptOrder(orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...updated, status: updated.status || ORDER_STATUS.ACCEPTED } : o))
    );
    toast.success(`Order ${orderId} accepted and queued for dispatch.`);
  }, []);

  const createOrder = useCallback(async (payload) => {
    const created = await orderService.createOrder(payload);
    setOrders((prev) => [created, ...prev]);
    toast.success(`Order ${created.orderCode || created.id} created.`);
    return created;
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
        dashboardOverview,
        riderDashboard,
        refetch: fetchInitialData,
        acceptOrder,
        createOrder,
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
