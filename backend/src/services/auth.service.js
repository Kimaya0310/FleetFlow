import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/user.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { AuthenticationError } from '../utils/AppError.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from '../helpers/jwt.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export const authService = {
  async login({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) {
      throw new AuthenticationError('Invalid email or password');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      await logRepository.create({
        level: 'WARN',
        category: 'AUTH',
        message: `Failed login attempt for ${email}`,
      });
      throw new AuthenticationError('Invalid email or password');
    }

    const tokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      riderId: user.riderProfile?.id || null,
    };

    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken({ sub: user.id });

    await userRepository.saveRefreshToken({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + env.refreshTokenTtlMs),
    });

    await logRepository.create({
      level: 'AUDIT',
      category: 'AUTH',
      actorId: user.id,
      message: `User ${user.email} (${user.role}) logged in`,
    });
    logger.info('User login recorded', { userId: user.id, category: 'AUDIT' });

    logger.info('User authenticated', { userId: user.id, role: user.role, category: 'AUTH' });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        riderId: user.riderProfile?.id || null,
      },
      accessToken,
      refreshToken,
    };
  },

  async refresh(refreshToken) {
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await userRepository.findValidRefreshToken(tokenHash);
    if (!stored || stored.userId !== decoded.sub) {
      throw new AuthenticationError('Refresh token has been revoked');
    }

    const accessToken = signAccessToken({
      sub: stored.user.id,
      email: stored.user.email,
      role: stored.user.role,
      riderId: stored.user.riderProfile?.id || null,
    });

    return { accessToken };
  },

  async logout(refreshToken, actorId) {
    if (refreshToken) {
      await userRepository.revokeRefreshToken(hashToken(refreshToken));
    }
    if (actorId) {
      await logRepository.create({
        level: 'AUDIT',
        category: 'AUTH',
        actorId,
        message: 'User logged out',
      });
      logger.info('User logout recorded', { userId: actorId, category: 'AUDIT' });
    }
  },
};
