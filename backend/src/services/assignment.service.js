import { assignmentRepository } from '../repositories/assignment.repository.js';
import { riderRepository } from '../repositories/rider.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { notificationRepository } from '../repositories/notification.repository.js';
import { ORDER_STATUS } from '../constants/index.js';
import { BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';
import { distanceService } from './distance.service.js';
import { riderAvailabilityService } from './rider-availability.service.js';

const maxOrders = (rider) => riderAvailabilityService.maximumCapacity(rider);

export const assignmentService = {
  rankCandidates(candidates, store) {
    return candidates.map((rider) => ({
      rider,
      distanceKm: distanceService.betweenCoordinates(rider.latitude, rider.longitude, store.latitude, store.longitude),
    })).sort((a, b) =>
      a.distanceKm - b.distanceKm
      || a.rider.activeOrdersCount - b.rider.activeOrdersCount
      || ((a.rider.lastAssignedAt ? new Date(a.rider.lastAssignedAt).getTime() : 0)
        - (b.rider.lastAssignedAt ? new Date(b.rider.lastAssignedAt).getTime() : 0))
      || a.rider.id.localeCompare(b.rider.id)
    );
  },

  assignNearestRider(orderId, actorId = null) {
    return this.assignOrder(orderId, actorId, false);
  },

  reassignRider(orderId, actorId = null) {
    return this.assignOrder(orderId, actorId, true);
  },

  async assignPendingOrders() {
    const orders = await orderRepository.findPendingAssignments();
    if (!orders.length) return 0;
    const candidates = await riderRepository.findAvailableForAssignment();
    if (!candidates.some((rider) => riderAvailabilityService.isEligible(rider))) return 0;

    let assigned = 0;
    for (const order of orders) {
      try {
        await this.assignNearestRider(order.id);
        assigned += 1;
      } catch (error) {
        if (error.code === 'NO_RIDERS_AVAILABLE') break;
        if (['ASSIGNMENT_NOT_ALLOWED', 'ASSIGNMENT_CONFLICT', 'NOT_FOUND'].includes(error.code)) continue;
        throw error;
      }
    }
    return assigned;
  },

  async assignOrder(orderId, actorId, reassign) {
    let assignment;
    try {
      assignment = await assignmentRepository.transaction(async (tx) => {
        await assignmentRepository.lockOrder(orderId, tx);
        const order = await assignmentRepository.findOrder(orderId, tx);
        if (!order) throw new NotFoundError('Order');

        const expectedStatus = reassign ? ORDER_STATUS.RIDER_ASSIGNED : ORDER_STATUS.ACCEPTED;
        if (order.status !== expectedStatus || (reassign ? !order.riderId : Boolean(order.riderId))) {
          throw new BusinessRuleError(
            reassign ? 'Only assigned, not-yet-picked-up orders can be reassigned' : 'Only unassigned ACCEPTED orders can be assigned',
            reassign ? 'REASSIGNMENT_NOT_ALLOWED' : 'ASSIGNMENT_NOT_ALLOWED'
          );
        }

        const candidates = (await riderRepository.findAvailableForAssignment(tx))
          .filter((rider) => rider.id !== order.riderId && riderAvailabilityService.isEligible(rider));
        const lockIds = [...new Set([...candidates.map(({ id }) => id), ...(order.riderId ? [order.riderId] : [])])].sort();
        for (const riderId of lockIds) await riderRepository.lockById(riderId, tx);

        const lockedCandidates = [];
        for (const candidate of candidates) {
          const rider = await riderRepository.findById(candidate.id, tx);
          if (rider && riderAvailabilityService.isEligible(rider)) lockedCandidates.push(rider);
        }
        const selected = this.rankCandidates(lockedCandidates, order.store)[0];
        if (!selected) throw new BusinessRuleError('No eligible riders are currently available', 'NO_RIDERS_AVAILABLE');

        let previousRider = null;
        if (order.riderId) {
          previousRider = await riderRepository.findById(order.riderId, tx);
          if (!previousRider || previousRider.activeOrdersCount < 1) {
            throw new BusinessRuleError('The current rider workload is inconsistent; assignment was not changed', 'RIDER_WORKLOAD_INCONSISTENT');
          }
          const remaining = previousRider.activeOrdersCount - 1;
          await riderRepository.updateWorkload(previousRider.id, {
            decrement: 1,
            status: riderAvailabilityService.statusForWorkload(remaining, maxOrders(previousRider)),
          }, tx);
        }

        const assignedAt = new Date();
        const nextCount = selected.rider.activeOrdersCount + 1;
        await riderRepository.updateWorkload(selected.rider.id, {
          increment: 1,
          status: riderAvailabilityService.statusForWorkload(nextCount, maxOrders(selected.rider)),
          assignedAt,
        }, tx);

        const note = `${reassign ? 'Reassigned' : 'Assigned'} to ${selected.rider.user.fullName}; ${selected.distanceKm.toFixed(2)} km from store`;
        const changed = await assignmentRepository.updateOrderAssignment(
          order.id, order.status, order.riderId, selected.rider.id, assignedAt, tx
        );
        if (changed.count !== 1) throw new BusinessRuleError('Order assignment changed concurrently; retry the request', 'ASSIGNMENT_CONFLICT');

        await assignmentRepository.createOrderHistory({
          orderId: order.id,
          fromStatus: order.status,
          toStatus: ORDER_STATUS.RIDER_ASSIGNED,
          actorId,
          note,
        }, tx);
        await assignmentRepository.createAssignmentHistory({
          orderId: order.id,
          riderId: selected.rider.id,
          previousRiderId: previousRider?.id ?? null,
          changedById: actorId,
          distanceKm: Number(selected.distanceKm.toFixed(2)),
          note,
        }, tx);
        await logRepository.create({
          level: 'INFO', category: 'ASSIGNMENT', actorId,
          message: `Order ${order.id} ${reassign ? 'reassigned' : 'assigned'} to rider ${selected.rider.id}`,
          meta: { orderId: order.id, riderId: selected.rider.id, previousRiderId: previousRider?.id ?? null, distanceKm: Number(selected.distanceKm.toFixed(2)) },
        }, tx);

        return {
          order: await assignmentRepository.findAssignedOrder(order.id, tx),
          rider: selected.rider,
          previousRider,
          distanceKm: Number(selected.distanceKm.toFixed(2)),
        };
      });
    } catch (error) {
      await logRepository.create({ level: 'WARN', category: 'ASSIGNMENT_FAILURE', actorId,
        message: `Assignment failed for order ${orderId}: ${error.message}`, meta: { orderId, code: error.code || 'INTERNAL_ERROR', reassign } }).catch(() => {});
      throw error;
    }

    try {
      const notification = await notificationRepository.create({
        userId: assignment.rider.userId,
        title: reassign ? 'Delivery Reassigned' : 'New Delivery Assigned',
        message: `Order ${assignment.order.orderCode} assigned to you.`,
        type: 'ASSIGNMENT',
        metadata: { orderId, previousRiderId: assignment.previousRider?.id ?? null },
      });
      eventBus.emit(DOMAIN_EVENTS.NOTIFICATION_CREATED, notification);
    } catch {
      // Assignment is committed; a notification failure must not report the assignment as failed.
    }
    eventBus.emit(DOMAIN_EVENTS.ORDER_UPDATED, assignment.order);
    return { ...assignment.order, assignment: { riderId: assignment.rider.id, distanceKm: assignment.distanceKm } };
  },

  async getAssignment(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new NotFoundError('Order');
    return { order, history: await assignmentRepository.findAssignmentHistory(orderId) };
  },
};
