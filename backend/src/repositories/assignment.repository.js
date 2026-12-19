import { prisma } from '../config/database.js';
import { ORDER_STATUS } from '../constants/index.js';

export const assignmentRepository = {
  async transaction(callback) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await prisma.$transaction(callback, {
          isolationLevel: 'Serializable',
          maxWait: 5000,
          timeout: 10000,
        });
      } catch (error) {
        const isConflict = error.code === 'P2034'
          || error.meta?.code === '40001'
          || error.message?.includes('could not serialize access');
        if (!isConflict || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
      }
    }
    throw new Error('Assignment transaction retry exhausted');
  },

  lockOrder(orderId, client = prisma) {
    return client.$queryRaw`SELECT id FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
  },

  findOrder(orderId, client = prisma) {
    return client.order.findFirst({ where: { id: orderId, deletedAt: null }, include: { store: true } });
  },

  updateOrderAssignment(orderId, expectedStatus, expectedRiderId, riderId, assignedAt, client = prisma) {
    return client.order.updateMany({
      where: { id: orderId, status: expectedStatus, riderId: expectedRiderId, deletedAt: null },
      data: { riderId, status: ORDER_STATUS.RIDER_ASSIGNED, assignedAt },
    });
  },

  findAssignedOrder(orderId, client = prisma) {
    return client.order.findUnique({
      where: { id: orderId },
      include: { store: true, rider: { include: { user: { select: { fullName: true, email: true } } } } },
    });
  },

  createOrderHistory({ orderId, fromStatus, toStatus, actorId, note }, client = prisma) {
    return client.orderHistory.create({ data: { orderId, fromStatus, toStatus, changedById: actorId, note } });
  },

  createAssignmentHistory(data, client = prisma) {
    return client.orderAssignmentHistory.create({ data });
  },

  findAssignmentHistory(orderId) {
    return prisma.orderAssignmentHistory.findMany({
      where: { orderId },
      include: {
        rider: { include: { user: { select: { id: true, fullName: true, email: true } } } },
        previousRider: { include: { user: { select: { id: true, fullName: true, email: true } } } },
      },
      orderBy: { createdAt: 'asc' },
    });
  },
};
