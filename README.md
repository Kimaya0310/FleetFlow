# FleetFlow — Smart Delivery Operations Console

FleetFlow is a full-stack operations console for managing delivery orders, stores and riders. The backend enforces order transitions and rider assignment, runs server-side rider movement and stale-order cancellation, and serves authenticated REST APIs. The React console provides admin operations, a rider dashboard, analytics and a live map.

## Architecture

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, Leaflet and Axios. `src/contexts/OperationsContext.jsx` coordinates shared operational state; service modules call the versioned API or return optional demo fixtures.
- **Backend:** Node.js 20+, Express, Zod, JWT access/refresh tokens and Pino. Routes call controllers, services contain business rules, and repositories are the Prisma data-access layer.
- **Database:** PostgreSQL, accessed through one Prisma schema at `backend/prisma/schema.prisma` and migrations in `backend/prisma/migrations/`.
- **Operations:** The API process initializes authenticated Socket.IO and registers the existing movement and auto-cancel scheduler jobs. Real-mode dashboards poll the API. Run one API instance while using the in-process scheduler.
- **API contract:** [OpenAPI specification](docs/openapi.yaml). Full backend module notes are in [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md) and [backend/README.md](backend/README.md).

## Prerequisites

- Node.js 20 or newer and npm
- PostgreSQL 16 or newer, or Docker Desktop with Docker Compose
- Git

## Install and configure

From the repository root:

```powershell
npm ci
Copy-Item backend/.env.example backend/.env
```

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string. The example uses local PostgreSQL. For Docker Compose, the Compose file overrides the database host with the internal `postgres` service name.

### Backend environment variables

| Variable | Purpose | Example/default |
|---|---|---|
| `PORT` | HTTP port; the hosting platform can supply this | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `APP_VERSION` | Value returned by `/version` | `1.0.0` |
| `DATABASE_URL` | PostgreSQL connection string for Prisma | See `backend/.env.example` |
| `JWT_SECRET` | Access-token signing secret | Use a unique random secret of 32+ characters in production |
| `JWT_EXPIRES_IN` | Access-token lifetime | `15m` |
| `REFRESH_SECRET` | Refresh-token signing secret, separate from `JWT_SECRET` | Use a unique random secret of 32+ characters |
| `REFRESH_TOKEN_TTL_MS` | Refresh-token lifetime in milliseconds | `604800000` |
| `CLIENT_URL` | Comma-separated allowed browser origins for CORS | `http://localhost:5173` |
| `LOG_LEVEL` | Pino log level | `debug` locally, `info` in production |
| `RATE_LIMIT` | Requests per IP per 15 minutes on `/api` | `2000` |
| `AUTO_CANCEL_TIMEOUT` | Age in milliseconds before a still-placed order is cancelled | `120000` |
| `MOVEMENT_INTERVAL_SECONDS` | Server-side movement tick interval | `1` |
| `AUTO_CANCEL_CHECK_INTERVAL_SECONDS` | Stale-order scan interval | `10` |

Do not commit `.env` files or use the example secrets in production. In production, set `NODE_ENV=production`, provide unique secrets, set `CLIENT_URL` to the exact HTTPS frontend origin, and use the platform-provided database URL.

### Frontend environment variables

Create a root `.env.local` when running Vite locally. For a deployed frontend, configure these in Vercel:

```dotenv
VITE_API_BASE_URL=https://YOUR-BACKEND-HOST/api/v1
VITE_USE_MOCK_API=false
```

`VITE_USE_MOCK_API` is `true` in the checked-in local example so the UI can be previewed without a backend. Set it to `false` for an API-backed demo. Vite embeds `VITE_` values at build time, so set them before building/deploying.

## Database migrations and seed data

With local PostgreSQL:

