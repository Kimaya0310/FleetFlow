import { EventEmitter } from 'events';

class DomainEventBus extends EventEmitter {}

export const eventBus = new DomainEventBus();

export const DOMAIN_EVENTS = Object.freeze({
  ORDER_UPDATED: 'order.updated',
  RIDER_LOCATION_UPDATED: 'rider.location.updated',
  NOTIFICATION_CREATED: 'notification.created',
});
