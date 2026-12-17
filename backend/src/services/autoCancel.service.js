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

    for (const order of staleOrders) {
      await statusService.transitionOrderStatus({
        orderId: order.id,
        toStatus: ORDER_STATUS.CANCELLED,
        note: `Auto-cancelled: unaccepted after ${Math.round(env.autoCancelTimeout / 60000)} minutes`,
      });

      await notificationService.notify({
        title: 'Order Auto-Cancelled',
        message: `${order.orderCode} was automatically cancelled due to timeout.`,
        type: 'WARNING',
        metadata: { orderId: order.id },
      });

      logger.warn('Order auto-cancelled', { orderId: order.id, orderCode: order.orderCode });
    }

    return staleOrders.length;
  },
};
