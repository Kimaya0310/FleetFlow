import { z } from 'zod';
import { MAX_ACTIVE_ORDERS_PER_RIDER, ORDER_STATUS, RIDER_STATUS, ROLES, VEHICLE_TYPE } from '../constants/index.js';

export const uuidSchema = z.string().uuid('Invalid UUID format');
export const latitudeSchema = z.number().min(-90).max(90);
export const longitudeSchema = z.number().min(-180).max(180);
export const amountSchema = z.number().positive('Amount must be greater than 0').max(100000);
export const roleSchema = z.enum([ROLES.ADMIN, ROLES.RIDER]);
export const orderStatusSchema = z.enum(Object.values(ORDER_STATUS));
export const riderStatusSchema = z.enum(Object.values(RIDER_STATUS));
export const vehicleTypeSchema = z.enum(Object.values(VEHICLE_TYPE));

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(10, 'Refresh token is required'),
  }),
});

export const idParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

export const createOrderSchema = z.object({
  body: z.object({
    storeId: uuidSchema,
    customerName: z.string().min(2).max(120),
    customerPhone: z.string().min(7).max(24),
    deliveryAddress: z.string().min(5).max(300),
    deliveryLatitude: latitudeSchema,
    deliveryLongitude: longitudeSchema,
    amount: amountSchema,
    itemCount: z.number().int().min(1).max(200).default(1),
  }),
  headers: z.object({ 'idempotency-key': z.string().min(8).max(128).optional() }).passthrough().optional(),
});

const orderMutableFields = {
  storeId: uuidSchema.optional(),
  customerName: z.string().min(2).max(120).optional(),
  customerPhone: z.string().min(7).max(24).optional(),
  deliveryAddress: z.string().min(5).max(300).optional(),
  deliveryLatitude: latitudeSchema.optional(),
  deliveryLongitude: longitudeSchema.optional(),
  amount: amountSchema.optional(),
  itemCount: z.number().int().min(1).max(200).optional(),
};

export const updateOrderSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object(orderMutableFields).strict().refine(
    (body) => Object.keys(body).length > 0,
    'At least one order field must be provided'
  ),
});

export const listOrdersQuerySchema = z.object({
  query: z.object({
    status: orderStatusSchema.optional(),
    storeId: uuidSchema.optional(),
    riderId: uuidSchema.optional(),
    fromDate: z.string().datetime({ offset: true }).optional(),
    toDate: z.string().datetime({ offset: true }).optional(),
    search: z.string().trim().min(1).max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['createdAt', 'amount', 'distanceKm', 'estimatedMinutes', 'orderCode']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }).strict().refine((query) => !query.fromDate || !query.toDate || query.fromDate <= query.toDate, {
    message: 'fromDate must be earlier than or equal to toDate',
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({
    status: orderStatusSchema,
    note: z.string().max(250).optional(),
  }),
});

export const cancelOrderSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({
    reason: z.string().min(3).max(250).optional(),
  }),
});

export const restoreOrderSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({ reason: z.string().min(3).max(250).optional() }).default({}),
});

export const updateRiderLocationSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    speedKmh: z.number().min(0).max(140).optional(),
    heading: z.number().min(0).max(360).optional(),
    timestamp: z.string().datetime({ offset: true }).optional(),
  }),
});

export const createRiderSchema = z.object({
  body: z.object({
    email: z.string().email().max(255),
    password: z.string().min(8).max(128),
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().min(7).max(24),
    vehicleType: vehicleTypeSchema,
    vehicleNumber: z.string().trim().min(2).max(32),
    profileImage: z.string().url().max(500).optional(),
    maximumActiveOrders: z.number().int().min(1).max(MAX_ACTIVE_ORDERS_PER_RIDER).optional(),
  }).strict(),
});

export const updateRiderSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({
    email: z.string().email().max(255).optional(),
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().min(7).max(24).optional(),
    vehicleType: vehicleTypeSchema.optional(),
    vehicleNumber: z.string().trim().min(2).max(32).optional(),
    profileImage: z.string().url().max(500).nullable().optional(),
    maximumActiveOrders: z.number().int().min(1).max(MAX_ACTIVE_ORDERS_PER_RIDER).optional(),
  }).strict().refine((body) => Object.keys(body).length > 0, 'At least one rider field must be provided'),
});

export const updateRiderStatusSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({ status: riderStatusSchema }),
});

export const listRidersQuerySchema = z.object({
  query: z.object({
    status: riderStatusSchema.optional(),
    vehicleType: vehicleTypeSchema.optional(),
    search: z.string().trim().min(1).max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['createdAt', 'updatedAt', 'deliveriesToday', 'activeOrdersCount', 'lastLocationAt']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }).strict(),
});

export const riderOrdersQuerySchema = z.object({
  params: z.object({ id: uuidSchema }),
  query: z.object({
    status: orderStatusSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }).strict(),
});

export const storeBodySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120),
    category: z.string().min(2).max(60),
    zone: z.string().min(2).max(80),
    address: z.string().min(5).max(250),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
  }),
});
