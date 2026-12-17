-- Optional PostgreSQL constraints for the canonical schema in ../schema.prisma.
ALTER TABLE "riders"
  ADD CONSTRAINT "chk_riders_latitude_range" CHECK ("latitude" BETWEEN -90 AND 90),
  ADD CONSTRAINT "chk_riders_longitude_range" CHECK ("longitude" BETWEEN -180 AND 180),
  ADD CONSTRAINT "chk_riders_speed_non_negative" CHECK ("speedKmh" >= 0),
  ADD CONSTRAINT "chk_riders_active_orders_non_negative" CHECK ("activeOrdersCount" >= 0);

ALTER TABLE "stores"
  ADD CONSTRAINT "chk_stores_latitude_range" CHECK ("latitude" BETWEEN -90 AND 90),
  ADD CONSTRAINT "chk_stores_longitude_range" CHECK ("longitude" BETWEEN -180 AND 180);

ALTER TABLE "orders"
  ADD CONSTRAINT "chk_orders_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "chk_orders_distance_non_negative" CHECK ("distanceKm" >= 0),
  ADD CONSTRAINT "chk_orders_estimated_time_positive" CHECK ("estimatedMinutes" > 0),
  ADD CONSTRAINT "chk_orders_delivery_latitude_range" CHECK ("deliveryLatitude" BETWEEN -90 AND 90),
  ADD CONSTRAINT "chk_orders_delivery_longitude_range" CHECK ("deliveryLongitude" BETWEEN -180 AND 180),
  ADD CONSTRAINT "chk_orders_terminal_timestamp_exclusivity"
    CHECK (NOT ("deliveredAt" IS NOT NULL AND "cancelledAt" IS NOT NULL));

CREATE INDEX IF NOT EXISTS "idx_orders_active_queue"
  ON "orders" ("status", "createdAt" DESC)
  WHERE "status" IN ('PLACED', 'ACCEPTED', 'RIDER_ASSIGNED', 'PICKED_UP');

CREATE INDEX IF NOT EXISTS "idx_orders_active_by_rider"
  ON "orders" ("riderId", "status")
  WHERE "riderId" IS NOT NULL AND "status" IN ('RIDER_ASSIGNED', 'PICKED_UP');

CREATE INDEX IF NOT EXISTS "idx_notifications_unread_user"
  ON "notifications" ("userId", "createdAt" DESC)
  WHERE "isRead" = false;
