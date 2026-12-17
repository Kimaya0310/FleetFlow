import { jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { userRepository } from '../../src/repositories/user.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';
import { authService } from '../../src/services/auth.service.js';
import { verifyAccessToken } from '../../src/helpers/jwt.js';

describe('Authentication service', () => {
  afterEach(() => jest.restoreAllMocks());

  test('issues access and refresh tokens with the user role and rider identity', async () => {
    const passwordHash = await bcrypt.hash('correct horse battery staple', 4);
    const user = {
      id: 'user-id', email: 'rider@example.test', fullName: 'Demo Rider', role: 'RIDER', isActive: true,
      passwordHash, riderProfile: { id: 'rider-id' },
    };
    jest.spyOn(userRepository, 'findByEmail').mockResolvedValue(user);
    jest.spyOn(userRepository, 'saveRefreshToken').mockResolvedValue({});
    jest.spyOn(logRepository, 'create').mockResolvedValue({});

    const result = await authService.login({ email: user.email, password: 'correct horse battery staple' });

    expect(result.user).toMatchObject({ id: 'user-id', role: 'RIDER', riderId: 'rider-id' });
    expect(verifyAccessToken(result.accessToken)).toMatchObject({ sub: 'user-id', role: 'RIDER', riderId: 'rider-id' });
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(userRepository.saveRefreshToken).toHaveBeenCalledWith(expect.objectContaining({ userId: user.id, tokenHash: expect.any(String) }));
  });

  test('rejects an incorrect password and records the failed attempt', async () => {
    const user = { id: 'user-id', email: 'admin@example.test', role: 'ADMIN', isActive: true, passwordHash: await bcrypt.hash('correct-password', 4) };
    jest.spyOn(userRepository, 'findByEmail').mockResolvedValue(user);
    const audit = jest.spyOn(logRepository, 'create').mockResolvedValue({});

    await expect(authService.login({ email: user.email, password: 'wrong-password' }))
      .rejects.toMatchObject({ code: 'AUTHENTICATION_ERROR', statusCode: 401 });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ category: 'AUTH', level: 'WARN' }));
  });
});
