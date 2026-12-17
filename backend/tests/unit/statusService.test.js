import { statusService } from '../../src/services/status.service.js';
import { ORDER_STATUS } from '../../src/constants/index.js';
import { jest } from '@jest/globals';
import { orderRepository } from '../../src/repositories/order.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';
import { eventBus } from '../../src/events/eventBus.js';

describe('Order Lifecycle State Machine', () => {
  afterEach(() => jest.restoreAllMocks());
  test('allows valid forward transition PLACED -> ACCEPTED', () => {
    expect(() =>
      statusService.validateTransition(ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED)
    ).not.toThrow();
  });

  test('blocks skipping status PLACED -> DELIVERED', () => {
    expect(() =>
      statusService.validateTransition(ORDER_STATUS.PLACED, ORDER_STATUS.DELIVERED)
    ).toThrow('Invalid order status transition');
  });

  test('blocks backwards transition PICKED_UP -> ACCEPTED', () => {
    expect(() =>
      statusService.validateTransition(ORDER_STATUS.PICKED_UP, ORDER_STATUS.ACCEPTED)
    ).toThrow('Invalid order status transition');
  });

  test('blocks cancellation after RIDER_ASSIGNED', () => {
    expect(() =>
      statusService.validateTransition(ORDER_STATUS.RIDER_ASSIGNED, ORDER_STATUS.CANCELLED)
    ).toThrow('Invalid order status transition');
  });

  test('does not record a second acceptance when a concurrent request wins the state update', async () => {
    const tx = {};
    jest.spyOn(orderRepository, 'transaction').mockImplementation((callback) => callback(tx));
    jest.spyOn(orderRepository, 'findById').mockResolvedValue({ id: 'order-1', status: 'PLACED', riderId: null });
    jest.spyOn(orderRepository, 'updateStatus').mockResolvedValue({ count: 0 });
    const history = jest.spyOn(orderRepository, 'createHistory');
    const audit = jest.spyOn(logRepository, 'create');
    const emit = jest.spyOn(eventBus, 'emit');

    await expect(statusService.transitionOrderStatus({ orderId: 'order-1', toStatus: ORDER_STATUS.ACCEPTED }))
      .rejects.toMatchObject({ code: 'ORDER_STATE_CHANGED' });
    expect(history).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });
});
