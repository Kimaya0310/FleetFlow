import cron from 'node-cron';
import { logger } from '../config/logger.js';

const scheduledTasks = [];

/**
 * Registers background cron jobs. Individual jobs (e.g. Auto-Cancel)
 * will be attached in their respective domain phases.
 */
export const startScheduledJobs = () => {
  logger.info('Scheduler foundation initialized (0 active jobs registered)');
};

export const stopScheduledJobs = () => {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks.length = 0;
  logger.info('All scheduled jobs stopped');
};

export const registerCronJob = (expression, handler, name) => {
  if (!cron.validate(expression)) {
    throw new Error(`Invalid cron expression for job "${name}": ${expression}`);
  }
  const task = cron.schedule(expression, handler, { scheduled: true });
  scheduledTasks.push(task);
  logger.info(`Registered cron job: ${name}`, { expression });
  return task;
};
