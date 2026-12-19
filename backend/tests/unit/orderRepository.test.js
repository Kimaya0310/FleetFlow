import { jest } from '@jest/globals';
import { prisma } from '../../src/config/database.js';
import { orderRepository } from '../../src/repositories/order.repository.js';

describe('Order repository', () => {
  afterEach(() => jest.restoreAllMocks());

  test('selects unassigned accepted orders oldest first for dispatch retry', async () => {
    const findMany = jest.spyOn(prisma.order, 'findMany').mockResolvedValue([{ id: 'order-1' }]);

    await expect(orderRepository.findPendingAssignments()).resolves.toEqual([{ id: 'order-1' }]);
    expect(findMany).toHaveBeenCalledWith({
      where: { deletedAt: null, status: 'ACCEPTED', riderId: null },
      orderBy: [{ acceptedAt: 'asc' }, { createdAt: 'asc' }],
      select: { id: true },
      take: 100,
    });
  });

  test('builds filter, search, ordering, and pagination query', async () => {
    const findMany = jest.spyOn(prisma.order, 'findMany').mockResolvedValue([]);
    const count = jest.spyOn(prisma.order, 'count').mockResolvedValue(0);
    await orderRepository.findAll({ status: 'PLACED', storeId: 'store-id', riderId: 'rider-id',
      fromDate: '2026-01-01T00:00:00.000Z', toDate: '2026-01-02T00:00:00.000Z',
      search: 'ORD-1', page: 2, limit: 10, sortBy: 'amount', sortOrder: 'asc' });

    const query = findMany.mock.calls[0][0];
    expect(query.where).toMatchObject({ deletedAt: null, status: 'PLACED', storeId: 'store-id', riderId: 'rider-id' });
    expect(query.where.OR).toHaveLength(4);
    expect(query.where.createdAt.gte).toBeInstanceOf(Date);
    expect(query.orderBy).toEqual({ amount: 'asc' });
    expect(query.skip).toBe(10);
    expect(query.take).toBe(10);
    expect(count).toHaveBeenCalledWith({ where: query.where });
  });

  test('aggregates delivery metrics in PostgreSQL instead of loading delivered rows into Node', async () => {
    const metrics = { averageDeliveryMinutes: 22.25, averageDistanceKm: 4.375 };
    const query = jest.spyOn(prisma, '$queryRaw').mockResolvedValue([metrics]);

    await expect(orderRepository.getDeliveryMetrics()).resolves.toEqual(metrics);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
