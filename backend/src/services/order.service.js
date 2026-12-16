import { orderRepository } from '../repositories/order.repository.js';
import { storeRepository } from '../repositories/store.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { statusService } from './status.service.js';
import { assignmentService } from './assignment.service.js';
import { ORDER_STATUS } from '../constants/index.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const orderService = {
  async createOrder(payload, actorId) {
    const store = await storeRepository.findById(payload.storeId);
    if (!store) throw new NotFoundError('Store');

    const distanceKm = Number(
      haversineDistanceKm(
        store.latitude,
        store.longitude,
        payload.deliveryLatitude,
        payload.deliveryLongitude
      ).toFixed(2)
    );

    const orderCode = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const order = await orderRepository.create({
      ...payload,
      orderCode,
      distanceKm,
      estimatedMinutes: Math.max(8, Math.round(distanceKm * 4.5 + 5)),
    });

    await logRepository.create({
      level: 'INFO',
      category: 'ORDER',
      actorId,
      message: `Order ${order.orderCode} created for store ${store.name}`,
      meta: { orderId: order.id },
    });

    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, order);
    return order;
  },

  async getOrders(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await orderRepository.findAll({
      status: query.status,
      storeId: query.storeId,
      riderId: query.riderId,
      page,
      limit,
    });
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async getOrderById(id) {
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundError('Order');
    return order;
  },

  async acceptOrder(id, actorId) {
    await statusService.transitionOrderStatus({
      orderId: id,
      toStatus: ORDER_STATUS.ACCEPTED,
      actorId,
      note: 'Order accepted by operations',
    });

    // Attempt immediate auto-assignment; if no rider is free, order stays ACCEPTED
    try {
      return await assignmentService.assignNearestRider(id, actorId);
    } catch {
      return orderRepository.findById(id);
    }
  },

  async cancelOrder(id, reason, actorId) {
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundError('Order');

    if (
      order.status !== ORDER_STATUS.PLACED &&
      order.status !== ORDER_STATUS.ACCEPTED
    ) {
      throw new BusinessRuleError(
        'Orders can only be cancelled before a rider is assigned',
        'CANCELLATION_WINDOW_CLOSED'
      );
    }

    return statusService.transitionOrderStatus({
      orderId: id,
      toStatus: ORDER_STATUS.CANCELLED,
      actorId,
      note: reason || 'Cancelled by Admin',
    });
  },

  async updateOrderStatus(id, status, note, actorId) {
    return statusService.transitionOrderStatus({
      orderId: id,
      toStatus: status,
      actorId,
      note,
    });
  },
};
