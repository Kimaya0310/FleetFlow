import { jest } from '@jest/globals';

export const createPrismaMock = () => ({
  $connect: jest.fn().mockResolvedValue(undefined),
  $disconnect: jest.fn().mockResolvedValue(undefined),
  $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  $transaction: jest.fn(async (callback) => callback(createPrismaMock())),
});
