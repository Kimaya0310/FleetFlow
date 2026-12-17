ALTER TYPE "RiderStatus" ADD VALUE IF NOT EXISTS 'AVAILABLE';
ALTER TYPE "RiderStatus" ADD VALUE IF NOT EXISTS 'ON_DELIVERY';
ALTER TYPE "RiderStatus" ADD VALUE IF NOT EXISTS 'INACTIVE';
CREATE TYPE "VehicleType" AS ENUM ('BICYCLE', 'MOTORCYCLE', 'SCOOTER', 'CAR', 'VAN');

ALTER TABLE "riders"
  ADD COLUMN "vehicleType" "VehicleType",
  ADD COLUMN "profileImage" VARCHAR(500),
  ADD COLUMN "heading" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "maximumActiveOrders" INTEGER NOT NULL DEFAULT 2,
  ADD COLUMN "lastAssignedAt" TIMESTAMPTZ(3);

CREATE TABLE "order_assignment_history" (
  "id" UUID NOT NULL,
  "orderId" UUID NOT NULL,
  "riderId" UUID NOT NULL,
  "previousRiderId" UUID,
  "changedById" UUID,
  "distanceKm" DOUBLE PRECISION NOT NULL,
  "note" VARCHAR(500),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_assignment_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "order_assignment_history_orderId_createdAt_idx" ON "order_assignment_history"("orderId", "createdAt");
CREATE INDEX "order_assignment_history_riderId_createdAt_idx" ON "order_assignment_history"("riderId", "createdAt");
ALTER TABLE "order_assignment_history" ADD CONSTRAINT "order_assignment_history_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_assignment_history" ADD CONSTRAINT "order_assignment_history_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "riders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "order_assignment_history" ADD CONSTRAINT "order_assignment_history_previousRiderId_fkey" FOREIGN KEY ("previousRiderId") REFERENCES "riders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "order_assignment_history" ADD CONSTRAINT "order_assignment_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
