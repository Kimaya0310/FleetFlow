-- ============================================================================
-- FleetFlow — PostgreSQL Database-Level Constraints & Partial Indexes
-- Apply immediately after `prisma migrate deploy` (or include in migration SQL)
-- ============================================================================

-- 1. RIDERS: Coordinate bounds, non-negative speed & active order count
ALTER TABLE "riders"
  ADD CONSTRAINT "chk_riders_latitude_range"
    CHECK ("current_latitude" IS NULL OR ("current_latitude" >= -90 AND "current_latitude" <= 90)),
  ADD CONSTRAINT "chk_riders_longitude_range"
    CHECK ("current_longitude" IS NULL OR ("current_longitude" >= -180 AND "current_longitude" <= 180)),
  ADD CONSTRAINT "chk_riders_speed_non_negative"
    CHECK ("current_speed" IS NULL OR "current_speed" >= 0),
  ADD CONSTRAINT "chk_riders_active_orders_non_negative"
    CHECK ("active_orders_count" >= 0);

-- 2. STORES: Coordinate bounds
ALTER TABLE "stores"
  ADD CONSTRAINT "chk_stores_latitude_range"
    CHECK ("latitude" >= -90 AND "latitude" <= 90),
  ADD CONSTRAINT "chk_stores_longitude_range"
    CHECK ("longitude" >= -180 AND "longitude" <= 180);

-- 3. ORDERS: Positive amount, coordinate bounds, distance, ETA, & lifecycle invariants
ALTER TABLE "orders"
  ADD CONSTRAINT "chk_orders_amount_positive"
    CHECK ("amount" > 0),
  ADD CONSTRAINT "chk_orders_distance_non_negative"
    CHECK ("distance" >= 0),
  ADD CONSTRAINT "chk_orders_estimated_time_positive"
    CHECK ("estimated_time" > 0),
  ADD CONSTRAINT "chk_orders_customer_latitude_range"
    CHECK ("customer_latitude" >= -90 AND "customer_latitude" <= 90),
  ADD CONSTRAINT "chk_orders_customer_longitude_range"
    CHECK ("customer_longitude" >= -180 AND "customer_longitude" <= 180),
  ADD CONSTRAINT "chk_orders_terminal_timestamp_exclusivity"
    CHECK (NOT ("delivered_at" IS NOT NULL AND "cancelled_at" IS NOT NULL));

-- 4. PARTIAL INDEXES FOR HOT REAL-TIME QUERIES
-- Active users only (excludes soft-deleted accounts from auth lookup)
CREATE UNIQUE INDEX IF NOT EXISTS "idx_users_active_email_unique"
  ON "users" ("email")
  WHERE "deleted_at" IS NULL;

-- Active orders queue (PLACED, ACCEPTED, RIDER_ASSIGNED, PICKED_UP)
-- Keeps the dispatch board index small & fast even with millions of historical orders
CREATE INDEX IF NOT EXISTS "idx_orders_active_queue"
  ON "orders" ("status", "created_at" DESC)
  WHERE "status" IN ('PLACED', 'ACCEPTED', 'RIDER_ASSIGNED', 'PICKED_UP');

-- Active orders per rider (used for capacity checks & rider app)
CREATE INDEX IF NOT EXISTS "idx_orders_active_by_rider"
  ON "orders" ("rider_id", "status")
  WHERE "rider_id" IS NOT NULL
    AND "status" IN ('RIDER_ASSIGNED', 'PICKED_UP');

-- Available online riders for dispatch matching
CREATE INDEX IF NOT EXISTS "idx_riders_dispatch_ready"
  ON "riders" ("active_orders_count", "current_latitude", "current_longitude")
  WHERE "online_status" = true AND "availability" = 'AVAILABLE';

-- Unread notifications per user
CREATE INDEX IF NOT EXISTS "idx_notifications_unread_recipient"
  ON "notifications" ("recipient_id", "created_at" DESC)
  WHERE "read" = false;
