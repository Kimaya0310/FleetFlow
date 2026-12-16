import { prisma } from '../config/prisma.js';
import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../constants/index.js';
import { BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { logRepository } from '../repositories/log.repository.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const statusService = {
  validateTransition(fromStatus, toStatus) {
    const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(toStatus)) {
      throw new BusinessRuleError(
        `Invalid order status transition from ${fromStatus} to ${toStatus}`,
        'INVALID_STATUS_TRANSITION'
      );
    }
  },

  async transitionOrderStatus({ orderId, toStatus, actorId = null, note = null }) {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, deletedAt: null },
      });
      if (!order) throw new NotFoundError('Order');

      this.validateTransition(order.status, toStatus);

      const timestampPatch = {};
      if (toStatus === ORDER_STATUS.ACCEPTED) timestampPatch.acceptedAt = new Date();
      if (toStatus === ORDER_STATUS.RIDER_ASSIGNED) timestampPatch.assignedAt = new Date();
      if (toStatus === ORDER_STATUS.PICKED_UP) timestampPatch.pickedUpAt = new Date();
      if (toStatus === ORDER_STATUS.DELIVERED) timestampPatch.deliveredAt = new Date();
      if (toStatus === ORDER_STATUS.CANCELLED) {
        timestampPatch.cancelledAt = new Date();
        if (note) timestampPatch.cancellationReason = note;
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: toStatus,
          ...timestampPatch,
          history: {
            create: {
              fromStatus: order.status,
              toStatus,
              changedById: actorId,
              note,
            },
          },
        },
        include: { store: true, rider: { include: { user: { select: { fullName: true } } } } },
      });

      if (toStatus === ORDER_STATUS.DELIVERED && order.riderId) {
        await tx.rider.update({
          where: { id: order.riderId },
          data: {
            activeOrdersCount: { decrement: 1 },
            deliveriesToday: { increment: 1 },
            status: 'ONLINE',
          },
        });
      }

      return updated;
    });

    await logRepository.create({
      level: 'INFO',
      category: 'ORDER_STATUS',
      actorId,
      message: `Order ${updatedOrder.orderCode} transitioned to ${toStatus}`,
      meta: { orderId, toStatus },
    });

    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, updatedOrder);
    return updatedOrder;
  },
};
