import { prisma } from '../config/database.js';
import { MAX_ACTIVE_ORDERS_PER_RIDER, RIDER_STATUS } from '../constants/index.js';

const riderInclude = {
  user: { select: { id: true, fullName: true, email: true, isActive: true } },
};

export const riderRepository = {
  transaction(callback) {
    return prisma.$transaction(callback);
  },

  findAll({ status, vehicleType, search, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = {}) {
    const where = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(vehicleType ? { vehicleType } : {}),
      ...(search ? { OR: [
        { phone: { contains: search } },
        { vehicleNumber: { contains: search, mode: 'insensitive' } },
        { user: { is: { OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ] } } },
      ] } : {}),
    };
    return Promise.all([
      prisma.rider.findMany({
        where,
        include: {
          ...riderInclude,
          orders: {
            where: { deletedAt: null, status: { in: ['RIDER_ASSIGNED', 'PICKED_UP'] } },
            include: { store: true },
            orderBy: { assignedAt: 'asc' },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.rider.count({ where }),
    ]);
  },

  countByStatus() {
    return prisma.rider.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    }).then((rows) => rows.reduce((counts, row) => {
      counts[row.status] = row._count._all;
      return counts;
    }, {}));
  },

  findForAnalytics() {
    return prisma.rider.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        deliveriesToday: true,
        user: { select: { fullName: true } },
      },
    });
  },

  findById(id, client = prisma) {
    return client.rider.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...riderInclude,
        orders: {
          where: { deletedAt: null, status: { in: ['RIDER_ASSIGNED', 'PICKED_UP'] } },
          include: { store: true },
          orderBy: { assignedAt: 'desc' },
        },
      },
    });
  },

  create({ email, passwordHash, fullName, phone, vehicleType, vehicleNumber, profileImage, maximumActiveOrders }, client = prisma) {
    return client.user.create({
      data: {
        email, passwordHash, fullName, role: 'RIDER',
        riderProfile: { create: { phone, vehicleType, vehicleNumber, profileImage, maximumActiveOrders, status: RIDER_STATUS.OFFLINE } },
      },
      select: { id: true, email: true, fullName: true, role: true, isActive: true, riderProfile: true },
    });
  },

  updateProfile(id, { user: userData = {}, rider: riderData = {} }, client = prisma) {
    return client.rider.update({
      where: { id },
      data: {
        ...riderData,
        ...(Object.keys(userData).length ? { user: { update: userData } } : {}),
      },
      include: riderInclude,
    });
  },

  setStatus(id, status, client = prisma) {
    return client.rider.update({ where: { id }, data: { status, user: { update: { isActive: status !== RIDER_STATUS.INACTIVE } } }, include: riderInclude });
  },

  activate(id, client = prisma) {
    return client.rider.update({ where: { id }, data: { status: RIDER_STATUS.OFFLINE, user: { update: { isActive: true } } }, include: riderInclude });
  },

  deactivate(id, client = prisma) {
    return client.rider.update({ where: { id }, data: { status: RIDER_STATUS.INACTIVE, user: { update: { isActive: false } } }, include: riderInclude });
  },

  softDelete(id, client = prisma) {
    return client.rider.update({ where: { id }, data: { deletedAt: new Date(), status: RIDER_STATUS.INACTIVE, user: { update: { isActive: false } } }, include: riderInclude });
  },

  updateLocation(id, { latitude, longitude, speedKmh, heading, timestamp }, client = prisma) {
    return client.rider.update({
      where: { id },
      data: {
        latitude, longitude,
        ...(typeof speedKmh === 'number' ? { speedKmh } : {}),
        ...(typeof heading === 'number' ? { heading } : {}),
        lastLocationAt: timestamp ? new Date(timestamp) : new Date(),
      },
      include: riderInclude,
    });
  },

  findDashboardData(id, startOfDay, client = prisma) {
    return client.rider.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...riderInclude,
        orders: {
          where: { deletedAt: null, status: { in: ['RIDER_ASSIGNED', 'PICKED_UP'] } },
          include: { store: true },
          orderBy: { assignedAt: 'desc' },
        },
        _count: { select: { orders: { where: { deletedAt: null, status: 'DELIVERED', deliveredAt: { gte: startOfDay } } } } },
      },
    });
  },

  findDeliveryHistory(riderId, { page = 1, limit = 20 } = {}) {
    const where = { riderId, deletedAt: null, status: 'DELIVERED' };
    return Promise.all([
      prisma.order.findMany({ where, include: { store: true }, orderBy: { deliveredAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.order.count({ where }),
    ]);
  },

  findAvailableForAssignment(client = prisma) {
    return client.rider.findMany({
      where: {
        deletedAt: null,
        status: { in: [RIDER_STATUS.ONLINE, RIDER_STATUS.AVAILABLE] },
        activeOrdersCount: { lt: MAX_ACTIVE_ORDERS_PER_RIDER },
        user: { is: { isActive: true, deletedAt: null } },
      },
      include: { user: { select: { fullName: true, isActive: true } } },
    });
  },

  lockById(id, client = prisma) {
    return client.$queryRaw`SELECT id FROM riders WHERE id = ${id}::uuid FOR UPDATE`;
  },

  updateWorkload(id, { increment = 0, decrement = 0, status, assignedAt }, client = prisma) {
    return client.rider.update({
      where: { id },
      data: {
        ...(increment ? { activeOrdersCount: { increment } } : {}),
        ...(decrement ? { activeOrdersCount: { decrement } } : {}),
        ...(status ? { status } : {}),
        ...(assignedAt ? { lastAssignedAt: assignedAt } : {}),
      },
    });
  },
};
