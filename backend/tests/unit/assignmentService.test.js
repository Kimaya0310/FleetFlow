import { jest } from '@jest/globals';
import { assignmentRepository } from '../../src/repositories/assignment.repository.js';
import { assignmentService } from '../../src/services/assignment.service.js';
import { riderAvailabilityService } from '../../src/services/rider-availability.service.js';
import { riderRepository } from '../../src/repositories/rider.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';
import { orderRepository } from '../../src/repositories/order.repository.js';

describe('Rider availability and assignment', () => {
  afterEach(() => jest.restoreAllMocks());

  test('keeps pending orders when no rider is available', async () => {
    jest.spyOn(orderRepository, 'findPendingAssignments').mockResolvedValue([{ id: 'order-1' }]);
    jest.spyOn(riderRepository, 'findAvailableForAssignment').mockResolvedValue([]);
    const assign = jest.spyOn(assignmentService, 'assignNearestRider');

    await expect(assignmentService.assignPendingOrders()).resolves.toBe(0);
    expect(assign).not.toHaveBeenCalled();
  });

  test('retries pending orders and skips orders changed concurrently', async () => {
    jest.spyOn(orderRepository, 'findPendingAssignments').mockResolvedValue([{ id: 'order-1' }, { id: 'order-2' }]);
    jest.spyOn(riderRepository, 'findAvailableForAssignment').mockResolvedValue([
      { id: 'rider-1', status: 'ONLINE', activeOrdersCount: 0, maximumActiveOrders: 2 },
    ]);
    const assign = jest.spyOn(assignmentService, 'assignNearestRider')
      .mockRejectedValueOnce(Object.assign(new Error('changed'), { code: 'ASSIGNMENT_NOT_ALLOWED' }))
      .mockResolvedValueOnce({});

    await expect(assignmentService.assignPendingOrders()).resolves.toBe(1);
    expect(assign.mock.calls).toEqual([['order-1'], ['order-2']]);
  });

  test('rejects invalid status transitions and workload states', () => {
    expect(() => riderAvailabilityService.validateStatusTransition('OFFLINE', 'BUSY')).toThrow('Invalid rider status transition');
    expect(() => riderAvailabilityService.validateWorkloadStatus({ activeOrdersCount: 0, maximumActiveOrders: 2 }, 'ON_DELIVERY')).toThrow('requires at least one active order');
    expect(riderAvailabilityService.isEligible({ status: 'AVAILABLE', activeOrdersCount: 1, maximumActiveOrders: 2, user: { isActive: true } })).toBe(true);
    expect(riderAvailabilityService.isEligible({ status: 'BUSY', activeOrdersCount: 1, maximumActiveOrders: 2, user: { isActive: true } })).toBe(false);
    expect(riderAvailabilityService.isEligible({ status: 'AVAILABLE', activeOrdersCount: 2, maximumActiveOrders: 20, user: { isActive: true } })).toBe(false);
    expect(riderAvailabilityService.maximumCapacity({ maximumActiveOrders: 20 })).toBe(2);
  });

  test('breaks equal distance ties by workload, idle age, and UUID', () => {
    const candidates = [
      { id: 'b', latitude: 0, longitude: 0, activeOrdersCount: 1, maximumActiveOrders: 2, lastAssignedAt: '2026-12-16T00:00:00.000Z' },
      { id: 'c', latitude: 0, longitude: 0, activeOrdersCount: 1, maximumActiveOrders: 2, lastAssignedAt: null },
      { id: 'a', latitude: 0, longitude: 0, activeOrdersCount: 1, maximumActiveOrders: 2, lastAssignedAt: null },
      { id: 'z', latitude: 0.01, longitude: 0, activeOrdersCount: 0, maximumActiveOrders: 2, lastAssignedAt: null },
    ];
    expect(assignmentService.rankCandidates(candidates, { latitude: 0, longitude: 0 }).map(({ rider }) => rider.id)).toEqual(['a', 'c', 'b', 'z']);
  });

  test('rejects when the guarded assignment update detects a concurrent change', async () => {
    const tx = {};
    const rider = { id: 'rider-id', userId: 'user-id', status: 'ONLINE', activeOrdersCount: 0, maximumActiveOrders: 2, latitude: 0, longitude: 0, user: { fullName: 'Rider', isActive: true } };
    jest.spyOn(assignmentRepository, 'transaction').mockImplementation((callback) => callback(tx));
    jest.spyOn(assignmentRepository, 'lockOrder').mockResolvedValue([]);
    jest.spyOn(assignmentRepository, 'findOrder').mockResolvedValue({ id: 'order-id', status: 'ACCEPTED', riderId: null, store: { latitude: 0, longitude: 0 } });
    jest.spyOn(riderRepository, 'findAvailableForAssignment').mockResolvedValue([rider]);
    jest.spyOn(riderRepository, 'lockById').mockResolvedValue([]);
    jest.spyOn(riderRepository, 'findById').mockResolvedValue(rider);
    const workload = jest.spyOn(riderRepository, 'updateWorkload').mockResolvedValue({});
    jest.spyOn(assignmentRepository, 'updateOrderAssignment').mockResolvedValue({ count: 0 });
    const history = jest.spyOn(assignmentRepository, 'createAssignmentHistory');
    jest.spyOn(logRepository, 'create').mockResolvedValue({});

    await expect(assignmentService.assignNearestRider('order-id', 'admin-id'))
      .rejects.toMatchObject({ code: 'ASSIGNMENT_CONFLICT' });
    expect(workload).toHaveBeenCalledTimes(1);
    expect(history).not.toHaveBeenCalled();
  });
});
