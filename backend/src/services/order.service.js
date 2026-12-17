import { randomUUID } from 'node:crypto';
import { orderRepository } from '../repositories/order.repository.js';
import { storeRepository } from '../repositories/store.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { statusService } from './status.service.js';
import { assignmentService } from './assignment.service.js';
import { ORDER_STATUS } from '../constants/index.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { AuthorizationError, BusinessRuleError, ConflictError, NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const orderService = {
  async createOrder(payload, actorId, idempotencyKey = null) {
    if (idempotencyKey) {
      const existing = await orderRepository.findByIdempotencyKey(idempotencyKey);
      if (existing) return this.resolveDuplicateRequest(existing, payload);
    }
    const store = await storeRepository.findById(payload.storeId);
    if (!store) throw new NotFoundError('Store');
    if (!store.isActive) throw new BusinessRuleError('Orders cannot be placed with an inactive store', 'STORE_INACTIVE');

    const distanceKm = Number(
      haversineDistanceKm(
        store.latitude,
        store.longitude,
        payload.deliveryLatitude,
        payload.deliveryLongitude
      ).toFixed(2)
    );

    let order;
    try {
      order = await orderRepository.transaction(async (tx) => {
        const created = await orderRepository.create({
          ...payload,
          orderCode: `ORD-${randomUUID()}`,
          ...(idempotencyKey ? { idempotencyKey } : {}),
          distanceKm,
          estimatedMinutes: Math.max(8, Math.round(distanceKm * 4.5 + 5)),
        }, tx, actorId);
        await logRepository.create({
          level: 'INFO', category: 'ORDER', actorId,
          message: `Order ${created.orderCode} created for store ${store.name}`,
          meta: { orderId: created.id, status: ORDER_STATUS.PLACED },
        }, tx);
        return created;
      });
    } catch (error) {
      if (idempotencyKey && error.code === 'P2002') {
        const existing = await orderRepository.findByIdempotencyKey(idempotencyKey);
        if (existing) return this.resolveDuplicateRequest(existing, payload);
      }
      throw error;
    }

    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, order);
    return order;
  },

  resolveDuplicateRequest(existing, payload) {
    const fields = ['storeId', 'customerName', 'customerPhone', 'deliveryAddress', 'deliveryLatitude', 'deliveryLongitude', 'amount', 'itemCount'];
    const matches = fields.every((key) => (payload[key] ?? (key === 'itemCount' ? 1 : undefined)) === existing[key]);
    if (!matches) throw new ConflictError('Idempotency key was already used with a different order payload');
    return existing;
  },

  async getOrders(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await orderRepository.findAll({
      status: query.status,
      storeId: query.storeId,
      riderId: query.riderId,
      fromDate: query.fromDate,
      toDate: query.toDate,
      search: query.search,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      page,
      limit,
    });
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async getOrderById(id, actor = null) {
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundError('Order');
    this.assertCanAccess(order, actor);
    return order;
  },

  assertCanAccess(order, actor) {
    if (actor?.role === 'RIDER' && order.riderId !== actor.riderId) {
      throw new AuthorizationError('Riders can only access their assigned orders');
    }
  },

  async getOrderHistory(id, actor = null) {
    const order = await this.getOrderById(id, actor);
    return order.history ?? orderRepository.findHistory(id);
  },

  async updateOrder(id, changes, actorId) {
    return orderRepository.transaction(async (tx) => {
      const current = await orderRepository.findById(id, tx);
      if (!current) throw new NotFoundError('Order');
      if (current.status !== ORDER_STATUS.PLACED) {
        throw new BusinessRuleError('Only PLACED orders can be edited', 'ORDER_NOT_EDITABLE');
      }
      const store = changes.storeId ? await storeRepository.findById(changes.storeId) : current.store;
      if (!store) throw new NotFoundError('Store');
      if (!store.isActive) throw new BusinessRuleError('Orders cannot use an inactive store', 'STORE_INACTIVE');
      const next = { ...changes };
      if (changes.storeId || changes.deliveryLatitude !== undefined || changes.deliveryLongitude !== undefined) {
        const lat = changes.deliveryLatitude ?? current.deliveryLatitude;
        const lng = changes.deliveryLongitude ?? current.deliveryLongitude;
        const distanceKm = Number(haversineDistanceKm(store.latitude, store.longitude, lat, lng).toFixed(2));
        next.distanceKm = distanceKm;
        next.estimatedMinutes = Math.max(8, Math.round(distanceKm * 4.5 + 5));
      }
      const updated = await orderRepository.update(id, next, tx);
      await orderRepository.createHistory({ orderId: id, fromStatus: current.status, toStatus: current.status,
        actorId, note: `Order details updated: ${Object.keys(changes).join(', ')}` }, tx);
      await logRepository.create({ level: 'INFO', category: 'ORDER', actorId,
        message: `Order ${updated.orderCode} updated`, meta: { orderId: id, changes: Object.keys(changes) } }, tx);
      return updated;
    });
  },

  async deleteOrder(id, actorId) {
    return orderRepository.transaction(async (tx) => {
      const order = await orderRepository.findById(id, tx);
      if (!order) throw new NotFoundError('Order');
      if (![ORDER_STATUS.PLACED, ORDER_STATUS.CANCELLED].includes(order.status)) {
        throw new BusinessRuleError('Only PLACED or CANCELLED orders can be deleted', 'ORDER_NOT_DELETABLE');
      }
      const deleted = await orderRepository.softDelete(id, tx);
      await orderRepository.createHistory({ orderId: id, fromStatus: order.status, toStatus: order.status,
        actorId, note: 'Order soft-deleted' }, tx);
      await logRepository.create({ level: 'INFO', category: 'ORDER', actorId,
        message: `Order ${order.orderCode} soft-deleted`, meta: { orderId: id } }, tx);
      return deleted;
    });
  },

  async restoreOrder(id, reason, actorId) {
    return orderRepository.transaction(async (tx) => {
      const order = await orderRepository.findByIdIncludingDeleted(id, tx);
      if (!order) throw new NotFoundError('Order');
      if (!order.deletedAt) throw new BusinessRuleError('Order is not deleted', 'ORDER_NOT_DELETED');
      const restored = await orderRepository.restore(id, tx);
      await orderRepository.createHistory({ orderId: id, fromStatus: order.status, toStatus: order.status,
        actorId, note: reason || 'Order restored' }, tx);
      await logRepository.create({ level: 'INFO', category: 'ORDER', actorId,
        message: `Order ${order.orderCode} restored`, meta: { orderId: id, reason: reason || null } }, tx);
      return restored;
    });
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
    } catch (error) {
      if (!['NO_RIDERS_AVAILABLE', 'ASSIGNMENT_NOT_ALLOWED'].includes(error.code)) throw error;
      return orderRepository.findById(id);
    }
  },

  async cancelOrder(id, reason, actorId) {
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundError('Order');

    if (![ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED].includes(order.status)) throw new BusinessRuleError('Orders can only be cancelled before a rider is assigned', 'CANCELLATION_WINDOW_CLOSED');

    return statusService.transitionOrderStatus({
      orderId: id,
      toStatus: ORDER_STATUS.CANCELLED,
      actorId,
      note: reason || 'Cancelled by Admin',
    });
  },

  async updateOrderStatus(id, status, note, actorId, actor = null) {
    await this.getOrderById(id, actor);
    return statusService.transitionOrderStatus({
      orderId: id,
      toStatus: status,
      actorId,
      note,
    });
  },
};
