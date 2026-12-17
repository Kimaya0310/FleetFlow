import bcrypt from 'bcryptjs';
import { riderRepository } from '../repositories/rider.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { logRepository } from '../repositories/log.repository.js';
import { RIDER_STATUS, ROLES, MAX_ACTIVE_ORDERS_PER_RIDER } from '../constants/index.js';
import { AuthorizationError, BusinessRuleError, NotFoundError } from '../utils/AppError.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';
import { riderAvailabilityService } from './rider-availability.service.js';

const safeProfile = (rider) => rider ? ({
  ...rider,
  maximumActiveOrders: Math.min(rider.maximumActiveOrders || MAX_ACTIVE_ORDERS_PER_RIDER, MAX_ACTIVE_ORDERS_PER_RIDER),
}) : rider;

export const riderService = {
  async createRider(payload, actorId) {
    const { password, ...profile } = payload;
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await riderRepository.transaction(async (tx) => {
      const user = await riderRepository.create({
        ...profile,
        passwordHash,
        maximumActiveOrders: profile.maximumActiveOrders || MAX_ACTIVE_ORDERS_PER_RIDER,
      }, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER', actorId,
        message: `Rider ${user.email} created`, meta: { riderId: user.riderProfile.id } }, tx);
      return { ...user.riderProfile, user: { id: user.id, email: user.email, fullName: user.fullName, isActive: user.isActive } };
    });
    return safeProfile(created);
  },

  async listRiders(query = {}) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await riderRepository.findAll({ ...query, page, limit });
    return { items: items.map(safeProfile), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async getRider(id, actor = null) {
    const rider = await riderRepository.findById(id);
    if (!rider) throw new NotFoundError('Rider');
    this.assertCanAccess(rider, actor);
    return safeProfile(rider);
  },

  assertCanAccess(rider, actor) {
    if (actor?.role === ROLES.RIDER && actor.riderId !== rider.id) {
      throw new AuthorizationError('Riders can only access their own profile');
    }
  },

  async updateRider(id, payload, actor) {
    const current = await this.getRider(id, actor);
    if (actor?.role === ROLES.RIDER && (payload.email || payload.maximumActiveOrders)) {
      throw new AuthorizationError('Riders cannot change their account email or order capacity');
    }
    const { email, fullName, phone, vehicleType, vehicleNumber, profileImage, maximumActiveOrders } = payload;
    return riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const locked = await riderRepository.findById(id, tx);
      if (!locked) throw new NotFoundError('Rider');
      if (actor?.role === ROLES.RIDER && locked.status === RIDER_STATUS.INACTIVE) {
        throw new AuthorizationError('Inactive riders must be reactivated by an administrator');
      }
      if (maximumActiveOrders !== undefined && maximumActiveOrders < locked.activeOrdersCount) {
        throw new BusinessRuleError('Maximum active orders cannot be lower than current workload', 'CAPACITY_BELOW_WORKLOAD');
      }
      const updated = await riderRepository.updateProfile(id, {
        user: { ...(email ? { email } : {}), ...(fullName ? { fullName } : {}) },
        rider: { ...(phone !== undefined ? { phone } : {}), ...(vehicleType ? { vehicleType } : {}),
          ...(vehicleNumber ? { vehicleNumber } : {}), ...(profileImage !== undefined ? { profileImage } : {}),
          ...(maximumActiveOrders !== undefined ? { maximumActiveOrders } : {}) },
      }, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER', actorId: actor?.id,
        message: `Rider ${id} profile updated`, meta: { changedFields: Object.keys(payload) } }, tx);
      return safeProfile(updated);
    });
  },

  async deleteRider(id, actorId) {
    return riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const rider = await riderRepository.findById(id, tx);
      if (!rider) throw new NotFoundError('Rider');
      if (rider.activeOrdersCount > 0) throw new BusinessRuleError('Riders with active orders cannot be deleted', 'RIDER_HAS_ACTIVE_ORDERS');
      const deleted = await riderRepository.softDelete(id, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER', actorId,
        message: `Rider ${id} soft-deleted`, meta: { riderId: id } }, tx);
      return safeProfile(deleted);
    });
  },

  async changeStatus(id, status, actor) {
    const rider = await this.getRider(id, actor);
    if (actor?.role === ROLES.RIDER && rider.status === RIDER_STATUS.INACTIVE) {
      throw new AuthorizationError('Inactive riders must be reactivated by an administrator');
    }
    if (actor?.role === ROLES.RIDER && ![RIDER_STATUS.ONLINE, RIDER_STATUS.OFFLINE, RIDER_STATUS.AVAILABLE].includes(status)) {
      throw new AuthorizationError('Riders may only set their own status to ONLINE, AVAILABLE, or OFFLINE');
    }
    const updated = await riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const locked = await riderRepository.findById(id, tx);
      if (!locked) throw new NotFoundError('Rider');
      if (actor?.role === ROLES.RIDER && locked.status === RIDER_STATUS.INACTIVE) {
        throw new AuthorizationError('Inactive riders must be reactivated by an administrator');
      }
      riderAvailabilityService.validateStatusTransition(locked.status, status);
      riderAvailabilityService.validateWorkloadStatus(locked, status);
      if ([RIDER_STATUS.OFFLINE, RIDER_STATUS.INACTIVE].includes(status) && locked.activeOrdersCount > 0) {
        throw new BusinessRuleError('A rider with active orders cannot go offline or become inactive', 'RIDER_HAS_ACTIVE_ORDERS');
      }
      const changed = await riderRepository.setStatus(id, status, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER_STATUS', actorId: actor?.id,
        message: `Rider ${id} status changed from ${locked.status} to ${status}`, meta: { riderId: id, fromStatus: locked.status, toStatus: status } }, tx);
      return changed;
    });
    return safeProfile(updated);
  },

  async activateRider(id, actorId) {
    const updated = await riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const current = await riderRepository.findById(id, tx);
      if (!current) throw new NotFoundError('Rider');
      if (current.status !== RIDER_STATUS.INACTIVE) throw new BusinessRuleError('Only inactive riders can be activated', 'RIDER_NOT_INACTIVE');
      const rider = await riderRepository.activate(id, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER_STATUS', actorId,
        message: `Rider ${id} activated`, meta: { riderId: id } }, tx);
      return rider;
    });
    return safeProfile(updated);
  },

  async deactivateRider(id, actorId) {
    const updated = await riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const current = await riderRepository.findById(id, tx);
      if (!current) throw new NotFoundError('Rider');
      if (current.status === RIDER_STATUS.INACTIVE) throw new BusinessRuleError('Rider is already inactive', 'RIDER_ALREADY_INACTIVE');
      if (current.activeOrdersCount > 0) throw new BusinessRuleError('A rider with active orders cannot be deactivated', 'RIDER_HAS_ACTIVE_ORDERS');
      const rider = await riderRepository.deactivate(id, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER_STATUS', actorId,
        message: `Rider ${id} deactivated`, meta: { riderId: id } }, tx);
      return rider;
    });
    return safeProfile(updated);
  },

  async updateLocation(id, payload, actor) {
    const current = await this.getRider(id, actor);
    if (current.status === RIDER_STATUS.INACTIVE) throw new BusinessRuleError('Inactive riders cannot update location', 'RIDER_INACTIVE');
    const timestamp = payload.timestamp ? new Date(payload.timestamp) : new Date();
    if (timestamp.getTime() > Date.now() + 60_000) throw new BusinessRuleError('Location timestamp cannot be in the future', 'INVALID_LOCATION_TIMESTAMP');
    const updated = await riderRepository.transaction(async (tx) => {
      await riderRepository.lockById(id, tx);
      const latest = await riderRepository.findById(id, tx);
      if (!latest) throw new NotFoundError('Rider');
      if (latest.status === RIDER_STATUS.INACTIVE) throw new BusinessRuleError('Inactive riders cannot update location', 'RIDER_INACTIVE');
      if (latest.lastLocationAt && timestamp < latest.lastLocationAt) throw new BusinessRuleError('Location timestamp must not move backwards', 'STALE_LOCATION');
      const rider = await riderRepository.updateLocation(id, { ...payload, timestamp }, tx);
      await logRepository.create({ level: 'INFO', category: 'RIDER_LOCATION', actorId: actor?.id,
        message: `Location updated for rider ${id}`, meta: { riderId: id, latitude: payload.latitude, longitude: payload.longitude, speedKmh: payload.speedKmh ?? null, heading: payload.heading ?? null } }, tx);
      return rider;
    });
    eventBus.emit(DOMAIN_EVENTS.RIDER_LOCATION_UPDATED, { riderId: id, latitude: updated.latitude, longitude: updated.longitude, speedKmh: updated.speedKmh, heading: updated.heading, status: updated.status });
    return safeProfile(updated);
  },

  async getRiderOrders(riderId, query = {}, actor = null) {
    await this.getRider(riderId, actor);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await orderRepository.findAll({ riderId, status: query.status, page, limit });
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async getDashboard(id, actor) {
    const profile = await this.getRider(id, actor);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const dashboardData = await riderRepository.findDashboardData(id, startOfDay);
    if (!dashboardData) throw new NotFoundError('Rider');
    const [history, totalDelivered] = await riderRepository.findDeliveryHistory(id, { page: 1, limit: 20 });
    const durations = history.filter((order) => order.deliveredAt).map((order) => (new Date(order.deliveredAt) - new Date(order.createdAt)) / 60_000);
    const averageDeliveryMinutes = durations.length ? Number((durations.reduce((sum, value) => sum + value, 0) / durations.length).toFixed(1)) : 0;
    return {
      profile,
      currentOrders: dashboardData.orders,
      deliveryHistory: history,
      todayDeliveries: dashboardData._count.orders,
      currentStatus: profile.status,
      currentLocation: { latitude: profile.latitude, longitude: profile.longitude, speedKmh: profile.speedKmh, heading: profile.heading, lastSeen: profile.lastLocationAt },
      performanceSummary: { totalDelivered, averageDeliveryMinutes },
    };
  },
};
