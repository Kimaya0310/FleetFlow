import { createRiderSchema, listRidersQuerySchema, updateRiderLocationSchema, updateRiderStatusSchema } from '../../src/validators/schemas.js';

const riderId = 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234';
const validRider = { email: 'rider@example.com', password: 'correct horse battery', fullName: 'Rider Name', phone: '+15551234567', vehicleType: 'MOTORCYCLE', vehicleNumber: 'BIKE-12' };

describe('Rider request validation', () => {
  test('accepts rider profile and rejects invalid email, vehicle, and capacity', () => {
    expect(createRiderSchema.safeParse({ body: validRider }).success).toBe(true);
    expect(createRiderSchema.safeParse({ body: { ...validRider, email: 'bad' } }).success).toBe(false);
    expect(createRiderSchema.safeParse({ body: { ...validRider, vehicleType: 'HOVERCRAFT' } }).success).toBe(false);
    expect(createRiderSchema.safeParse({ body: { ...validRider, maximumActiveOrders: 0 } }).success).toBe(false);
    expect(createRiderSchema.safeParse({ body: { ...validRider, maximumActiveOrders: 3 } }).success).toBe(false);
  });

  test('validates rider pagination and status filters', () => {
    expect(listRidersQuerySchema.safeParse({ query: { page: '2', limit: '25', status: 'AVAILABLE' } }).success).toBe(true);
    expect(listRidersQuerySchema.safeParse({ query: { limit: '101' } }).success).toBe(false);
    expect(listRidersQuerySchema.safeParse({ query: { status: 'UNKNOWN' } }).success).toBe(false);
  });

  test('validates coordinates, speed, heading, and status updates', () => {
    expect(updateRiderLocationSchema.safeParse({ params: { id: riderId }, body: { latitude: 90, longitude: 180, speedKmh: 100, heading: 360 } }).success).toBe(true);
    expect(updateRiderLocationSchema.safeParse({ params: { id: riderId }, body: { latitude: 91, longitude: 0 } }).success).toBe(false);
    expect(updateRiderStatusSchema.safeParse({ params: { id: riderId }, body: { status: 'ON_DELIVERY' } }).success).toBe(true);
    expect(updateRiderStatusSchema.safeParse({ params: { id: riderId }, body: { status: 'DRIVING' } }).success).toBe(false);
  });
});
