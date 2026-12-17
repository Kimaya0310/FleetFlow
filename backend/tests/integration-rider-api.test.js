import request from 'supertest';
import app from '../src/app.js';
import { signAccessToken } from '../src/helpers/jwt.js';

describe('Rider API integration', () => {
  test('rejects missing authentication and invalid filters before persistence', async () => {
    const unauthorized = await request(app).get('/api/v1/riders');
    expect(unauthorized.status).toBe(401);

    const token = signAccessToken({ sub: 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234', role: 'ADMIN' });
    const invalid = await request(app).get('/api/v1/riders?limit=0').set('Authorization', `Bearer ${token}`);
    expect(invalid.status).toBe(422);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
  });
});
