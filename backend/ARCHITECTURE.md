# FleetFlow — Enterprise Backend Architecture

## 1. Layered Architecture

```mermaid
flowchart TD
    Client["Client (Admin Console / Rider App)"] --> Security["Security Middlewares (Helmet, CORS, Rate Limiter)"]
    Security --> Routes["Presentation Layer: Express Routes (/api/v1/*)"]
    Routes --> AuthMW["Auth & RBAC Middlewares (JWT + Role Check)"]
    AuthMW --> ValMW["Validation Middleware (Zod Schemas)"]
    ValMW --> Controllers["Controllers (HTTP Request / Response Only)"]
    Controllers --> Services["Business Services Layer (SOLID Domain Logic)"]
    Services --> EventBus["Domain Event Bus"]
    EventBus --> Socket["Socket.IO Real-Time Broadcaster"]
    Services --> Repos["Repository Layer (Data Access Abstraction)"]
    Repos --> Prisma["Prisma ORM"]
    Prisma --> Postgres[("PostgreSQL Database")]
    Jobs["Node Cron Background Jobs"] --> Services
```

---

## 2. Folder Structure & Responsibilities

| Directory / File | Responsibility |
| :--- | :--- |
| `prisma/schema.prisma` | PostgreSQL schema with UUIDs, enums, foreign keys, composite indexes, and soft deletes. |
| `src/config/` | Environment variables (`env.js`), Prisma singleton (`prisma.js`), and Pino logger (`logger.js`). |
| `src/constants/` | Roles (`ADMIN`, `RIDER`), order/rider statuses, allowed state transitions, HTTP status codes. |
| `src/middlewares/` | JWT authentication, RBAC role guards, Zod request validation, rate limiting, centralized error handler. |
| `src/validators/` | Zod schemas for UUIDs, coordinates (`lat`/`lng`), amounts, statuses, roles, and payloads. |
| `src/repositories/` | Pure database query layer wrapping Prisma (`user`, `order`, `rider`, `store`, `notification`, `log`). |
| `src/services/` | All 11 independent business services containing domain rules and transactions. |
| `src/controllers/` | Thin HTTP handlers delegating to services and returning standardized JSON responses. |
| `src/routes/` | Versioned REST API route definitions (`/api/v1/*`) with middleware bindings. |
| `src/jobs/` | Scheduled `node-cron` workers (Auto-Cancel, Movement Engine, Analytics, Log Cleanup). |
| `src/events/` | In-process `EventEmitter` decoupling business services from Socket.IO transport. |
| `src/socket/` | Authenticated Socket.IO server with role/rider rooms (`role:ADMIN`, `rider:<id>`). |
| `src/utils/` & `src/helpers/` | `AppError` hierarchy, `apiResponse` formatter, Haversine `geo.js`, JWT helpers, `asyncHandler`. |
| `src/seed/` | Idempotent database seeder for initial Admin, Rider, and Store records. |
| `tests/` | Unit, integration, business rule, and API test suites. |

---

## 3. Database Relationships (ER Diagram)

```mermaid
erDiagram
    USERS ||--o| RIDERS : "has profile"
    USERS ||--o{ REFRESH_TOKENS : "owns"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ SYSTEM_LOGS : "acts in"
    STORES ||--o{ ORDERS : "fulfills"
    RIDERS ||--o{ ORDERS : "delivers"
    ORDERS ||--o{ ORDER_HISTORY : "tracks"
```

---

## 4. Authentication & RBAC Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Auth Route
    participant M as Auth/Role Middleware
    participant S as Auth Service
    participant DB as PostgreSQL

    C->>R: POST /api/v1/auth/login (email, password)
    R->>S: authService.login()
    S->>DB: Find User & Verify bcrypt hash
    DB-->>S: User + RiderProfile
    S-->>C: 200 OK { accessToken (15m), refreshToken (7d) }

    C->>R: GET /api/v1/orders (Bearer accessToken)
    R->>M: authenticate() -> authorize('ADMIN')
    M-->>C: 401/403 if invalid or RIDER role
    M->>R: Pass to orderController.list
