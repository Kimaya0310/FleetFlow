# FleetFlow — Database Architecture & Engineering Reference

Production PostgreSQL + Prisma ORM database design for **FleetFlow — Smart Delivery Operations Console**.

## 1. Architecture Overview & Design Principles

- **Engine**: PostgreSQL 15+ with Prisma ORM
- **Primary Keys**: `UUID` (`@db.Uuid`, generated via `uuid_generate_v4()` / Prisma `uuid()`) across all tables to prevent enumeration attacks, enable distributed ID generation, and simplify sharding/replication.
- **Normalization**: Strictly **Third Normal Form (3NF)** — roles, rider telemetry, store metadata, order state, and immutable status history are cleanly separated with zero transitive dependencies.
- **Referential Integrity**: Enforced via foreign keys with explicit `ON DELETE` and `ON UPDATE` policies (`RESTRICT`, `CASCADE`, `SET NULL`).
- **Timestamps**: All temporal columns use `TIMESTAMPTZ(3)` (UTC with millisecond precision).
- **Soft Delete**: Applied only to `users` (`deleted_at`) so historical orders, audit logs, and order history remain intact without orphaned references.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigns"
    USERS ||--o| RIDERS : "extends (1:1)"
    USERS ||--o{ ORDER_HISTORY : "changes"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ SYSTEM_LOGS : "triggers"
    USERS ||--o{ SESSIONS : "authenticates"
    USERS ||--o{ SETTINGS : "updates"
    STORES ||--o{ ORDERS : "fulfills"
    RIDERS ||--o{ ORDERS : "delivers"
    ORDERS ||--o{ ORDER_HISTORY : "tracks"

    ROLES {
        uuid id PK
        role_type name UK
        varchar description
        jsonb permissions
        timestamptz created_at
        timestamptz updated_at
    }

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        uuid role_id FK
        user_status status
        timestamptz last_login_at
        timestamptz deleted_at
        timestamptz created_at
        timestamptz updated_at
    }

    RIDERS {
        uuid id PK
        uuid user_id FK,UK
        decimal current_latitude
        decimal current_longitude
        rider_availability availability
        decimal current_speed
        int active_orders_count
        boolean online_status
        timestamptz last_location_at
        timestamptz created_at
        timestamptz updated_at
    }

    STORES {
        uuid id PK
        varchar store_name
        decimal latitude
        decimal longitude
        varchar address
        varchar contact_number
        store_status status
        timestamptz created_at
        timestamptz updated_at
    }

    ORDERS {
        uuid id PK
        varchar order_number UK
        uuid store_id FK
        uuid rider_id FK
        varchar customer_name
        decimal customer_latitude
        decimal customer_longitude
        varchar delivery_address
        decimal amount
        decimal distance
        int estimated_time
        order_status status
        timestamptz accepted_at
        timestamptz picked_up_at
        timestamptz delivered_at
        timestamptz cancelled_at
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_HISTORY {
        uuid id PK
        uuid order_id FK
        order_status old_status
        order_status new_status
        uuid changed_by FK
        varchar reason
        timestamptz timestamp
    }

    NOTIFICATIONS {
        uuid id PK
        uuid recipient_id FK
        notification_type type
        varchar title
        text message
        boolean read
        timestamptz read_at
        timestamptz created_at
    }

    SYSTEM_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar entity
        uuid entity_id
        text description
        varchar ip_address
        timestamptz timestamp
    }

    SETTINGS {
        uuid id PK
        varchar key UK
        jsonb value
        varchar category
        varchar description
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar refresh_token_hash UK
        varchar user_agent
        varchar ip_address
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    ANALYTICS_CACHE {
        uuid id PK
        varchar metric_key UK
        jsonb payload
        timestamptz computed_at
        timestamptz expires_at
    }
```

---

## 3. Relationship & Cardinality Matrix

| Parent Entity | Child Entity | Cardinality | Foreign Key | On Delete | On Update | Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `roles` | `users` | `1 : N` | `users.role_id` | `RESTRICT` | `CASCADE` | Prevent deleting a role still assigned to users. |
| `users` | `riders` | `1 : 0..1` | `riders.user_id` (UK) | `CASCADE` | `CASCADE` | A rider profile cannot exist without its user account. |
| `stores` | `orders` | `1 : N` | `orders.store_id` | `RESTRICT` | `CASCADE` | Preserve financial/order records; deactivate stores instead of deleting. |
| `riders` | `orders` | `1 : N` | `orders.rider_id` (Nullable) | `SET NULL` | `CASCADE` | Order starts unassigned (`PLACED`/`ACCEPTED`) and retains history if rider is removed. |
| `orders` | `order_history` | `1 : N` | `order_history.order_id` | `CASCADE` | `CASCADE` | History belongs strictly to the parent order lifecycle. |
| `users` | `order_history` | `1 : N` | `order_history.changed_by` | `SET NULL` | `CASCADE` | Audit trail survives even if user is purged. |
| `users` | `notifications` | `1 : N` | `notifications.recipient_id` | `CASCADE` | `CASCADE` | User inbox cleared if account is permanently removed. |
| `users` | `system_logs` | `1 : N` | `system_logs.user_id` | `SET NULL` | `CASCADE` | Security/audit logs must remain immutable. |
| `users` | `sessions` | `1 : N` | `sessions.user_id` | `CASCADE` | `CASCADE` | Deleting a user invalidates all refresh sessions. |
| `users` | `settings` | `1 : N` | `settings.updated_by` | `SET NULL` | `CASCADE` | Config remains if the admin who edited it leaves. |

---

## 4. Naming Standards

- **Tables**: `snake_case`, plural nouns (`users`, `order_history`, `system_logs`).
- **Columns**: `snake_case`, descriptive (`password_hash`, `active_orders_count`, `customer_latitude`).
- **Prisma Models**: `PascalCase`, singular (`User`, `OrderHistory`, `SystemLog`), mapped via `@@map(...)` and `@map(...)`.
- **PostgreSQL Enums**: `snake_case` (`order_status`, `rider_availability`), uppercase values (`PLACED`, `RIDER_ASSIGNED`).
- **Indexes**: `idx_<table>_<columns>` (e.g., `idx_orders_status_created_at`).
- **Constraints**: `chk_<table>_<rule>` (e.g., `chk_orders_amount_positive`).

---

## 5. Indexing Strategy

| Index Name | Table & Columns | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `users_email_key` | `users(email)` | Unique B-Tree | Fast login & duplicate email prevention. |
| `idx_users_active_email_unique` | `users(email) WHERE deleted_at IS NULL` | Partial Unique | Enforces uniqueness for active accounts while allowing re-registration after soft delete if desired. |
| `idx_users_role_id` | `users(role_id)` | B-Tree | Role-based user filtering. |
| `idx_users_status` | `users(status)` | B-Tree | Active/suspended user queries. |
| `idx_riders_dispatch_ready` | `riders(active_orders_count, current_latitude, current_longitude) WHERE online_status = true AND availability = 'AVAILABLE'` | Partial Composite | Ultra-fast nearest/least-loaded rider lookup during dispatch. |
| `idx_riders_location` | `riders(current_latitude, current_longitude)` | Composite B-Tree | Bounding-box geospatial filtering for live fleet map. |
| `idx_stores_status` / `idx_stores_location` | `stores(status)`, `stores(latitude, longitude)` | B-Tree | Active hub lookup and store proximity queries. |
| `idx_orders_active_queue` | `orders(status, created_at DESC) WHERE status IN ('PLACED','ACCEPTED','RIDER_ASSIGNED','PICKED_UP')` | Partial Composite | Keeps live operations console fast regardless of historical order volume. |
| `idx_orders_active_by_rider` | `orders(rider_id, status) WHERE rider_id IS NOT NULL AND status IN ('RIDER_ASSIGNED','PICKED_UP')` | Partial Composite | Rider app active deliveries & capacity check. |
| `idx_orders_store_status_created_at` | `orders(store_id, status, created_at DESC)` | Composite B-Tree | Store-level order feed & SLA monitoring. |
| `idx_order_history_order_timestamp` | `order_history(order_id, timestamp ASC)` | Composite B-Tree | Chronological timeline rendering for a single order. |
| `idx_notifications_unread_recipient` | `notifications(recipient_id, created_at DESC) WHERE read = false` | Partial Composite | Unread badge count & inbox feed. |
| `idx_system_logs_entity_timestamp` | `system_logs(entity, entity_id, timestamp DESC)` | Composite B-Tree | Entity-specific audit trail inspection. |
| `idx_sessions_user_expires` | `sessions(user_id, expires_at)` | Composite B-Tree | Session validation and expired token cleanup. |

---

## 6. Migration Strategy

Migrations must execute in strict topological dependency order so every foreign key target exists before it is referenced:

1. **Enums** (`role_type`, `user_status`, `rider_availability`, `store_status`, `order_status`, `notification_type`)
2. **`roles`** (root RBAC lookup)
3. **`users`** (references `roles`)
4. **`stores`** (independent hub entity)
5. **`riders`** (references `users`)
6. **`orders`** (references `stores` and `riders`)
7. **`order_history`** (references `orders` and `users`)
8. **`notifications`** (references `users`)
9. **`system_logs`** (references `users`)
10. **`settings`** (references `users`)
11. **`sessions`** (references `users`)
12. **`analytics_cache`** (independent cache table)
13. **PostgreSQL `CHECK` Constraints & Partial Indexes** (`prisma/sql/constraints.sql`)

---

## 7. Performance, Transactions & Security

- **Cursor-Based Pagination**: Use `(created_at, id)` keyset/cursor pagination (`take`, `cursor`) on `orders`, `notifications`, and `system_logs` to avoid `OFFSET` degradation on deep pages.
- **Transactional Integrity**: Wrap order assignment (`UPDATE orders` + `INSERT order_history` + `UPDATE riders.active_orders_count` + `INSERT notifications`) inside `prisma.$transaction(..., { isolationLevel: 'ReadCommitted' })` with row-level locking (`SELECT ... FOR UPDATE` when checking rider capacity) to prevent double-assignment race conditions.
- **Connection Pooling**: Use PgBouncer (transaction pooling mode) or Prisma Accelerate in production to bound PostgreSQL backend connections under high rider telemetry concurrency.
- **Caching**: Cache heavy aggregations in Redis (hot) and `analytics_cache` (warm fallback) with short TTLs (1–15 min).
- **Security**:
  - Store only salted `scrypt` / `argon2id` password hashes in `password_hash` and SHA-256 hashes of refresh tokens in `sessions.refresh_token_hash`.
  - Use Prisma parameterized queries exclusively (zero string-interpolated `$queryRawUnsafe`).
  - Always project explicit `select` fields on `User` queries so `passwordHash` is never serialized.
