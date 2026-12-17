import { orderRepository } from '../repositories/order.repository.js';
import { riderRepository } from '../repositories/rider.repository.js';
import { statusService } from './status.service.js';
import { ORDER_STATUS } from '../constants/index.js';
import { moveTowards } from '../utils/geo.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const movementService = {
  async stepActiveDeliveries() {
    const activeOrders = await orderRepository.findActiveTransitOrders();
    const movedRiders = new Set();

    for (const order of activeOrders) {
      const { rider, store } = order;
      if (!rider || movedRiders.has(rider.id)) continue;
      movedRiders.add(rider.id);

      const isHeadingToStore = order.status === ORDER_STATUS.RIDER_ASSIGNED;
      const targetLat = isHeadingToStore ? store.latitude : order.deliveryLatitude;
      const targetLng = isHeadingToStore ? store.longitude : order.deliveryLongitude;

      const step = moveTowards(rider.latitude, rider.longitude, targetLat, targetLng, 0.012);

      await riderRepository.updateLocation(rider.id, {
        latitude: step.latitude,
        longitude: step.longitude,
        speedKmh: step.arrived ? 0 : 32,
      });

      eventBus.emit(DOMAIN_EVENTS.RIDER_LOCATION_UPDATED, {
        riderId: rider.id,
        orderId: order.id,
        latitude: step.latitude,
        longitude: step.longitude,
        remainingKm: step.remainingKm,
        heading: rider.heading,
      });

      if (step.arrived) {
        const nextStatus = isHeadingToStore
          ? ORDER_STATUS.PICKED_UP
          : ORDER_STATUS.DELIVERED;

        await statusService.transitionOrderStatus({
          orderId: order.id,
          toStatus: nextStatus,
          note: isHeadingToStore
            ? `Rider arrived at ${store.name} and picked up order`
            : 'Rider reached customer and completed delivery',
        });
      }
    }
  },
};
