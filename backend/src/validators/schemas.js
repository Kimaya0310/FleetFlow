import { z } from 'zod';
import { ORDER_STATUS, RIDER_STATUS, ROLES } from '../constants/index.js';

export const uuidSchema = z.string().uuid('Invalid UUID format');
export const latitudeSchema = z.number().min(-90).max(90);
export const longitudeSchema = z.number().min(-180).max(180);
export const amountSchema = z.number().positive('Amount must be greater than 0').max(100000);
export const roleSchema = z.enum([ROLES.ADMIN, ROLES.RIDER]);
export const orderStatusSchema = z.enum(Object.values(ORDER_STATUS));
export const riderStatusSchema = z.enum(Object.values(RIDER_STATUS));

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

export const updateRiderLocationSchema = z.object({
  params: z.object({ id: uuidSchema }),
  body: z.object({
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    speedKmh: z.number().min(0).max(140).optional(),
    status: riderStatusSchema.optional(),
  }),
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
