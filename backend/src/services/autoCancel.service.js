import { orderRepository } from '../repositories/order.repository.js';
import { statusService } from './status.service.js';
import { notificationService } from './notification.service.js';
import { ORDER_STATUS } from '../constants/index.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export const autoCancelService = {
  async cancelExpiredPlacedOrders() {
    const cutoff = new Date(Date.now() - env.autoCancelTimeout);
    const staleOrders = await orderRepository.findStalePlacedOrders(cutoff);
    let cancelledCount = 0;

    for (const order of staleOrders) {
      try {
        await statusService.transitionOrderStatus({
          orderId: order.id,
          toStatus: ORDER_STATUS.CANCELLED,
          expectedStatus: ORDER_STATUS.PLACED,
          note: `Auto-cancelled: unaccepted after ${Math.round(env.autoCancelTimeout / 60000)} minutes`,
        });
        cancelledCount += 1;
      } catch (error) {
        // The status service re-reads and conditionally updates the row, so an
        // order accepted concurrently cannot be cancelled by this stale scan.
        if (['INVALID_STATUS_TRANSITION', 'ORDER_ALREADY_IN_STATUS', 'ORDER_STATE_CHANGED', 'NOT_FOUND'].includes(error.code)) {
          logger.info('Skipped stale-order auto-cancel after state changed', {
            orderId: order.id,
            error: error.message,
          });
          continue;
        }
        logger.error('Failed to auto-cancel stale order', { orderId: order.id, error: error.message });
        throw error;
      }

      try {
        await notificationService.notify({
          title: 'Order Auto-Cancelled',
          message: `${order.orderCode} was automatically cancelled due to timeout.`,
          type: 'WARNING',
          metadata: { orderId: order.id },
        });
      } catch (error) {
        logger.error('Failed to notify about auto-cancelled order', {
          orderId: order.id,
          error: error.message,
        });
      }

      logger.warn('Order auto-cancelled', { orderId: order.id, orderCode: order.orderCode });
    }

    return cancelledCount;
  },
};
