import { createOrderSchema, updateOrderSchema, listOrdersQuerySchema, cancelOrderSchema } from '../../src/validators/schemas.js';

const id = 'c4a4ce44-f54a-4c67-a331-b5ef1eaa1234';
const validOrder = {
  storeId: id,
  customerName: 'Customer Name',
  customerPhone: '+15551234567',
  deliveryAddress: '123 Market Street',
  deliveryLatitude: 37.7749,
  deliveryLongitude: -122.4194,
  amount: 25.5,
};

describe('Order request validation', () => {
  test('accepts a valid create payload and defaults item count', () => {
    expect(createOrderSchema.parse({ body: validOrder }).body.itemCount).toBe(1);
  });

  test('rejects invalid UUID, amount, coordinates, and address', () => {
    expect(createOrderSchema.safeParse({ body: { ...validOrder, storeId: 'bad' } }).success).toBe(false);
    expect(createOrderSchema.safeParse({ body: { ...validOrder, amount: 0 } }).success).toBe(false);
    expect(createOrderSchema.safeParse({ body: { ...validOrder, deliveryLatitude: 91 } }).success).toBe(false);
    expect(createOrderSchema.safeParse({ body: { ...validOrder, deliveryAddress: 'abc' } }).success).toBe(false);
  });

  test('requires at least one supported update field', () => {
    expect(updateOrderSchema.safeParse({ params: { id }, body: {} }).success).toBe(false);
    expect(updateOrderSchema.safeParse({ params: { id }, body: { amount: 17 } }).success).toBe(true);
  });

  test('validates filtering and pagination query values', () => {
    const parsed = listOrdersQuerySchema.parse({ query: { page: '2', limit: '50', sortOrder: 'asc', search: 'ORD-' } });
    expect(parsed.query).toMatchObject({ page: 2, limit: 50, sortOrder: 'asc' });
    expect(listOrdersQuerySchema.safeParse({ query: { page: '0' } }).success).toBe(false);
    expect(listOrdersQuerySchema.safeParse({ query: { status: 'UNKNOWN' } }).success).toBe(false);
  });

  test('validates cancellation reason length and UUID parameters', () => {
    expect(cancelOrderSchema.safeParse({ params: { id }, body: { reason: 'customer requested' } }).success).toBe(true);
    expect(cancelOrderSchema.safeParse({ params: { id: 'bad' }, body: {} }).success).toBe(false);
    expect(cancelOrderSchema.safeParse({ params: { id }, body: { reason: 'x' } }).success).toBe(false);
  });
});
