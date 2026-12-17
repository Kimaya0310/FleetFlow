ALTER TABLE "orders" ADD COLUMN "idempotencyKey" VARCHAR(128);
CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");
