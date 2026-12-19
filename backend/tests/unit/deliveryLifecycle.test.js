import { jest } from '@jest/globals';
import cron from 'node-cron';
import { orderRepository } from '../../src/repositories/order.repository.js';
import { riderRepository } from '../../src/repositories/rider.repository.js';
import { storeRepository } from '../../src/repositories/store.repository.js';
import { logRepository } from '../../src/repositories/log.repository.js';
import { notificationService } from '../../src/services/notification.service.js';
import { statusService } from '../../src/services/status.service.js';
import { movementService } from '../../src/services/movement.service.js';
import { autoCancelService } from '../../src/services/autoCancel.service.js';
import { analyticsService } from '../../src/services/analytics.service.js';
import { mapService } from '../../src/services/map.service.js';
import { riderAvailabilityService } from '../../src/services/rider-availability.service.js';
import { eventBus } from '../../src/events/eventBus.js';

describe('Delivery lifecycle services', () => {
  afterEach(() => jest.restoreAllMocks());

  test('movement advances a rider and transitions to pickup when the store is reached', async () => {
    const order = {
      id: 'order-1', status: 'RIDER_ASSIGNED', deliveryLatitude: 10, deliveryLongitude: 10,
      store: { name: 'Store', latitude: 10, longitude: 10 },
      rider: { id: 'rider-1', latitude: 10, longitude: 10, heading: 90 },
    };
    jest.spyOn(orderRepository, 'findActiveTransitOrders').mockResolvedValue([order]);
    const locationUpdate = jest.spyOn(riderRepository, 'updateLocation').mockResolvedValue({});
    const transition = jest.spyOn(statusService, 'transitionOrderStatus').mockResolvedValue({});
    jest.spyOn(eventBus, 'emit').mockReturnValue(true);

    await movementService.stepActiveDeliveries();

    expect(locationUpdate).toHaveBeenCalledWith('rider-1', expect.objectContaining({ latitude: 10, longitude: 10, speedKmh: 0 }));
    expect(transition).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'order-1', toStatus: 'PICKED_UP' }));
  });

  test('a rider is moved at most once per scheduler step even with multiple active orders', async () => {
    const rider = { id: 'rider-1', latitude: 0, longitude: 0, heading: null };
    jest.spyOn(orderRepository, 'findActiveTransitOrders').mockResolvedValue([
      { id: 'order-1', status: 'RIDER_ASSIGNED', store: { latitude: 1, longitude: 1 }, rider },
      { id: 'order-2', status: 'PICKED_UP', deliveryLatitude: 2, deliveryLongitude: 2, store: { latitude: 1, longitude: 1 }, rider },
    ]);
    const update = jest.spyOn(riderRepository, 'updateLocation').mockResolvedValue({});
    jest.spyOn(eventBus, 'emit').mockReturnValue(true);
    jest.spyOn(statusService, 'transitionOrderStatus').mockResolvedValue({});

    await movementService.stepActiveDeliveries();

    expect(update).toHaveBeenCalledTimes(1);
  });

  test('auto-cancel skips an order accepted after the stale-order scan', async () => {
    jest.spyOn(orderRepository, 'findStalePlacedOrders').mockResolvedValue([{ id: 'stale-order', orderCode: 'ORD-1' }]);
    jest.spyOn(statusService, 'transitionOrderStatus').mockRejectedValue(Object.assign(new Error('changed'), { code: 'ORDER_STATE_CHANGED' }));
    const notify = jest.spyOn(notificationService, 'notify');

    await expect(autoCancelService.cancelExpiredPlacedOrders()).resolves.toBe(0);
    expect(notify).not.toHaveBeenCalled();
  });

  test('auto-cancel does not cancel an order accepted before the transition re-read', async () => {
    jest.spyOn(orderRepository, 'findStalePlacedOrders').mockResolvedValue([{ id: 'stale-order', orderCode: 'ORD-1' }]);
    jest.spyOn(orderRepository, 'transaction').mockImplementation((callback) => callback({}));
    jest.spyOn(orderRepository, 'findById').mockResolvedValue({ id: 'stale-order', status: 'ACCEPTED' });
    const update = jest.spyOn(orderRepository, 'updateStatus');
    const notify = jest.spyOn(notificationService, 'notify');

    await expect(autoCancelService.cancelExpiredPlacedOrders()).resolves.toBe(0);
    expect(update).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  test('delivery releases capacity and keeps a rider with remaining work available', async () => {
    const tx = {};
    const order = { id: 'order-1', orderCode: 'ORD-1', status: 'PICKED_UP', riderId: 'rider-1' };
    jest.spyOn(orderRepository, 'transaction').mockImplementation((callback) => callback(tx));
    jest.spyOn(orderRepository, 'findById').mockResolvedValue(order);
    jest.spyOn(orderRepository, 'updateStatus').mockResolvedValue({ count: 1 });
    jest.spyOn(orderRepository, 'createHistory').mockResolvedValue({});
    jest.spyOn(orderRepository, 'releaseRiderCapacity').mockResolvedValue({ id: 'rider-1', activeOrdersCount: 1, maximumActiveOrders: 2 });
    const workload = jest.spyOn(riderRepository, 'updateWorkload').mockResolvedValue({});
    jest.spyOn(logRepository, 'create').mockResolvedValue({});
    jest.spyOn(eventBus, 'emit').mockReturnValue(true);

    await statusService.transitionOrderStatus({ orderId: 'order-1', toStatus: 'DELIVERED' });

    expect(workload).toHaveBeenCalledWith('rider-1', { status: 'AVAILABLE' }, tx);
    expect(riderAvailabilityService.statusForWorkload(1, 2)).toBe('AVAILABLE');
  });

  test('analytics derives summary values from repository data', async () => {
    jest.spyOn(orderRepository, 'countByStatus').mockResolvedValue({ DELIVERED: 8, CANCELLED: 2 });
    jest.spyOn(orderRepository, 'aggregateRevenue').mockResolvedValue({ totalOrders: 10, totalRevenue: 200 });
    jest.spyOn(riderRepository, 'findForAnalytics').mockResolvedValue([{ id: 'rider-1', deliveriesToday: 4, user: { fullName: 'Rider One' } }]);
    jest.spyOn(orderRepository, 'getDeliveryMetrics').mockResolvedValue({ averageDeliveryMinutes: 30, averageDistanceKm: 5 });

    await expect(analyticsService.getAnalyticsReport()).resolves.toMatchObject({
      summary: { averageDeliveryMinutes: 30, averageDistanceKm: 5, cancellationRatePercent: 20, topRider: 'Rider One' },
      statusDistribution: { DELIVERED: 8, CANCELLED: 2 },
    });
  });

  test('dashboard rider totals are aggregated instead of truncated to the first page', async () => {
    jest.spyOn(orderRepository, 'countByStatus').mockResolvedValue({ PLACED: 7 });
    jest.spyOn(orderRepository, 'aggregateRevenue').mockResolvedValue({ totalOrders: 7, totalRevenue: 140 });
    jest.spyOn(riderRepository, 'countByStatus').mockResolvedValue({ ONLINE: 120, BUSY: 8, INACTIVE: 3 });
    jest.spyOn(orderRepository, 'countDeliveredToday').mockResolvedValue(2);

    await expect(analyticsService.getDashboardOverview()).resolves.toMatchObject({
      activeRiders: 128,
      totalRiders: 131,
    });
  });

  test('live-map snapshot unwraps the paginated rider repository result', async () => {
    const rider = { id: 'rider-1', status: 'ONLINE', latitude: 12.9, longitude: 77.6, speedKmh: 0, activeOrdersCount: 0, user: { fullName: 'Rider One' } };
    jest.spyOn(riderRepository, 'findAll').mockResolvedValue([[rider], 1]);
    jest.spyOn(storeRepository, 'findAll').mockResolvedValue([]);
    jest.spyOn(orderRepository, 'findActiveTransitOrders').mockResolvedValue([]);

    await expect(mapService.getLiveMapSnapshot()).resolves.toMatchObject({
      riders: [{ id: 'rider-1', name: 'Rider One', status: 'ONLINE' }],
      stores: [],
      activeRoutes: [],
    });
  });
});

describe('Scheduler overlap protection', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('registers lifecycle jobs once and skips an overlapping run', async () => {
    const callbacks = [];
    const stop = jest.fn();
    jest.spyOn(cron, 'schedule').mockImplementation((_expression, callback) => {
      callbacks.push(callback);
      return { stop };
    });
    const { startScheduledJobs, stopScheduledJobs } = await import('../../src/jobs/index.js');
    const movement = await import('../../src/services/movement.service.js');
    let finish;
    const handler = jest.spyOn(movement.movementService, 'stepActiveDeliveries').mockImplementation(
      () => new Promise((resolve) => { finish = resolve; })
    );

    startScheduledJobs();
    startScheduledJobs();
    expect(cron.schedule).toHaveBeenCalledTimes(2);

    const firstRun = callbacks[0]();
    await Promise.resolve();
    const overlappingRun = callbacks[0]();
    finish();
    await Promise.all([firstRun, overlappingRun]);
    expect(handler).toHaveBeenCalledTimes(1);

    await stopScheduledJobs();
    expect(stop).toHaveBeenCalledTimes(2);
  });
});
