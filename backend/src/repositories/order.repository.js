import { prisma } from '../config/database.js';
import { ORDER_STATUS } from '../constants/index.js';

export const orderRepository = {
  transaction(callback) {
    return prisma.$transaction(callback);
  },

  findAll({ status, storeId, riderId, fromDate, toDate, search, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = {}) {
    const where = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(storeId ? { storeId } : {}),
      ...(riderId ? { riderId } : {}),
      ...(fromDate || toDate ? { createdAt: { ...(fromDate ? { gte: new Date(fromDate) } : {}), ...(toDate ? { lte: new Date(toDate) } : {}) } } : {}),
      ...(search ? { OR: [
        { orderCode: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search } },
        { deliveryAddress: { contains: search, mode: 'insensitive' } },
      ] } : {}),
    };
    return Promise.all([
      prisma.order.findMany({
        where,
        include: {
          store: { select: { id: true, name: true, category: true, latitude: true, longitude: true } },
          rider: { include: { user: { select: { fullName: true } } } },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
  },

  findById(id, client = prisma) {
    return client.order.findFirst({
      where: { id, deletedAt: null },
      include: {
        store: true,
        rider: { include: { user: { select: { fullName: true, email: true } } } },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });
  },

  findHistory(id) {
    return prisma.orderHistory.findMany({ where: { orderId: id }, orderBy: { createdAt: 'asc' } });
  },

  create(data, client = prisma) {
    return client.order.create({
      data: {
        ...data,
        history: {
          create: {
            fromStatus: null,
            toStatus: ORDER_STATUS.PLACED,
            note: 'Order placed by operations',
          },
        },
      },
      include: { store: true, history: true },
    });
  },

  update(id, data, client = prisma) {
    return client.order.update({
      where: { id },
      data,
      include: { store: true, rider: { include: { user: { select: { fullName: true } } } }, history: { orderBy: { createdAt: 'asc' } } },
    });
  },

  softDelete(id, client = prisma) {
    return client.order.update({ where: { id }, data: { deletedAt: new Date() } });
  },

  updateStatus(id, { status, timestampPatch, fromStatus, actorId, note }, client = prisma) {
    return client.order.updateMany({
      where: { id, status: fromStatus, deletedAt: null },
      data: {
        status,
        ...timestampPatch,
      },
    });
  },

  createHistory({ orderId, fromStatus, toStatus, actorId, note }, client = prisma) {
    return client.orderHistory.create({ data: { orderId, fromStatus, toStatus, changedById: actorId, note } });
  },

  releaseRiderCapacity(riderId, client = prisma) {
    return client.rider.update({
      where: { id: riderId },
      data: { activeOrdersCount: { decrement: 1 }, deliveriesToday: { increment: 1 }, status: 'ONLINE' },
    });
  },

  findActiveTransitOrders() {
    return prisma.order.findMany({
      where: {
        deletedAt: null,
        status: { in: [ORDER_STATUS.RIDER_ASSIGNED, ORDER_STATUS.PICKED_UP] },
        riderId: { not: null },
      },
      include: {
        store: true,
        rider: { include: { user: { select: { fullName: true } } } },
      },
    });
  },

  findStalePlacedOrders(cutoffDate) {
    return prisma.order.findMany({
      where: {
        deletedAt: null,
        status: ORDER_STATUS.PLACED,
        createdAt: { lt: cutoffDate },
      },
    });
  },

  async countByStatus() {
    const grouped = await prisma.order.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    });
    return grouped.reduce((acc, row) => {
      acc[row.status] = row._count._all;
      return acc;
    }, {});
  },

  async aggregateRevenue() {
    const result = await prisma.order.aggregate({
      where: { deletedAt: null, status: { not: ORDER_STATUS.CANCELLED } },
      _sum: { amount: true },
      _count: { _all: true },
    });
    return {
      totalRevenue: Number(result._sum.amount || 0),
      totalOrders: result._count._all,
    };
  },
};
