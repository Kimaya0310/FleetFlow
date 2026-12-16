export const ROUTES = {
  ROOT: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  ORDERS: '/orders',
  ORDER_DETAILS: '/orders/:id',
  RIDERS: '/riders',
  LIVE_MAP: '/map',
  ANALYTICS: '/analytics',
  SETTINGS: '/settings',
  RIDER_DASHBOARD: '/rider-dashboard',
};

export const ROUTE_LABELS = {
  [ROUTES.DASHBOARD]: 'Dashboard',
  [ROUTES.ORDERS]: 'Orders Management',
  [ROUTES.RIDERS]: 'Riders Management',
  [ROUTES.LIVE_MAP]: 'Live Rider Tracking',
  [ROUTES.ANALYTICS]: 'Analytics',
  [ROUTES.SETTINGS]: 'Settings',
  [ROUTES.RIDER_DASHBOARD]: 'Rider Console',
};