```

---

## 5. Order Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> PLACED
    PLACED --> ACCEPTED : Admin Accepts
    PLACED --> CANCELLED : Admin / Auto-Cancel (>2m)
    ACCEPTED --> RIDER_ASSIGNED : Nearest Rider Algorithm
    ACCEPTED --> CANCELLED : Admin Cancels
    RIDER_ASSIGNED --> PICKED_UP : Rider Reaches Store
    PICKED_UP --> DELIVERED : Rider Reaches Customer
    DELIVERED --> [*]
    CANCELLED --> [*]
```

**Enforced Rules (`statusService.validateTransition`)**:
- No skipping states (e.g., `PLACED` cannot jump to `DELIVERED`).
- No backwards transitions (e.g., `PICKED_UP` cannot revert to `ACCEPTED`).
- Cancellation is permitted **only** in `PLACED` or `ACCEPTED` states (before rider assignment).

---

## 6. Auto-Assignment & Movement Engine Sequence

```mermaid
sequenceDiagram
    participant Cron as Movement Job (1s)
    participant Assign as Assignment Service
    participant Move as Movement Service
    participant Status as Status Service
    participant DB as PostgreSQL
    participant WS as Socket.IO

    Note over Assign: On Order Accepted
    Assign->>DB: Fetch ONLINE/BUSY riders with activeOrdersCount < 2
    Assign->>Assign: Compute Haversine distance to Store
    Assign->>DB: Atomic Transaction: Assign Rider & Increment Workload
    Assign->>WS: Emit order:updated + notification:new

    loop Every 1 Second
        Cron->>Move: stepActiveDeliveries()
        Move->>DB: Fetch RIDER_ASSIGNED & PICKED_UP orders
        Move->>DB: Update rider lat/lng toward Store or Customer
        Move->>WS: Broadcast rider:location
        alt Reached Store (RIDER_ASSIGNED)
            Move->>Status: Transition to PICKED_UP
        else Reached Customer (PICKED_UP)
            Move->>Status: Transition to DELIVERED & Decrement Workload
        end
    end
```

---

## 7. REST API Specification (`/api/v1`)

| Domain | Method & Path | Roles | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /auth/login` | Public | Login with email & password, returns JWTs |
| **Auth** | `POST /auth/refresh-token` | Public | Issue new short-lived access token |
| **Auth** | `POST /auth/logout` | Authenticated | Revoke refresh token & log audit event |
| **Orders** | `POST /orders` | `ADMIN` | Create new delivery order |
| **Orders** | `GET /orders` | `ADMIN` | Paginated & filtered orders list |
| **Orders** | `GET /orders/:id` | `ADMIN`, `RIDER` | Full order details + status timeline |
| **Orders** | `POST /orders/:id/accept` | `ADMIN` | Accept order & trigger nearest-rider assignment |
| **Orders** | `POST /orders/:id/cancel` | `ADMIN` | Cancel order (only before assignment) |
| **Orders** | `PATCH /orders/:id/status` | `ADMIN`, `RIDER` | Validated lifecycle status transition |
| **Riders** | `GET /riders` | `ADMIN` | List all riders & workloads |
| **Riders** | `GET /riders/:id` | `ADMIN`, `RIDER` | Get rider profile & active orders |
| **Riders** | `PATCH /riders/:id/location` | `ADMIN`, `RIDER` | Update live GPS coordinates & speed |
| **Riders** | `GET /riders/:id/orders` | `ADMIN`, `RIDER` | Get orders assigned to rider |
| **Stores** | `GET/POST/PUT/DELETE /stores` | `ADMIN` | Full Store CRUD with soft delete |
| **Ops** | `GET /dashboard/overview` | `ADMIN` | KPIs & status counts |
| **Ops** | `GET /analytics/report` | `ADMIN` | Delivery SLA, cancellation rate, rider stats |
| **Ops** | `GET /map/live` | `ADMIN` | Live map snapshot (for 3s polling mode) |
| **Ops** | `GET /notifications` | `ADMIN`, `RIDER` | Fetch user/global notifications |
| **Ops** | `GET /logs` | `ADMIN` | Query non-archived system & audit logs |
| **System** | `GET /health` | Public | DB connectivity & uptime probe |

### Standard Response Envelope
```json
{
  "success": true,
  "message": "Order created successfully",
  "data": { "id": "uuid", "orderCode": "ORD-8492" },
  "meta": { "page": 1, "limit": 20, "total": 140 }
}
```
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Invalid order status transition from PLACED to DELIVERED"
  }
}
```
