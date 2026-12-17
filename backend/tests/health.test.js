import { jest } from '@jest/globals';
import request from 'supertest';

const mockQueryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);

jest.unstable_mockModule('../src/config/database.js', () => ({
  prisma: { $queryRaw: mockQueryRaw },
  connectDatabase: jest.fn(),
  disconnectDatabase: jest.fn(),
  checkDatabaseHealth: jest.fn(async () => {
    try {
      await mockQueryRaw();
      return { status: 'up' };
    } catch (error) {
      return { status: 'down', error: error.message };
    }
  }),
}));

const { default: app } = await import('../src/app.js');

describe('Health & System Endpoints', () => {
  beforeEach(() => {
    mockQueryRaw.mockResolvedValue([{ '?column?': 1 }]);
  });

  test('GET /live returns 200 and alive status', async () => {
    const res = await request(app).get('/live');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('alive');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  test('GET /version returns 200 and app version metadata', async () => {
    const res = await request(app).get('/version');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('fleetflow-backend');
  });

  test('GET /health returns 200 when database is up', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('healthy');
    expect(res.body.data.dependencies.database).toBe('up');
  });

  test('GET /ready returns 503 when database is down', async () => {
    mockQueryRaw.mockRejectedValueOnce(new Error('Connection refused'));
    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_READY');
  });

  test('Unknown route returns 404 with structured error', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('Protected routes still require authentication', async () => {
    const res = await request(app).get('/api/v1/orders');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
  });
});
