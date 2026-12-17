import { jest } from '@jest/globals';
import { riderService } from '../../src/services/rider.service.js';
import { riderController } from '../../src/controllers/rider.controller.js';

describe('Rider controller', () => {
  afterEach(() => jest.restoreAllMocks());

  test('passes validated rider data and authenticated actor to service', async () => {
    const rider = { id: 'rider-id' };
    const service = jest.spyOn(riderService, 'createRider').mockResolvedValue(rider);
    const req = { body: { email: 'rider@example.com' }, user: { id: 'admin-id' } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await new Promise((resolve, reject) => {
      res.json = jest.fn((payload) => { resolve(payload); return res; });
      riderController.create(req, res, reject);
    });
    expect(service).toHaveBeenCalledWith(req.body, 'admin-id');
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json.mock.calls[0][0]).toMatchObject({ success: true, data: rider });
  });
});
