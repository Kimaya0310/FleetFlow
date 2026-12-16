import { statusService } from '../../src/services/status.service.js';
import { ORDER_STATUS } from '../../src/constants/index.js';

describe('Order Lifecycle State Machine', () => {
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
});
