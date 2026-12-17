import { jest } from '@jest/globals';
import { orderRepository } from '../../src/repositories/order.repository.js';
import { storeRepository } from '../../src/repositories/store.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';
import { eventBus, DOMAIN_EVENTS } from '../../src/events/eventBus.js';
import { orderService } from '../../src/services/order.service.js';

describe('Order service', () => {
  afterEach(() => jest.restoreAllMocks());

  test('creates an order with initial history and audit inside one transaction', async () => {
    const store = { id: 'store-id', name: 'Market', latitude: 37.7, longitude: -122.4, isActive: true };
    const created = { id: 'order-id', orderCode: 'ORD-1', status: 'PLACED' };
    jest.spyOn(storeRepository, 'findById').mockResolvedValue(store);
    jest.spyOn(orderRepository, 'transaction').mockImplementation((callback) => callback({ tx: true }));
    const create = jest.spyOn(orderRepository, 'create').mockResolvedValue(created);
    const audit = jest.spyOn(logRepository, 'create').mockResolvedValue({});
    jest.spyOn(eventBus, 'emit').mockImplementation(() => true);

    const result = await orderService.createOrder({
      storeId: store.id, customerName: 'Customer', customerPhone: '5551234567',
      deliveryAddress: '123 Market Street', deliveryLatitude: 37.8,
      deliveryLongitude: -122.5, amount: 20, itemCount: 1,
    }, 'actor-id');

    expect(result).toBe(created);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      storeId: store.id, orderCode: expect.stringMatching(/^ORD-/), distanceKm: expect.any(Number),
      estimatedMinutes: expect.any(Number),
    }), { tx: true }, 'actor-id');
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ category: 'ORDER', actorId: 'actor-id' }), { tx: true });
    expect(eventBus.emit).toHaveBeenCalledWith(DOMAIN_EVENTS.ORDER_UPDATED, created);
  });

  test('replays an identical idempotent create and rejects a reused key with different data', () => {
    const existing = { storeId: 'store-id', customerName: 'Customer', customerPhone: '5551234567',
      deliveryAddress: '123 Market Street', deliveryLatitude: 37.8, deliveryLongitude: -122.5,
      amount: 20, itemCount: 1 };
    expect(orderService.resolveDuplicateRequest(existing, { ...existing })).toBe(existing);
    expect(() => orderService.resolveDuplicateRequest(existing, { ...existing, amount: 21 }))
      .toThrow('Idempotency key was already used with a different order payload');
  });
});
