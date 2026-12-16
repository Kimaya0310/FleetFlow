import { prisma } from '../config/prisma.js';
import { ORDER_STATUS } from '../constants/index.js';

export const orderRepository = {
  findAll({ status, storeId, riderId, page = 1, limit = 20 } = {}) {
    const where = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(storeId ? { storeId } : {}),
      ...(riderId ? { riderId } : {}),
    };
    return Promise.all([
      prisma.order.findMany({
        where,
        include: {
          store: { select: { id: true, name: true, category: true, latitude: true, longitude: true } },
          rider: { include: { user: { select: { fullName: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
  },

  findById(id) {
    return prisma.order.findFirst({
      where: { id, deletedAt: null },
      include: {
        store: true,
        rider: { include: { user: { select: { fullName: true, email: true } } } },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });
  },

  create(data) {
    return prisma.order.create({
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
