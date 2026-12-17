import request from 'supertest';
import { jest } from '@jest/globals';
import app from '../src/app.js';
import { signAccessToken } from '../src/helpers/jwt.js';
import { orderService } from '../src/services/order.service.js';

describe('Order API integration', () => {
  afterEach(() => jest.restoreAllMocks());

  test('rejects an invalid order filter before reaching persistence', async () => {
    const token = signAccessToken({ sub: 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234', role: 'ADMIN' });
    const response = await request(app)
      .get('/api/v1/orders?status=UNKNOWN')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('enforces role permissions and rejects malformed bearer tokens', async () => {
    const riderToken = signAccessToken({ sub: 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234', role: 'RIDER', riderId: 'rider-id' });
    const forbidden = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${riderToken}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('AUTHORIZATION_ERROR');

    const malformed = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', 'Bearer not-a-jwt');
    expect(malformed.status).toBe(401);
    expect(malformed.body.error.code).toBe('AUTHENTICATION_ERROR');
  });

  test('uses signed JWT claims to authorize an admin order request', async () => {
    const adminToken = signAccessToken({ sub: 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234', role: 'ADMIN' });
    const response = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('creates a validated order through the authenticated API contract', async () => {
    const actorId = 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234';
    const token = signAccessToken({ sub: actorId, role: 'ADMIN' });
    const payload = {
      storeId: '888cbd12-581e-4652-8c11-6eb7553e2f4e',
      customerName: 'Demo Customer', customerPhone: '+15551234567',
      deliveryAddress: '123 Market Street', deliveryLatitude: 37.7,
      deliveryLongitude: -122.4, amount: 24.5, itemCount: 2,
    };
    const create = jest.spyOn(orderService, 'createOrder').mockResolvedValue({ id: 'order-id', status: 'PLACED' });

    const response = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'demo-request-0001')
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ id: 'order-id', status: 'PLACED' });
    expect(create).toHaveBeenCalledWith(payload, actorId, 'demo-request-0001');
  });
});
