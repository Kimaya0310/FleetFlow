import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  INITIAL_ORDERS,
  INITIAL_RIDERS,
  INITIAL_NOTIFICATIONS,
} from '../data/mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null); // null -> LoginPage; { role: 'admin' | 'rider', name, email }
  const [activePage, setActivePage] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [riders, setRiders] = useState(INITIAL_RIDERS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState([]);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Smooth real-time rider movement simulation along their routes
  useEffect(() => {
    const interval = setInterval(() => {
      setRiders((prev) =>
        prev.map((rider) => {
          if (rider.status === 'Offline' || !rider.route || rider.route.length < 2) {
            return rider;
          }
          let nextProgress = rider.routeProgress + 0.012;
          if (nextProgress >= 1) {
            nextProgress = 0.08;
          }
          const deltaLat = (Math.random() - 0.5) * 0.0004;
          const deltaLng = (Math.random() - 0.5) * 0.0004;
          return {
            ...rider,
            routeProgress: nextProgress,
            lat: Number((rider.lat + deltaLat).toFixed(4)),
            lng: Number((rider.lng + deltaLng).toFixed(4)),
            speed: Math.max(18, Math.min(44, rider.speed + Math.round((Math.random() - 0.5) * 4))),
          };
        })
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const addToast = useCallback((message, type = 'success', title = null) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const login = useCallback((email, role = 'admin') => {
    const cleanEmail = email?.trim() || (role === 'admin' ? 'ops@fleetflow.io' : 'arjun.rider@fleetflow.io');
    setUser({
      name: role === 'admin' ? 'Vikram Sethi' : 'Arjun Mehta',
      title: role === 'admin' ? 'Operations Lead' : 'Senior Fleet Partner',
      email: cleanEmail,
      role,
    });
    setActivePage(role === 'admin' ? 'dashboard' : 'rider-dashboard');
    addToast(
      `Signed in as ${role === 'admin' ? 'Admin Console' : 'Rider Partner'}`,
      'success',
      'Welcome to FleetFlow'
    );
  }, [addToast]);

  const logout = useCallback(() => {
    setUser(null);
    setMobileMenuOpen(false);
    addToast('You have been securely signed out.', 'info', 'Session Ended');
  }, [addToast]);

  const switchRole = useCallback((newRole) => {
    setUser((prev) => ({
      ...prev,
      role: newRole,
      name: newRole === 'admin' ? 'Vikram Sethi' : 'Arjun Mehta',
      title: newRole === 'admin' ? 'Operations Lead' : 'Senior Fleet Partner',
    }));
    setActivePage(newRole === 'admin' ? 'dashboard' : 'rider-dashboard');
    addToast(`Switched to ${newRole === 'admin' ? 'Admin Operations' : 'Rider'} view`, 'info');
  }, [addToast]);

  const acceptOrder = useCallback((orderId) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Accepted' } : o
      )
    );
    addToast(`Order ${orderId} accepted and queued for dispatch.`, 'success', 'Order Accepted');
  }, [addToast]);

  const cancelOrder = useCallback((orderId) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Cancelled', eta: 'Cancelled' } : o
      )
    );
    addToast(`Order ${orderId} has been cancelled.`, 'danger', 'Order Cancelled');
  }, [addToast]);

  const assignRider = useCallback((orderId, riderId) => {
    const rider = riders.find((r) => r.id === riderId);
    if (!rider) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: 'Assigned', riderId: rider.id, riderName: rider.name }
          : o
      )
    );
    addToast(`${rider.name} assigned to ${orderId}.`, 'success', 'Rider Assigned');
  }, [riders, addToast]);

  const updateOrderStatus = useCallback((orderId, status) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, eta: status === 'Delivered' ? 'Delivered' : o.eta }
          : o
      )
    );
    addToast(`${orderId} marked as ${status}.`, 'success');
  }, [addToast]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        login,
        logout,
        switchRole,
        activePage,
        setActivePage,
        darkMode,
        setDarkMode,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
        orders,
        riders,
        setRiders,
        acceptOrder,
        cancelOrder,
        assignRider,
        updateOrderStatus,
        notifications,
        markAllNotificationsRead,
        toasts,
        addToast,
        removeToast,
        globalSearch,
        setGlobalSearch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
