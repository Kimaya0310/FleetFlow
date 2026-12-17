import { prisma } from '../config/database.js';

export const userRepository = {
  findByEmail(email) {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { riderProfile: true },
    });
  },

  findById(id) {
    return prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
        riderProfile: true,
      },
    });
  },

  saveRefreshToken({ userId, tokenHash, expiresAt }) {
    return prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  },

  findValidRefreshToken(tokenHash) {
    return prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: { include: { riderProfile: true } } },
    });
  },

  revokeRefreshToken(tokenHash) {
    return prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
