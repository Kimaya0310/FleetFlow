# FleetFlow Database Architecture

The single Prisma schema is `backend/prisma/schema.prisma`. It targets PostgreSQL and is used by the backend's Prisma generation, migration, Studio, and Docker build commands. Migration history is stored in `backend/prisma/migrations/`.

## Models

| Model | Purpose and key relationships |
|---|---|
| `User` | Email, password hash, `RoleType`, active flag; optional one-to-one Rider profile; owns refresh tokens, notifications, system logs and order-history changes. |
| `Rider` | User profile, contact/vehicle, availability status, coordinates, speed, workload and delivery count; has many orders. |
| `Store` | Name, category, zone, address, coordinates and active/soft-delete flags; has many orders. |
| `Order` | Unique order code, store/rider references, customer and delivery data, amount, distance/ETA, lifecycle status and timestamps; has status history. |
| `OrderHistory` | From/to status, optional actor and note, creation time; belongs to an order. |
| `RefreshToken` | Hashed token, expiry/revocation times and owning user. |
| `Notification` | Optional user, type/title/message/metadata/read state. A null user denotes a global notification. |
| `SystemLog` | Level, category, message, optional actor and metadata, archive state. |

Enums: `RoleType` (`ADMIN`, `RIDER`), `RiderStatus` (`ONLINE`, `BUSY`, `OFFLINE`), `OrderStatus` (`PLACED`, `ACCEPTED`, `RIDER_ASSIGNED`, `PICKED_UP`, `DELIVERED`, `CANCELLED`), and `NotificationType` (`ASSIGNMENT`, `WARNING`, `INFO`, `ORDER_STATUS`).

All primary keys use UUIDs. Coordinates, amounts, distance, and ETA are numeric fields. Relations use foreign keys and deletion behavior declared in Prisma. Query indexes cover rider availability/workload, order lifecycle/rider/store, history chronology, notifications, and logs.

## Schema and migration commands

From `backend/`:

- `npm run prisma:generate` generates the client.
- `npm run prisma:migrate` applies development migrations.
- `npm run prisma:migrate:deploy` applies committed migrations.
- `npm run prisma:studio` opens Prisma Studio.
- `npm run prisma:seed` inserts the local development sample users/rider/stores.

PostgreSQL check constraints and partial indexes are applied by the canonical Prisma migration `20261218000000_production_constraints`. The legacy `backend/prisma/sql/constraints.sql` remains as a reference for the checks, but production deployments should use `prisma migrate deploy` so schema changes are tracked consistently.
