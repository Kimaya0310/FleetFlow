import { asyncHandler } from '../helpers/asyncHandler.js';
import { analyticsService } from '../services/analytics.service.js';
import { mapService } from '../services/map.service.js';
import { notificationService } from '../services/notification.service.js';
import { logRepository } from '../repositories/log.repository.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const operationsController = {
  dashboardOverview: asyncHandler(async (_req, res) => {
    const data = await analyticsService.getDashboardOverview();
    return sendSuccess(res, data, 'Dashboard overview retrieved', HTTP_STATUS.OK);
  }),

  analyticsReport: asyncHandler(async (_req, res) => {
    const data = await analyticsService.getAnalyticsReport();
    return sendSuccess(res, data, 'Analytics report retrieved', HTTP_STATUS.OK);
  }),

  liveMap: asyncHandler(async (_req, res) => {
    const data = await mapService.getLiveMapSnapshot();
    return sendSuccess(res, data, 'Live map retrieved', HTTP_STATUS.OK);
  }),

  notifications: asyncHandler(async (req, res) => {
    const items = await notificationService.getUserNotifications(req.user.id);
    return sendSuccess(res, items, 'Notifications retrieved', HTTP_STATUS.OK);
  }),

  markNotificationsRead: asyncHandler(async (req, res) => {
    await notificationService.markAllRead(req.user.id);
    return sendSuccess(res, null, 'Notifications marked read', HTTP_STATUS.OK);
  }),

  systemLogs: asyncHandler(async (req, res) => {
    const logs = await logRepository.findRecent(req.query);
    return sendSuccess(res, logs, 'System logs retrieved', HTTP_STATUS.OK);
  }),
};
