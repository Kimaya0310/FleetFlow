import { notificationRepository } from '../repositories/notification.repository.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

export const notificationService = {
  async notify({ userId = null, title, message, type = 'INFO', metadata = null }) {
    const notif = await notificationRepository.create({
      userId,
      title,
      message,
      type,
      metadata,
    });
    eventBus.emit(DOMAIN_EVENTS.NOTIFICATION_CREATED, notif);
    return notif;
  },

  getUserNotifications(userId) {
    return notificationRepository.findRecent(userId);
  },

  markAllRead(userId) {
    return notificationRepository.markAllRead(userId);
  },
};
