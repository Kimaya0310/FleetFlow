# FleetFlow release review

## Evidence and scope

Verified locally — the frontend production build, Prisma schema validation, and seven functional test suites (28 tests). The tests use mocks and do not establish that a live database or hosted deployment works.

Inferred from source — the application has the order lifecycle, nearest-rider assignment, a two-order capacity limit, scheduled movement and cancellation, dashboard pages, map, analytics, seed script, and hosting instructions.

Not tested — live PostgreSQL migrations, seed execution, end-to-end startup and browser flows, hosted URLs, and security-specific behavior. Docker Desktop's Linux engine was unavailable during this review. No deployment was performed.

## Assignment checklist

The assignment document is the source for this checklist. Complete means the implementation is present in source unless explicitly marked verified above.

| Requirement | Status | Evidence or limitation |
|---|---|---|
| Node.js, Express, PostgreSQL, React and Vite | ✅ Complete | Package manifests and Prisma schema |
| Admin and Rider login and roles | ⚠ Partial | Routes and role handling exist; security behavior remains unverified |
| Password hashing and JWT | ⚠ Partial | Implementations are present; security verification remains outstanding |
| Create, list and view orders with store, coordinates and amount | ✅ Complete | Order routes, schemas and service |
| Status progression without skipped steps | ✅ Complete | State-machine tests passed |
| Cancel only before assignment | ✅ Complete | Transition rules and lifecycle tests |
| Nearest available rider on acceptance | ✅ Complete | Assignment service and ranking tests |
| Maximum two active orders per rider | ✅ Complete | Capacity checks and assignment tests |
| Automatic cancellation after two minutes | ✅ Complete | Default timeout and scheduled service; race regression test passed |
| Server-side movement every second, pickup and delivery | ⚠ Partial | Scheduler and movement service exist; live timing remains unverified |
| Admin dashboard with live status groups and actions | ⚠ Partial | Pages and polling exist; browser flow not exercised |
| Live map with clickable riders and orders | ⚠ Partial | Live data integration builds; browser rendering not exercised |
| Logged-in rider's orders and status | ⚠ Partial | Rider dashboard endpoint and page exist; live flow not exercised |
| Five stores, ten located riders and 200 orders | ⚠ Partial | Seed plans these counts; execution not verified |
| Demo logins and local setup instructions | ⚠ Partial | README contains both; login not verified against a seeded database |
| Public GitHub repository and regular commits | ⚠ Partial | Local history exists; public visibility and submission history unverified |
| Public hosted link | ❌ Missing | No verified live URL available in the repository |
| Demo video and Google Form submission | ❌ Missing | No video link or submission evidence found |
| Socket.IO, Docker, tests, reports and mobile layout (bonus) | ⚠ Partial | Source and Docker files exist; hosted, Docker, mobile and CI behavior unverified |

## Changes

- Included the required frontend demo fixture in Git's allowed files so clean checkouts can build.
- Connected the real map to the existing live-map API for stores and use assigned-order coordinates for customers.
- Corrected route display after pickup and status distribution updates.
- Guarded automatic cancellation against an order being accepted after the stale scan.
- Added a regression test and corrected stale architecture documentation.

The demo fixture is currently untracked. Include `src/data/mockData.js` in the next commit.

## Runtime configuration

These values are taken from the existing example files and runtime defaults. Production values depend on the chosen host.

| Variable | Component | Purpose | Local example | Production |
|---|---|---|---|---|
| `PORT` | Backend | HTTP listener | `5000` | Platform-provided port |
| `NODE_ENV` | Backend | Runtime mode | `development` | `production` |
| `APP_VERSION` | Backend | Version response | `1.0.0` | Release version |
| `DATABASE_URL` | Backend | PostgreSQL connection | Local URL in `backend/.env.example` | Managed database URL |
| `CLIENT_URL` | Backend | Browser origin | `http://localhost:5173` | Actual frontend origin |
| `LOG_LEVEL` | Backend | Log verbosity | `debug` | `info` |
| `RATE_LIMIT` | Backend | API request limit | `2000` | Existing configured limit |
| `AUTO_CANCEL_TIMEOUT` | Backend | Timeout in milliseconds | `120000` | `120000` |
| `MOVEMENT_INTERVAL_SECONDS` | Backend | Movement interval | `1` | `1` |
| `AUTO_CANCEL_CHECK_INTERVAL_SECONDS` | Backend | Cancellation scan interval | `10` | `10` |
| `VITE_API_BASE_URL` | Frontend | API base URL | `http://localhost:5000/api/v1` | Actual backend origin plus `/api/v1` |
| `VITE_USE_MOCK_API` | Frontend | Demo mode | `false` for real data | `false` |

Backend settings belong in `backend/.env` locally and the backend host's environment settings in production. Frontend settings belong in root `.env.local` or the frontend host's build environment. Existing authentication settings are documented in the [README](../README.md); their security has not been audited here.

The map uses OpenStreetMap tiles with Leaflet. No map API key is configured in this implementation.

## Deployment handoff

Use the existing instructions in [README](../README.md) for Render or Railway, PostgreSQL and Vercel. Deploying is a separate manual action.

| URL | Local example | Production configuration |
|---|---|---|
| API | `http://localhost:5000/api/v1` | Set `VITE_API_BASE_URL` to the actual backend HTTPS origin plus `/api/v1` |
| Frontend | `http://localhost:5173` | Use the actual Vercel origin for `CLIENT_URL` |
| Readiness | `http://localhost:5000/ready` | Use the backend origin plus `/ready` |
| Liveness | `http://localhost:5000/live` | Use the backend origin plus `/live` |
| API contract | `docs/openapi.yaml` | Open the same specification in an OpenAPI viewer |

No production hostnames are known yet. The frontend build command is `npm run build` and its output is `dist`. The backend root is `backend`, with build `npm ci && npm run prisma:generate` and start `npm run start:prod`. Apply committed migrations with `npm run prisma:migrate:deploy` before starting the release. Run `npm run prisma:seed` only against a designated demo database because it replaces the named demo records and histories.

## Release decision

No-Go until a disposable PostgreSQL database passes migration, seed and end-to-end checks, and the outstanding security review is completed. Confirm the hosted URLs, record the demonstration and submit the required links separately. The scheduler is process-local, so the current deployment should use one backend instance.

## Provisional scores

Production readiness — 48/100. This is an evidence checklist estimate, with 20/20 for the build, 18/25 for source-level functional checks, 0/20 for live database verification, 0/20 for hosted verification and 10/15 for documentation. Security review is outstanding and is not scored separately.

Assignment completion — 61/100. This subjective estimate assigns 24/30 for business rules, 15/25 for the working app, 12/20 for code quality, 5/15 for hosting and seed verification, and 5/10 for bonus items. These are not official marks. No live release or submission has been verified.
