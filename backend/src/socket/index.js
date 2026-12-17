import { Server } from 'socket.io';
import { corsOptions } from '../config/cors.js';
import { logger } from '../config/logger.js';
import { verifyAccessToken } from '../helpers/jwt.js';
import { eventBus, DOMAIN_EVENTS } from '../events/eventBus.js';

let ioInstance = null;

export const initSocketServer = (httpServer) => {
  ioInstance = new Server(httpServer, { cors: corsOptions, pingTimeout: 60000, pingInterval: 25000 });
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      const decoded = verifyAccessToken(token);
      socket.user = { id: decoded.sub, role: decoded.role, riderId: decoded.riderId || null };
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`role:${socket.user.role}`);
    socket.join(`user:${socket.user.id}`);
    if (socket.user.riderId) socket.join(`rider:${socket.user.riderId}`);
    logger.info('Socket client connected', { socketId: socket.id, userId: socket.user.id });
    socket.on('disconnect', (reason) =>
      logger.info('Socket client disconnected', { socketId: socket.id, reason })
    );
  });

  eventBus.on(DOMAIN_EVENTS.ORDER_UPDATED, (order) => {
    ioInstance?.to('role:ADMIN').emit('order:updated', order);
    if (order.riderId) ioInstance?.to(`rider:${order.riderId}`).emit('order:updated', order);
  });
  eventBus.on(DOMAIN_EVENTS.RIDER_LOCATION_UPDATED, (payload) => {
    ioInstance?.to('role:ADMIN').emit('rider:location', payload);
  });
  eventBus.on(DOMAIN_EVENTS.NOTIFICATION_CREATED, (notification) => {
    if (notification.userId) ioInstance?.to(`user:${notification.userId}`).emit('notification:new', notification);
    else ioInstance?.to('role:ADMIN').emit('notification:new', notification);
  });

  logger.info('Authenticated Socket.IO server initialized');
  return ioInstance;
};

export const getIO = () => {
  if (!ioInstance) throw new Error('Socket.IO has not been initialized yet.');
  return ioInstance;
};

export const closeSocketServer = async () => {
  if (!ioInstance) return;
  const server = ioInstance;
  ioInstance = null;
  await new Promise((resolve) => server.close(resolve));
  logger.info('Socket.IO server closed');
};
