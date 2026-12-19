# FleetFlow Backend Architecture

## Runtime flow

```mermaid
flowchart TD
    Client --> Express[Express middleware]
    Express --> Routes[Implemented /api/v1 routes]
    Routes --> Auth[JWT and role middleware]
    Auth --> Validation[Zod request validation]
    Validation --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories --> Prisma[Prisma Client]
    Prisma --> PostgreSQL
    Services --> Events[In-process domain event bus]
    Events --> Socket[Authenticated Socket.IO bridge]
    Jobs[node-cron registration foundation] --> Services
```

`backend/src/server.js` connects PostgreSQL, creates the HTTP server, initializes Socket.IO, starts the scheduler, and performs graceful shutdown. The scheduler registers movement, stale-order cancellation, and pending-assignment retry tasks.

## Source of truth

- Database schema and migration history: `backend/prisma/schema.prisma` and `backend/prisma/migrations/`.
- Backend runtime constants: `backend/src/constants/index.js`.
- Runtime environment: `backend/src/config/env.js`, populated from `backend/.env` or `backend/.env.test`.
- API route registry: `backend/src/routes/index.js`; all implemented business routes are mounted below `/api/v1`.
- Success/error envelopes: `backend/src/utils/apiResponse.js` and `backend/src/middlewares/error.middleware.js`.
- Frontend API base URL defaults to `http://localhost:5000/api/v1`; response envelopes are unwrapped in the Axios client and UI status/role values are mapped in service adapters.

## Domain data

The canonical schema contains User, Rider, Store, Order, OrderHistory, OrderAssignmentHistory, RefreshToken, Notification, and SystemLog models. Repositories query those models using matching camelCase fields, and model names map to the existing plural snake_case table names.

## Authentication and authorization

Login verifies bcryptjs password hashes and returns an access JWT plus a refresh JWT. Refresh token hashes are stored in `RefreshToken`; logout revokes the supplied token. HTTP and Socket.IO use the same JWT helper and environment secrets. HTTP role middleware uses the shared `ROLES` constants. Rider reads and status updates check ownership at the controller boundary.

## Order lifecycle

`statusService` enforces the shared transition map and writes order history in a transaction. Assignment chooses the nearest eligible rider and updates rider/order data in a transaction. The scheduler retries unassigned ACCEPTED orders at the cancellation-check interval when riders become available. Scheduled movement advances active deliveries, and auto-cancel checks stale PLACED orders.

## Logging and events

One Pino logger writes structured JSON to stdout. HTTP request, error, audit, and domain-event logs share this logger; state changes also persist selected records through `SystemLog`. The event bus sends order, rider location, and notification events to the authenticated Socket.IO rooms.

## Known scope boundaries

The API exposes automatic assignment and reassignment through order routes, and rider status changes through rider routes. The frontend does not expose every management operation in real mode. Analytics currently returns the fields implemented by its service; the UI's hourly and revenue chart series are mock-only.
