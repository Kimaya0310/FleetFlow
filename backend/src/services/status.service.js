import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../constants/index.js';
import { BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { orderRepository } from '../repositories/order.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';
import { riderRepository } from '../repositories/rider.repository.js';
import { riderAvailabilityService } from './rider-availability.service.js';

export const statusService = {
  validateTransition(fromStatus, toStatus) {
    if (fromStatus === toStatus) {
      throw new BusinessRuleError(`Order is already in status ${toStatus}`, 'ORDER_ALREADY_IN_STATUS');
    }
    const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(toStatus)) {
      throw new BusinessRuleError(
        `Invalid order status transition from ${fromStatus} to ${toStatus}`,
        'INVALID_STATUS_TRANSITION'
      );
    }
  },

  async transitionOrderStatus({ orderId, toStatus, actorId = null, note = null, expectedStatus = null }) {
    const updatedOrder = await orderRepository.transaction(async (tx) => {
      const order = await orderRepository.findById(orderId, tx);
      if (!order) throw new NotFoundError('Order');
      if (expectedStatus && order.status !== expectedStatus) {
        throw new BusinessRuleError('Order status changed concurrently; reload and retry', 'ORDER_STATE_CHANGED');
      }

      this.validateTransition(order.status, toStatus);
      if (toStatus === ORDER_STATUS.RIDER_ASSIGNED && !order.riderId) {
        throw new BusinessRuleError('A rider must be assigned before the order enters RIDER_ASSIGNED', 'RIDER_REQUIRED');
      }

      const timestampPatch = {};
      if (toStatus === ORDER_STATUS.ACCEPTED) timestampPatch.acceptedAt = new Date();
      if (toStatus === ORDER_STATUS.RIDER_ASSIGNED) timestampPatch.assignedAt = new Date();
      if (toStatus === ORDER_STATUS.PICKED_UP) timestampPatch.pickedUpAt = new Date();
      if (toStatus === ORDER_STATUS.DELIVERED) timestampPatch.deliveredAt = new Date();
      if (toStatus === ORDER_STATUS.CANCELLED) {
        timestampPatch.cancelledAt = new Date();
        if (note) timestampPatch.cancellationReason = note;
      }

      const result = await orderRepository.updateStatus(orderId, {
        status: toStatus,
        timestampPatch,
        fromStatus: order.status,
        actorId,
        note,
      }, tx);
      if (result.count !== 1) {
        throw new BusinessRuleError('Order status changed concurrently; reload and retry', 'ORDER_STATE_CHANGED');
      }
      await orderRepository.createHistory({ orderId, fromStatus: order.status, toStatus, actorId, note }, tx);
      const updated = await orderRepository.findById(orderId, tx);

      if (toStatus === ORDER_STATUS.DELIVERED && order.riderId) {
        const rider = await orderRepository.releaseRiderCapacity(order.riderId, tx);
        await riderRepository.updateWorkload(rider.id, {
          status: riderAvailabilityService.statusForWorkload(rider.activeOrdersCount, rider.maximumActiveOrders),
        }, tx);
      }

      await logRepository.create({
        level: 'INFO',
        category: 'ORDER_STATUS',
        actorId,
        message: `Order ${updated.orderCode} transitioned to ${toStatus}`,
        meta: { orderId, fromStatus: order.status, toStatus, note },
      }, tx);

      return updated;
    });

    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, updatedOrder);
    return updatedOrder;
  },
};
