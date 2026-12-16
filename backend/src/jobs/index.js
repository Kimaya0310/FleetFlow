import cron from 'node-cron';
import { autoCancelService } from '../services/autoCancel.service.js';
import { movementService } from '../services/movement.service.js';
import { analyticsService } from '../services/analytics.service.js';
import { logRepository } from '../repositories/log.repository.js';
import { logger } from '../config/logger.js';

const tasks = [];

export function startBackgroundJobs() {
  // 1. Auto Cancel Job — Every minute, cancels PLACED orders older than 2 minutes
  tasks.push(
    cron.schedule('* * * * *', async () => {
      try {
        await autoCancelService.cancelExpiredPlacedOrders();
      } catch (err) {
        logger.error({ err }, 'AutoCancelJob failed');
      }
    })
  );

  // 2. Movement Job — Every second, advances riders along active routes
  tasks.push(
    cron.schedule('* * * * * *', async () => {
      try {
        await movementService.stepActiveDeliveries();
      } catch (err) {
        logger.error({ err }, 'MovementJob failed');
      }
    })
  );

  // 3. Analytics Job — Every hour, generates operational report snapshot
  tasks.push(
    cron.schedule('0 * * * *', async () => {
      try {
        const report = await analyticsService.getAnalyticsReport();
        await logRepository.create({
          level: 'INFO',
          category: 'ANALYTICS',
          message: 'Hourly analytics snapshot generated',
          meta: report.summary,
        });
      } catch (err) {
        logger.error({ err }, 'AnalyticsJob failed');
      }
    })
  );

  // 4. Cleanup Job — Daily at 02:00 AM, archives logs older than 30 days
  tasks.push(
    cron.schedule('0 2 * * *', async () => {
      try {
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const result = await logRepository.archiveOlderThan(cutoff);
        logger.info({ archivedCount: result.count }, 'CleanupJob archived old logs');
      } catch (err) {
        logger.error({ err }, 'CleanupJob failed');
      }
    })
  );

  logger.info('Background cron jobs registered (AutoCancel, Movement, Analytics, Cleanup)');
}

export function stopBackgroundJobs() {
  tasks.forEach((task) => task.stop());
  tasks.length = 0;
  logger.info('Background cron jobs stopped');
}
