import { prisma } from '../config/database.js';

export const storeRepository = {
  findAll({ zone, isActive } = {}) {
    return prisma.store.findMany({
      where: {
        deletedAt: null,
        ...(zone ? { zone } : {}),
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findById(id) {
    return prisma.store.findFirst({
      where: { id, deletedAt: null },
    });
  },

  create(data) {
    return prisma.store.create({ data });
  },

  update(id, data) {
    return prisma.store.update({ where: { id }, data });
  },

  softDelete(id) {
    return prisma.store.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  },
};
