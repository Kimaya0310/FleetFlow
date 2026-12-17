import { riderRepository } from '../repositories/rider.repository.js';
import { storeRepository } from '../repositories/store.repository.js';
import { orderRepository } from '../repositories/order.repository.js';

export const mapService = {
  async getLiveMapSnapshot() {
    const [riderResult, stores, activeOrders] = await Promise.all([
      riderRepository.findAll(),
      storeRepository.findAll({ isActive: true }),
      orderRepository.findActiveTransitOrders(),
    ]);
    const [riders] = riderResult;

    return {
      riders: riders.map((r) => ({
        id: r.id,
        name: r.user?.fullName,
        status: r.status,
        latitude: r.latitude,
        longitude: r.longitude,
        speedKmh: r.speedKmh,
        activeOrdersCount: r.activeOrdersCount,
      })),
      stores,
      activeRoutes: activeOrders.map((o) => ({
        orderId: o.id,
        orderCode: o.orderCode,
        riderId: o.riderId,
        status: o.status,
        storeCoords: [o.store.latitude, o.store.longitude],
        customerCoords: [o.deliveryLatitude, o.deliveryLongitude],
      })),
    };
  },
};
