import { prisma } from '../config/database.js';

export const logRepository = {
  create({ level = 'INFO', category, message, actorId = null, meta = null }, client = prisma) {
    return client.systemLog.create({
      data: { level, category, message, actorId, meta },
    });
  },

  findRecent({ category, level, limit = 100 } = {}) {
    return prisma.systemLog.findMany({
      where: {
        archived: false,
        ...(category ? { category } : {}),
        ...(level ? { level } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  archiveOlderThan(cutoffDate) {
    return prisma.systemLog.updateMany({
      where: {
        archived: false,
        createdAt: { lt: cutoffDate },
      },
      data: { archived: true },
    });
  },
};
