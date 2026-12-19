import { jest } from '@jest/globals';
import { prisma } from '../../src/config/database.js';
import { riderRepository } from '../../src/repositories/rider.repository.js';
import { assignmentRepository } from '../../src/repositories/assignment.repository.js';

describe('Rider and assignment repositories', () => {
  afterEach(() => jest.restoreAllMocks());

  test('applies rider search, status, vehicle, sort, and pagination in Prisma', async () => {
    const findMany = jest.spyOn(prisma.rider, 'findMany').mockResolvedValue([]);
    jest.spyOn(prisma.rider, 'count').mockResolvedValue(0);
    await riderRepository.findAll({ status: 'AVAILABLE', vehicleType: 'MOTORCYCLE', search: 'Rider', page: 3, limit: 5, sortBy: 'updatedAt', sortOrder: 'asc' });
    const query = findMany.mock.calls[0][0];
    expect(query.where).toMatchObject({ deletedAt: null, status: 'AVAILABLE', vehicleType: 'MOTORCYCLE' });
    expect(query.where.OR).toHaveLength(3);
    expect(query.where.OR[2].user.is.OR).toHaveLength(2);
    expect(query.skip).toBe(10);
    expect(query.orderBy).toEqual({ updatedAt: 'asc' });
  });

  test('guards assignment update by expected order and rider state', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 0 });
    const client = { order: { updateMany } };
    await assignmentRepository.updateOrderAssignment('order', 'ACCEPTED', null, 'rider', new Date(), client);
    expect(updateMany.mock.calls[0][0].where).toMatchObject({ id: 'order', status: 'ACCEPTED', riderId: null, deletedAt: null });
  });

  test('retries assignment transactions after a PostgreSQL serialization conflict', async () => {
    const transaction = jest.spyOn(prisma, '$transaction')
      .mockRejectedValueOnce(Object.assign(new Error('serialization failure'), { code: 'P2034' }))
      .mockRejectedValueOnce(Object.assign(new Error('serialization failure'), { code: 'P2034' }))
      .mockResolvedValueOnce({ assigned: true });

    await expect(assignmentRepository.transaction(async () => ({ assigned: true })))
      .resolves.toEqual({ assigned: true });
    expect(transaction).toHaveBeenCalledTimes(3);
  });
});
