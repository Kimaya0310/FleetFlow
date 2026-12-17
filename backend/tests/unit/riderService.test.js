import { jest } from '@jest/globals';
import { riderService } from '../../src/services/rider.service.js';
import { riderRepository } from '../../src/repositories/rider.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';

describe('Rider service', () => {
  afterEach(() => jest.restoreAllMocks());

  test('rejects going offline while active assignments remain', async () => {
    const rider = { id: 'rider-id', status: 'AVAILABLE', activeOrdersCount: 1, maximumActiveOrders: 2 };
    const actor = { id: 'admin-id', role: 'ADMIN' };
    jest.spyOn(riderService, 'getRider').mockResolvedValue(rider);
    jest.spyOn(riderRepository, 'transaction').mockImplementation((callback) => callback({}));
    jest.spyOn(riderRepository, 'lockById').mockResolvedValue([]);
    jest.spyOn(riderRepository, 'findById').mockResolvedValue(rider);
    const setStatus = jest.spyOn(riderRepository, 'setStatus');
    jest.spyOn(logRepository, 'create').mockResolvedValue({});

    await expect(riderService.changeStatus('rider-id', 'OFFLINE', actor))
      .rejects.toMatchObject({ code: 'RIDER_HAS_ACTIVE_ORDERS' });
    expect(setStatus).not.toHaveBeenCalled();
  });
});
