import cron from 'node-cron';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';
import { movementService } from '../services/movement.service.js';
import { autoCancelService } from '../services/autoCancel.service.js';
import { assignmentService } from '../services/assignment.service.js';

const scheduledTasks = new Map();
const activeJobs = new Map();

/**
 * Registers the domain lifecycle jobs once for this server process.
 */
export const startScheduledJobs = () => {
  const jobs = [
    {
      name: 'rider-movement',
      expression: `*/${env.movementIntervalSeconds} * * * * *`,
      handler: () => movementService.stepActiveDeliveries(),
    },
    {
      name: 'order-auto-cancel',
      expression: `*/${env.autoCancelCheckIntervalSeconds} * * * * *`,
      handler: () => autoCancelService.cancelExpiredPlacedOrders(),
    },
    {
      name: 'pending-order-assignment',
      expression: `*/${env.autoCancelCheckIntervalSeconds} * * * * *`,
      handler: () => assignmentService.assignPendingOrders(),
    },
  ];

  for (const job of jobs) {
    try {
      registerCronJob(job.expression, job.handler, job.name);
    } catch (error) {
      logger.error('Failed to register scheduled job', {
        job: job.name,
        error: error.message,
        stack: error.stack,
      });
    }
  }

  logger.info('Scheduler initialized', { activeJobs: [...scheduledTasks.keys()] });
};

export const stopScheduledJobs = async () => {
  for (const [name, task] of scheduledTasks) {
    try {
      task.stop();
      logger.info('Stopped scheduled job', { job: name });
    } catch (error) {
      logger.error('Failed to stop scheduled job', { job: name, error: error.message });
    }
  }
  scheduledTasks.clear();
  await Promise.allSettled([...activeJobs.values()]);
  logger.info('All scheduled jobs stopped');
};

export const registerCronJob = (expression, handler, name) => {
  if (scheduledTasks.has(name)) {
    logger.warn('Scheduled job is already registered', { job: name });
    return scheduledTasks.get(name);
  }
  if (!cron.validate(expression)) {
    throw new Error(`Invalid cron expression for job "${name}": ${expression}`);
  }

  const task = cron.schedule(expression, async () => {
    if (activeJobs.has(name)) return;
    const running = Promise.resolve()
      .then(handler)
      .catch((error) => {
        logger.error('Scheduled job failed', {
          job: name,
          error: error.message,
          stack: error.stack,
        });
      })
      .finally(() => activeJobs.delete(name));
    activeJobs.set(name, running);
    await running;
  }, { scheduled: true });
  scheduledTasks.set(name, task);
  logger.info(`Registered cron job: ${name}`, { expression });
  return task;
};
