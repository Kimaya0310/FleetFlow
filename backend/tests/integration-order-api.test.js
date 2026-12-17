import request from 'supertest';
import app from '../src/app.js';
import { signAccessToken } from '../src/helpers/jwt.js';

describe('Order API integration', () => {
  test('rejects an invalid order filter before reaching persistence', async () => {
    const token = signAccessToken({ sub: 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234', role: 'ADMIN' });
    const response = await request(app)
      .get('/api/v1/orders?status=UNKNOWN')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
