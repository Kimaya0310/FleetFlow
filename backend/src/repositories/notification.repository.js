import { prisma } from '../config/database.js';

export const notificationRepository = {
  create({ userId = null, title, message, type = 'INFO', metadata = null }) {
    return prisma.notification.create({
      data: { userId, title, message, type, metadata },
    });
  },

  findRecent(userId = null, limit = 30) {
    return prisma.notification.findMany({
      where: userId ? { OR: [{ userId }, { userId: null }] } : {},
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  markAllRead(userId) {
    return prisma.notification.updateMany({
      where: { OR: [{ userId }, { userId: null }], isRead: false },
      data: { isRead: true },
    });
  },
};
