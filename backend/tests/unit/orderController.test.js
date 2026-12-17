import { jest } from '@jest/globals';
import { orderService } from '../../src/services/order.service.js';
import { orderController } from '../../src/controllers/order.controller.js';

describe('Order controller', () => {
  afterEach(() => jest.restoreAllMocks());

  test('forwards the authenticated actor and returns the standard created response', async () => {
    const order = { id: 'order-id' };
    const service = jest.spyOn(orderService, 'createOrder').mockResolvedValue(order);
    const req = { body: { amount: 20 }, user: { id: 'actor-id' }, get: jest.fn(() => undefined) };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn((payload) => payload) };

    await new Promise((resolve, reject) => {
      res.json = jest.fn((payload) => { resolve(payload); return res; });
      orderController.create(req, res, reject);
    });

    expect(service).toHaveBeenCalledWith(req.body, 'actor-id', null);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json.mock.calls[0][0]).toMatchObject({ success: true, data: order });
  });
});
