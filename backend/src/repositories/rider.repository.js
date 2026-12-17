import { prisma } from '../config/database.js';
import { MAX_ACTIVE_ORDERS_PER_RIDER, RIDER_STATUS } from '../constants/index.js';

export const riderRepository = {
  findAll({ status } = {}) {
    return prisma.rider.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, isActive: true } },
      },
      orderBy: { deliveriesToday: 'desc' },
    });
  },

  findById(id) {
    return prisma.rider.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        orders: {
          where: { deletedAt: null, status: { in: ['RIDER_ASSIGNED', 'PICKED_UP'] } },
          include: { store: true },
        },
      },
    });
  },

  findAvailableForAssignment() {
    return prisma.rider.findMany({
      where: {
        deletedAt: null,
        status: { not: RIDER_STATUS.OFFLINE },
        activeOrdersCount: { lt: MAX_ACTIVE_ORDERS_PER_RIDER },
      },
      include: { user: { select: { fullName: true } } },
    });
  },

  updateLocation(id, { latitude, longitude, speedKmh, status }) {
    return prisma.rider.update({
      where: { id },
      data: {
        latitude,
        longitude,
        ...(typeof speedKmh === 'number' ? { speedKmh } : {}),
        ...(status ? { status } : {}),
        lastLocationAt: new Date(),
      },
    });
  },
};
