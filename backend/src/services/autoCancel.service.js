import { orderRepository } from '../repositories/order.repository.js';
import { statusService } from './status.service.js';
import { notificationService } from './notification.service.js';
import { AUTO_CANCEL_AGE_MINUTES, ORDER_STATUS } from '../constants/index.js';
import { logger } from '../config/logger.js';

export const autoCancelService = {
  async cancelExpiredPlacedOrders() {
    const cutoff = new Date(Date.now() - AUTO_CANCEL_AGE_MINUTES * 60 * 1000);
    const staleOrders = await orderRepository.findStalePlacedOrders(cutoff);

    for (const order of staleOrders) {
      await statusService.transitionOrderStatus({
        orderId: order.id,
        toStatus: ORDER_STATUS.CANCELLED,
        note: `Auto-cancelled: unaccepted after ${AUTO_CANCEL_AGE_MINUTES} minutes`,
      });

      await notificationService.notify({
        title: 'Order Auto-Cancelled',
        message: `${order.orderCode} was automatically cancelled due to timeout.`,
        type: 'WARNING',
        metadata: { orderId: order.id },
      });

      logger.warn({ orderId: order.id, orderCode: order.orderCode }, 'Order auto-cancelled');
    }

    return staleOrders.length;
  },
};
