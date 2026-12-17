# FleetFlow Backend

FleetFlow's Express API uses one versioned route registry, one Prisma schema at `backend/prisma/schema.prisma`, PostgreSQL, JWT access/refresh tokens, and a Pino logger.

## Local setup

1. Install Node.js 20 or newer and PostgreSQL.
2. From this directory, copy `.env.example` to `.env` and set unique JWT secrets and a working PostgreSQL URL.
3. Run `npm ci`.
4. Run `npm run prisma:generate` and `npm run prisma:migrate`.
5. Optional local sample data: `npm run prisma:seed` (the included seed credentials are for development only).
6. Start with `npm run dev`.

The Vite frontend defaults to `http://localhost:5000/api/v1`; its mock mode remains enabled by default. Set `VITE_USE_MOCK_API=false` and configure `VITE_API_BASE_URL` in the frontend environment to use the API.

## Available scripts

- `npm run dev` / `npm start`: start the API.
- `npm run prisma:generate`: generate the Prisma Client from the canonical schema.
- `npm run prisma:migrate`: apply development migrations.
- `npm run prisma:migrate:deploy`: apply committed migrations in deployment.
- `npm run prisma:seed`: load local sample records.
- `npm test`: run the existing backend test suite.

## Runtime structure

```text
backend/
├── prisma/                 Canonical Prisma schema and migrations
├── src/
│   ├── config/              Environment, database, CORS, rate limit and logger
│   ├── constants/           Shared backend enums, limits and transitions
│   ├── controllers/         HTTP handlers
│   ├── events/              In-process domain event bus
│   ├── helpers/             JWT and async handler helpers
│   ├── jobs/                Cron registration foundation
│   ├── middlewares/         Auth, validation, request ID, request logging, errors
│   ├── repositories/        Prisma data access
│   ├── routes/              Health and implemented `/api/v1` route registry
│   ├── seed/                Development seed script
│   ├── services/            Domain operations
│   ├── socket/              Authenticated Socket.IO initialization and event bridge
│   ├── utils/               Errors and response envelope
│   └── validators/          Zod request schemas
└── tests/                   Existing health and lifecycle tests
```

## API routes

Health probes are `GET /health`, `/ready`, `/live`, and `/version`. Business API routes are mounted under `/api/v1`:

- Authentication: `POST /auth/login`, `/auth/refresh-token`, `/auth/logout`
- Orders: `GET/POST /orders`, `GET /orders/:id`, `POST /orders/:id/accept`, `POST /orders/:id/cancel`, `PATCH /orders/:id/status`
- Riders: `GET /riders`, `GET /riders/:id`, `PATCH /riders/:id/location`, `GET /riders/:id/orders`
- Stores: `GET/POST /stores`, `GET/PUT/DELETE /stores/:id`
- Operations: `GET /dashboard/overview`, `/analytics/report`, `/map/live`, `/notifications`, `/logs`; `POST /notifications/read-all`

All handlers use the standard `{ success, message, data, meta? }` success envelope and `{ success: false, error }` error envelope. Request validation uses Zod schemas. API details are in `../docs/openapi.yaml`.

## Configuration and operations

See `.env.example` for required variables. The Dockerfile builds from the repository root so it can copy the canonical backend Prisma directory. `docker-compose.yml` starts PostgreSQL, applies committed migrations in a one-shot service, then starts the API.

Pino emits structured JSON logs to stdout; request, application, audit, and domain event records use the same logger. Database-backed system logs are retained for the existing operations endpoint. After the database and Socket.IO initialize, the server registers rider movement (`MOVEMENT_INTERVAL_SECONDS`, default 1) and stale placed-order cancellation checks (`AUTO_CANCEL_CHECK_INTERVAL_SECONDS`, default 10). Orders are cancelled only after `AUTO_CANCEL_TIMEOUT` (default 120000 milliseconds). Graceful shutdown stops the scheduled tasks and waits for active runs.