```powershell
cd backend
npm ci
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

Use `npm run prisma:migrate:deploy` in deployment environments to apply committed migrations. The seed command is idempotent for its named demo stores, accounts and `DEMO-0001` through `DEMO-0200` orders. It recreates histories for those demo orders and does not delete unrelated records. It creates 5 stores, 10 located rider accounts (2 BUSY, 6 AVAILABLE, 1 ONLINE and 1 OFFLINE), and 200 orders distributed as 40 PLACED, 40 ACCEPTED, 8 RIDER_ASSIGNED, 2 PICKED_UP, 70 DELIVERED and 40 CANCELLED. Active assignments respect each rider's two-order capacity; cancelled orders have no rider and only pre-assignment cancellation history.

## Demo credentials

These are development/demo credentials created by the seed command. Change them before exposing any seeded database to the public internet.

| Role | Email | Password |
|---|---|---|
| Admin | `ops@fleetflow.io` | `FleetFlow@2026` |
| Rider | `arjun.rider@fleetflow.io` | `FleetFlow@2026` |

The other nine seeded rider accounts also have individual emails (`rider02@fleetflow.io` through `rider10@fleetflow.io`) and use the same demo password.

## Run locally

Start the backend in one terminal:

```powershell
cd backend
npm run dev
```

Start the frontend from the repository root in another terminal:

```powershell
npm run dev
```

Vite prints the local console URL (normally `http://localhost:5173`). The backend listens on the configured port (normally `http://localhost:5000`). To run the stack with Docker Compose instead, create `backend/.env` from `backend/.env.example`, then run:

```powershell
cd backend
docker compose up --build
```

Compose starts PostgreSQL, applies migrations, then starts the API. Run the frontend separately with `npm run dev`.

## API documentation and health

- OpenAPI contract: [`docs/openapi.yaml`](docs/openapi.yaml)
- Health: `GET /health`
- Readiness (includes database health): `GET /ready`
- Liveness: `GET /live`
- Version/runtime: `GET /version`
- Business routes are under `/api/v1` (auth, orders, riders, stores and operations).

The API does not host Swagger UI; use the OpenAPI YAML in an OpenAPI-compatible viewer.

## Deployment

### Backend on Render or Railway

**Render native Node service:** set the service root directory to `backend`, build with `npm ci && npm run prisma:generate`, start with `npm run start:prod`, and use `/ready` as the health-check path. Configure a pre-deploy command `npm run prisma:migrate:deploy` where pre-deploy commands are available. Otherwise, run that migration command once from the service shell before switching traffic to a release that requires the migration.

**Railway or another Docker deployment:** use the repository root as the Docker build context and `backend/Dockerfile` as the Dockerfile. The Dockerfile has a `migrate` target used by Compose and a `runtime` target for the API. Run the `migrate` target once as a release job before starting/updating the `runtime` service. The Docker health check uses the configured `PORT` and requests `/health`.

For either host, provision PostgreSQL and configure the backend with:

- `DATABASE_URL` from the managed PostgreSQL service
- `NODE_ENV=production`
- `JWT_SECRET` and `REFRESH_SECRET` as separate random values, each at least 32 characters
- `JWT_EXPIRES_IN=15m`, `REFRESH_TOKEN_TTL_MS=604800000`
- `CLIENT_URL` set to the Vercel frontend origin (no path; multiple origins may be comma-separated)
- `LOG_LEVEL=info`, `RATE_LIMIT=2000` (the console polls several endpoints every five seconds; login has its own stricter limiter)
- `AUTO_CANCEL_TIMEOUT=120000`, `MOVEMENT_INTERVAL_SECONDS=1`, `AUTO_CANCEL_CHECK_INTERVAL_SECONDS=10`

Use `/ready` as the host health-check path. Apply migrations with `npm run prisma:migrate:deploy` as a pre-deploy/one-off command before starting the API. If using the Docker targets directly, run the image's `migrate` target once before the `runtime` target. Seed the database once with `npm run prisma:seed` only when demo records are wanted. Keep a single API instance because the scheduler is process-local.

### Frontend on Vercel

Import the repository, keep the project root as the Vercel root directory, use the Vite build command `npm run build`, and publish `dist`. Set `VITE_API_BASE_URL` to the backend's HTTPS URL ending in `/api/v1` and `VITE_USE_MOCK_API=false` for Production and Preview environments as appropriate. Add the deployed Vercel origin to the backend's `CLIENT_URL` allowlist, then redeploy the backend if its environment changed.

The root [`vercel.json`](vercel.json) rewrites client-side routes to `index.html` so refreshing a nested route loads the React app.

## Production checklist

See the [release review](docs/RELEASE_REVIEW.md) for verification results and outstanding checks.

- Confirm `/ready` succeeds after deployment and `/live` returns an alive response.
- Confirm the frontend was built with mock mode disabled and the correct HTTPS API base URL.
- Confirm backend CORS allows only the intended frontend origins and production JWT secrets are unique.
- Apply database migrations before starting the updated API; take a database backup before production schema changes.
- Use one backend instance while the in-process scheduler runs.
- Demo credentials are public in this README; use only in a demo database and rotate/change them before production use.
