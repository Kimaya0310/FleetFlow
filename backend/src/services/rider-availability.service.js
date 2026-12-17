import { ALLOWED_RIDER_STATUS_TRANSITIONS, MAX_ACTIVE_ORDERS_PER_RIDER, RIDER_STATUS } from '../constants/index.js';
import { BusinessRuleError } from '../utils/AppError.js';

export const riderAvailabilityService = {
  maximumCapacity(rider) {
    return Math.min(rider.maximumActiveOrders || MAX_ACTIVE_ORDERS_PER_RIDER, MAX_ACTIVE_ORDERS_PER_RIDER);
  },

  validateStatusTransition(fromStatus, toStatus) {
    if (fromStatus === toStatus) {
      throw new BusinessRuleError(`Rider is already in status ${toStatus}`, 'RIDER_ALREADY_IN_STATUS');
    }
    if (!(ALLOWED_RIDER_STATUS_TRANSITIONS[fromStatus] || []).includes(toStatus)) {
      throw new BusinessRuleError(`Invalid rider status transition from ${fromStatus} to ${toStatus}`, 'INVALID_RIDER_STATUS_TRANSITION');
    }
  },

  isEligible(rider) {
    return [RIDER_STATUS.ONLINE, RIDER_STATUS.AVAILABLE].includes(rider.status)
      && rider.activeOrdersCount < this.maximumCapacity(rider)
      && rider.user?.isActive !== false;
  },

  validateWorkloadStatus(rider, status) {
    const maximum = this.maximumCapacity(rider);
    if (status === RIDER_STATUS.ON_DELIVERY && rider.activeOrdersCount === 0) {
      throw new BusinessRuleError('ON_DELIVERY requires at least one active order', 'RIDER_HAS_NO_ACTIVE_ORDERS');
    }
    if (status === RIDER_STATUS.BUSY && rider.activeOrdersCount < maximum) {
      throw new BusinessRuleError('BUSY status requires the rider to be at order capacity', 'RIDER_NOT_AT_CAPACITY');
    }
    if (status === RIDER_STATUS.AVAILABLE && rider.activeOrdersCount >= maximum) {
      throw new BusinessRuleError('A rider at capacity cannot be marked available', 'RIDER_AT_CAPACITY');
    }
  },

  statusForWorkload(activeOrdersCount, maximumActiveOrders) {
    maximumActiveOrders = Math.min(maximumActiveOrders || MAX_ACTIVE_ORDERS_PER_RIDER, MAX_ACTIVE_ORDERS_PER_RIDER);
    if (activeOrdersCount >= maximumActiveOrders) return RIDER_STATUS.BUSY;
    if (activeOrdersCount > 0) return RIDER_STATUS.AVAILABLE;
    return RIDER_STATUS.ONLINE;
  },
};
