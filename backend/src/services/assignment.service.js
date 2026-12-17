import { prisma } from '../config/database.js';
import { riderRepository } from '../repositories/rider.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { notificationRepository } from '../repositories/notification.repository.js';
import { ORDER_STATUS, RIDER_STATUS, MAX_ACTIVE_ORDERS_PER_RIDER } from '../constants/index.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const assignmentService = {
  async assignNearestRider(orderId, actorId = null) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: { store: true },
    });

    if (!order) throw new NotFoundError('Order');
    if (order.status !== ORDER_STATUS.ACCEPTED) {
      throw new BusinessRuleError(
        'Only ACCEPTED orders can be assigned to a rider',
        'ASSIGNMENT_NOT_ALLOWED'
      );
    }

    const candidates = await riderRepository.findAvailableForAssignment();
    if (candidates.length === 0) {
      throw new BusinessRuleError('No eligible riders available for dispatch', 'NO_RIDERS_AVAILABLE');
    }

    let nearestRider = null;
    let minDistance = Infinity;

    for (const rider of candidates) {
      if (rider.status === RIDER_STATUS.OFFLINE) continue;
      if (rider.activeOrdersCount >= MAX_ACTIVE_ORDERS_PER_RIDER) continue;

      const dist = haversineDistanceKm(
        rider.latitude,
        rider.longitude,
        order.store.latitude,
        order.store.longitude
      );
      if (dist < minDistance) {
        minDistance = dist;
        nearestRider = rider;
      }
    }

    if (!nearestRider) {
      throw new BusinessRuleError('All nearby riders are at capacity', 'NO_RIDERS_AVAILABLE');
    }

    const assignedOrder = await prisma.$transaction(async (tx) => {
      const nextActiveCount = nearestRider.activeOrdersCount + 1;
      await tx.rider.update({
        where: { id: nearestRider.id },
        data: {
          activeOrdersCount: nextActiveCount,
          status: nextActiveCount >= MAX_ACTIVE_ORDERS_PER_RIDER ? RIDER_STATUS.BUSY : RIDER_STATUS.ONLINE,
        },
      });

      return tx.order.update({
        where: { id: order.id },
        data: {
          riderId: nearestRider.id,
          status: ORDER_STATUS.RIDER_ASSIGNED,
          assignedAt: new Date(),
          history: {
            create: {
              fromStatus: ORDER_STATUS.ACCEPTED,
              toStatus: ORDER_STATUS.RIDER_ASSIGNED,
              changedById: actorId,
              note: `Auto-assigned to ${nearestRider.user.fullName} (${minDistance.toFixed(2)} km away)`,
            },
          },
        },
        include: { store: true, rider: { include: { user: { select: { fullName: true } } } } },
      });
    });

    await logRepository.create({
      level: 'INFO',
      category: 'ASSIGNMENT',
      actorId,
      message: `Order ${assignedOrder.orderCode} auto-assigned to rider ${nearestRider.id}`,
      meta: { orderId, riderId: nearestRider.id, distanceKm: Number(minDistance.toFixed(2)) },
    });

    const notif = await notificationRepository.create({
      userId: nearestRider.userId,
      title: 'New Delivery Assigned',
      message: `Order ${assignedOrder.orderCode} from ${assignedOrder.store.name} assigned to you.`,
      type: 'ASSIGNMENT',
    });

    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, assignedOrder);
    eventBus.emit(DOMAIN_EVENTS.NOTIFICATION_CREATED, notif);

    return assignedOrder;
  },
};
