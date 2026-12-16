import { riderRepository } from '../repositories/rider.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const riderService = {
  listRiders(query) {
    return riderRepository.findAll(query);
  },

  async getRider(id) {
    const rider = await riderRepository.findById(id);
    if (!rider) throw new NotFoundError('Rider');
    return rider;
  },

  async updateLocation(id, payload) {
    await this.getRider(id);
    const updated = await riderRepository.updateLocation(id, payload);
    eventBus.emit(DOMAIN_EVENTS.RIDER_LOCATION_UPDATED, {
      riderId: id,
      latitude: updated.latitude,
      longitude: updated.longitude,
      speedKmh: updated.speedKmh,
      status: updated.status,
    });
    return updated;
  },

  async getRiderOrders(riderId, query) {
    await this.getRider(riderId);
    const [items, total] = await orderRepository.findAll({
      riderId,
      status: query.status,
      page: Number(query.page) || 1,
      limit: Number(query.limit) || 20,
    });
    return { items, meta: { total } };
  },
};
