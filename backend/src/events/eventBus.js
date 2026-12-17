import { EventEmitter } from 'events';
import { logger } from '../config/logger.js';

class DomainEventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  emit(eventName, ...args) {
    logger.debug('Domain event emitted', { eventName });
    return super.emit(eventName, ...args);
  }
}

export const eventBus = new DomainEventBus();
export const DOMAIN_EVENTS = Object.freeze({
  ORDER_UPDATED: 'order:updated',
  RIDER_LOCATION_UPDATED: 'rider:location-updated',
  NOTIFICATION_CREATED: 'notification:created',
});

eventBus.on('error', (error) => logger.error('Domain event bus error', { error: error.message }));
