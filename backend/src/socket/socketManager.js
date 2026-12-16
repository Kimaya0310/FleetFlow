import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../helpers/jwt.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';
import { logger } from '../config/logger.js';

export function initSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      const decoded = verifyAccessToken(token);
      socket.user = { id: decoded.sub, role: decoded.role, riderId: decoded.riderId };
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info({ userId: socket.user.id, role: socket.user.role }, 'Socket connected');
    socket.join(`role:${socket.user.role}`);
    if (socket.user.riderId) {
      socket.join(`rider:${socket.user.riderId}`);
    }

    socket.on('disconnect', () => {
      logger.debug({ userId: socket.user.id }, 'Socket disconnected');
    });
  });

  eventBus.on(DOMAIN_EVENTS.ORDER_UPDATED, (order) => {
    io.to('role:ADMIN').emit('order:updated', order);
    if (order.riderId) {
      io.to(`rider:${order.riderId}`).emit('order:updated', order);
    }
  });

  eventBus.on(DOMAIN_EVENTS.RIDER_LOCATION_UPDATED, (payload) => {
    io.to('role:ADMIN').emit('rider:location', payload);
  });

  eventBus.on(DOMAIN_EVENTS.NOTIFICATION_CREATED, (notif) => {
    if (notif.userId) {
      io.emit('notification:new', notif);
    } else {
      io.to('role:ADMIN').emit('notification:new', notif);
    }
  });

  return io;
}
