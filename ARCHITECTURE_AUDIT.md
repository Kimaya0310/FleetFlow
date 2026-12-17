# FleetFlow Architecture and Implementation Audit

Audit basis: repository contents present on 2026-12-17, before the stabilization changes summarized in the appendix. The sixteen sections below are a historical snapshot; architecture documents and OpenAPI were treated as intended contracts, not proof of running behavior. The workspace already had numerous modified and untracked backend files at inspection time, so those findings described that working tree rather than a clean commit.

## 1. Project Overview

FleetFlow is presented as a delivery operations console for dispatch, rider tracking, order lifecycle, analytics, and admin/rider workflows. It is a React/Vite frontend and a separately packaged Express/Prisma/PostgreSQL backend. The frontend currently defaults to a demonstration/mock mode and its screens are largely locally state-driven. The backend contains substantial service/repository code, but its active v1 routers are placeholders and the legacy implemented routes are not mounted. Additionally, shared backend constants and JWT configuration names do not match their consumers. Therefore the codebase has a broad foundation, but cannot currently be considered an integrated production system.

Completion estimates (heuristic, implementation vs. stated product scope): frontend 50%, backend 35%, database 65%, business logic 35%, tests 15%, deployment 20%, overall 40%. These percentages represent functional completeness, not measured project progress.

Stack: React 19, React Router 7, Vite 6, Tailwind 3, Axios, Framer Motion, Leaflet/React Leaflet; Node 20+, Express 4, Prisma 6, PostgreSQL, JWT/bcrypt, Socket.IO, node-cron, Winston, Jest/Supertest.

Top-level organization: `src/` frontend; `backend/src/` backend; `prisma/` root schema/seed/SQL; `backend/prisma/` second schema; `docs/` OpenAPI and database architecture. Frontend and backend have separate package manifests. There is no root workspace/orchestration manifest.

## 2. Folder Structure

```text
.
├── docs/                         OpenAPI contract and database design narrative
├── prisma/                       Main Prisma schema, TypeScript seed, SQL constraints
├── src/                           React application
│   ├── animations/                Framer Motion variants
│   ├── api/                       Axios client
│   ├── components/{charts,layout,map,ui}/ Reusable UI, map, charts
│   ├── constants/                 Routes and UI status/role constants
│   ├── context/                   Legacy mock AppContext
│   ├── contexts/                  Auth, operations, theme providers
│   ├── data/                      Large demo/mock data module
│   ├── hooks/                     Context-facing hooks and polling
│   ├── layouts/                   Admin, rider, auth shells
│   ├── pages/                     Login, dashboard, orders, riders, map, analytics, settings
│   ├── routes/                    Route and role gates
│   ├── services/                  Axios/mock service wrappers
│   ├── styles/                    Main imported Tailwind CSS
│   ├── types/                     JSDoc model definitions
│   └── utils/                     Formatters/coordinate helpers
├── backend/
│   ├── prisma/                    Minimal competing schema declaration
│   ├── src/{config,constants,controllers,events,helpers,jobs,middlewares,
│   │       repositories,routes,seed,services,socket,types,utils,validators}/
│   └── tests/                     Two Jest suites and setup/mock
├── package.json                   Frontend Vite package
├── tailwind.config.js, vite.config.js, postcss.config.js
└── index.html
```

No `src/assets` folder or static media collection was found. `src/data` is an actively imported mock-data folder, not unused. `src/context/AppContext.jsx` appears unused by the active app tree; current app uses `contexts/`. `src/index.css` appears not imported (`main.jsx` imports `styles/index.css`). `backend/src/config/prisma.js` and `backend/src/socket/socketManager.js` appear unused by the active server path; alternate implementations exist in `database.js` and `socket/index.js`. `backend/src/validators/common.validator.js`, `base.repository.js`, and root `prisma/seed.ts` are not wired by observed app scripts/route flow. `backend/src/seed/seed.js` is also not exposed by an npm seed script. No backend migration directory is present in the enumerated project files. Missing/unclear product folders include deployment manifests beyond a basic Dockerfile/Compose, CI configuration, frontend tests, and migration history. Do not infer that generated folders excluded from inventory are absent in deployment.

## 3. Frontend Analysis

Pages/routes: `/login`; protected admin `/dashboard`, `/orders`, `/orders/:id`, `/riders`, `/map`, `/analytics`, `/settings`; protected rider `/rider-dashboard`; catch-all not found. `RootRedirect` sends unauthenticated users to login and role users to their dashboard. Lazy page imports use a skeleton Suspense fallback. `ProtectedRoute`, `AdminRoute`, and `RiderRoute` implement client-side gates only.

The app composition is ThemeProvider > AuthProvider > OperationsProvider > BrowserRouter. OperationsProvider fetches orders/riders/dashboard at mount via service wrappers, but all wrappers default to `USE_MOCK_API` unless `VITE_USE_MOCK_API=false`; initial arrays are mock data. Local telemetry is simulated on a 1.2 second polling timer. Dashboard statistics add hard-coded offsets to local values. Maps use Leaflet and mock warehouse/store/customer/rider coordinates; charts are custom SVG/CSS, not a charting dependency. Framer Motion variants provide transitions. Tailwind plus CSS supports dark mode and responsive grid/sidebar patterns.

Pages: Admin Dashboard, Orders, Order Details, Riders, Live Map, Analytics, Settings; Rider Dashboard; Login; Not Found. Reusable UI includes table, card, status, dropdown, dialogs, modal, pagination, skeleton, toast, empty/error states, buttons, avatars, counters, header/sidebar. Loading/error state exists in operations provider and Suspense, but many views do not consistently display provider loading/error; analytics swallows errors. Settings tabs and controls are chiefly local UI state (profile, password, notifications, API keys, system rules), with toasts instead of persistence. Rider availability and telemetry are local; history includes demo data. Authentication in mock mode accepts fabricated identity; backend mode's role is not an authorization source, but login UI still has role selection. Tokens are persisted in localStorage and attached as Bearer tokens; refresh flow is absent in frontend.

Fully present as UI: navigation/layout, responsive console views, mock orders/riders/map/charts, role-specific page shells, theme, dialogs and loading primitives. Partially implemented: service layer/API client, login, order/rider operations, analytics. Missing from current UI integration: real-time Socket.IO client, persistent settings, stores screen/CRUD, reliable real API mapping, refresh handling, robust per-page error/empty/loading states, user management, notification read API integration.

## 4. Backend Analysis

Server creates HTTP server, connects through `config/database.js`, initializes `socket/index.js`, starts scheduled jobs (currently logs zero jobs), and closes jobs/socket/HTTP/DB on signals. Express middleware includes request IDs, Helmet, CORS, compression, body parsers, cookie parser, input sanitizer, Morgan, API limiter, 404, and centralized error mapping. Controllers delegate to services. Repositories use Prisma directly. Validators use Zod schemas, but `validate.middleware.js` exports `validateRequest`, while active legacy routes import `validate` (not exported); middleware barrel also exports `validateRequest`, not `validate`. The newer v1 route stubs do not use validation.

Implemented code modules exist for auth, orders, riders, stores, analytics, map snapshot, notification persistence, assignment, movement, auto-cancel function, status transitions, logging, and event emission. Operationally incomplete/unreachable: active v1 route files are empty; legacy `routes/index.js` mounts only health and v1. `operations.routes.js`, auth/order/rider/store legacy routes are not mounted. `jobs/index.js` registers no work, so auto-cancel/movement functions never run automatically. Active Socket.IO instance is unauthenticated and has no event listeners; separate `socketManager.js` implements JWT authentication and event broadcasting but is not called. `events/eventBus.js` is a basic EventEmitter; domain constants are incomplete/unavailable through shared constants barrel.

Authentication design: password bcrypt verification, access/refresh JWT creation, SHA-256 refresh-token storage/revocation, JWT role claims, role middleware. Critical inconsistency: env exports lowercase `jwtSecret`, `jwtExpiresIn`, `refreshSecret`, but `helpers/jwt.js` uses undefined uppercase names. `utils/security.js` has a second JWT helper with compatible lowercase names. Auth service imports bcryptjs, while backend dependencies declare bcrypt only. Auth endpoint is therefore not a reliable working flow. Refresh endpoint uses `/refresh-token` in legacy route while docs also describe `/refresh`.

Error handling has AppError subclasses and Prisma error normalization. Logger uses Winston console/files and audit logger. There are duplicate Prisma clients/config modules, duplicate asyncHandler helpers, duplicate socket initializers, and inconsistent logger call conventions (some calls use Winston-style message/meta, others Pino-style object/message).

## 5. Database Analysis

Primary root Prisma schema targets PostgreSQL and declares 11 models: Role, User, Rider, Store, Order, OrderHistory, Notification, SystemLog, Setting, Session, AnalyticsCache. Enums: RoleType, UserStatus, RiderAvailability, StoreStatus, OrderStatus, NotificationType. Relations cover user-role, user-rider, stores-orders, riders-orders, order-history, notifications/logs/sessions/settings. UUID keys, soft-delete timestamps, Decimal coordinates/amounts, timestamps, unique keys and multiple indexes are present. Constraints SQL adds DB-specific constraints/indexes. Root seed is TypeScript and backend seed JS is separate.

The backend-local Prisma schema is only a minimal generator/datasource declaration. Backend Dockerfile copies `backend/prisma` and generates the client from that minimal schema, while runtime repositories expect models/fields that correspond to the root schema; thus container generation is not aligned with runtime data access. The backend schema file and root schema are divergent. No migration files exist in inventory; schema and SQL alone do not prove the database can be migrated. Prisma models use names/fields inconsistent with several current service references (e.g. root schema `OrderHistory` relation timestamp vs repositories expecting `history.createdAt`; root User uses role relation/roleId while auth expects `role` scalar; root Rider fields use availability/onlineStatus/currentLatitude while services expect status/latitude/longitude). Notifications and log fields also have naming differences. Missing conceptual models relative to docs include separate persistent API keys/webhooks; docs describe settings/session/cache that are actually in root schema but not necessarily wired. No Redis dependency/schema integration exists despite OpenAPI health claims.

## 6. API Analysis

**Actually mounted application routes:** `GET /health`, `/ready`, `/live`, `/version`; `GET /api/v1/auth/*`, `/orders/*`, `/riders/*`, `/stores/*`, `/dashboard/*`, `/analytics/*` are mounted to placeholder routers with no handlers. As a result they resolve to 404. Global `/api` rate limiting applies. Health endpoints are public; DB health/readiness query PostgreSQL.

**Implemented but unmounted legacy handlers** (intended route prefixes are `/api/v1`; all need route wiring to be live):

| Method | URL | Purpose | Auth / role | Implementation and gaps |
|---|---|---|---|---|
| POST | `/api/v1/auth/login` | Login | Public + auth limiter | Controller/service exists; validator import mismatch; bcrypt package mismatch; JWT env mismatch |
| POST | `/api/v1/auth/refresh-token` | Refresh access token | Public | Service exists; schema validates; documented `/refresh` differs; JWT mismatch |
| POST | `/api/v1/auth/logout` | Revoke refresh token | Authenticated | Implemented, but frontend logout sends no refresh token |
| GET | `/api/v1/dashboard/overview` | Operational overview | Admin | Controller/service; implemented calculations, but route not mounted |
| GET | `/api/v1/analytics/report` | Aggregated report | Admin | Partial; average 14.2 is hard-coded |
| GET | `/api/v1/map/live` | Map snapshot | Admin | Snapshot query exists, no active route/frontend API match |
| GET/POST | `/api/v1/notifications`, `/notifications/read-all` | List/mark all read | Authenticated | Persistence exists; ownership query includes global notifications; no per-item read |
| GET | `/api/v1/logs` | Recent logs | Admin | Repository query exists; limit not validated/bounded |
| POST/GET | `/api/v1/orders` | Create/list | Admin | Services and schemas exist; list query values loosely handled; DB shape mismatch |
| GET | `/api/v1/orders/:id` | Order detail | Legacy route auth; currently no explicit role guard | Handler exists; rider ownership is not enforced for detail |
| POST | `/api/v1/orders/:id/accept` | Accept and auto-assign | Admin | Service exists; catches every assignment error and returns order, masking failures |
| POST | `/api/v1/orders/:id/cancel` | Cancel before assignment | Admin | Business rule exists |
| PATCH | `/api/v1/orders/:id/status` | Lifecycle transition | Admin or Rider | Transition map intended; does not verify rider is assigned to order |
| GET | `/api/v1/riders` | List | Admin | Service/repository; query filtering partial |
| GET | `/api/v1/riders/:id` | Rider detail | Admin/Rider | Rider self ownership not checked in getById controller |
| PATCH | `/api/v1/riders/:id/location` | Update location | Admin/Rider self | Controller checks own rider id; status can also be changed through location payload |
| GET | `/api/v1/riders/:id/orders` | Assigned orders | Admin/Rider self | Controller checks ownership; pagination metadata incomplete |
| GET/POST/PUT/DELETE | `/api/v1/stores[/:id]` | Store CRUD | Admin | Service exists; bodies don't map cleanly to root schema; no pagination |

Docs/OpenAPI additionally advertise user, store, rider availability/status, numerous dashboard/analytics endpoints, settings, notification per-item actions, order delete, and alternative accept/cancel methods. None are implemented by active handlers; many have no controller/service at all. The OpenAPI spec is not an accurate contract for current routes (paths, verbs, payload names, endpoint breadth differ). No reliable full API status beyond the above can be inferred from docs.

## 7. Business Logic Analysis

| Module | State | Evidence / gap |
|---|---|---|
| Authentication | Partial/broken | Auth service and refresh storage exist; constants/JWT env/dependency inconsistencies prevent reliable operation; no refresh rotation or frontend refresh |
| Orders | Partial | CRUD limited to create/list/read/accept/cancel/status; no edit/delete, filters limited; DB shape mismatch |
| Stores | Partial | CRUD/soft-delete services exist, route unmounted; input-to-model compatibility unclear |
| Riders | Partial | list/read/location/orders; no availability/status management service; self-read authorization hole |
| Assignment | Partial | nearest-rider Haversine selection and transaction; concurrency race possible because candidate capacity is read before transaction without conditional lock/update |
| Movement | Prototype | deterministic coordinate stepping; only registered assignment/travel transitions; no active scheduler registration; simulation semantics |
| Auto-cancel | Function only | stale PLACED sweep and cancellation/notification; scheduler not connected; threshold constant missing from barrel; race can double process |
| Notifications | Partial | DB repository and event emission; no push provider; socket live path not connected; read-all only |
| Analytics | Partial | status/revenue and rider aggregation; hard-coded delivery duration/top rider is first ordered rider, date-window handling absent |
| Order history | Partial | nested history writes and query exist; order detail frontend does not load history from API |
| Status validation | Intended but broken | transition service checks allowed map, but map/constants absent from constants barrel; rider role may transition arbitrary allowed order |
| Scheduler | Foundation only | cron registration helper; no jobs registered |
| Concurrency | Weak | assignment transaction not protected from competing assignments; status transition reads then writes without compare-and-swap/row lock |
| Transactions | Partial | assignment/status transaction blocks, but logs/notifications/events occur outside transaction |
| Logging | Partial | Winston file/console plus DB log repository; multiple conventions, audit not consistently used, logs endpoints unmounted |
| State machine | Partial | service implementation references missing constants; no version/locking and authorization guard incomplete |

## 8. UI vs Backend Integration

| Page | Services/data | Integration status |
|---|---|---|
| Login | authService | Mock login by default; backend shape differs (`accessToken` vs frontend expects `token`); role selection sent though backend schema does not accept it |
| Admin Dashboard | OperationsContext, derived stats | Starts with mock data; adds hardcoded metrics; endpoint wrapper is `/dashboard/overview`, backend exposes only unmounted legacy route |
| Orders | orderService/context | Mock list/actions; backend orders endpoints exist only unmounted; status vocabulary differs (`Assigned` vs `RIDER_ASSIGNED`) |
| Order Details | shared orders/riders | Does not fetch detail by ID; manual assignment calls `/orders/:id/assign`, which backend has no route for |
| Riders | shared riders/orders | Mock list; rider status endpoint called by service is absent from backend |
| Live Map | OperationsContext + mock map assets | No map-service call; frontend simulates telemetry, backend snapshot is unmounted and has no socket client |
| Analytics | analyticsService + local data | Mock by default; backend URL `/analytics/metrics` absent; errors discarded |
| Settings | local component state/mock keys | No backend settings/API-key/preferences integration |
| Rider Dashboard | shared mock orders/riders + static history | No rider-specific order API integration; status changes mutate local state and call generic status service only when non-mock |
| Not Found | none | Local navigation only |

## 9. Dependency Analysis

Frontend production: axios, framer-motion, leaflet, lucide-react, react, react-dom, react-hot-toast, react-leaflet, react-router-dom. Development: Vite/plugin-react, Tailwind, PostCSS, Autoprefixer. Backend production: Prisma Client, bcrypt, Express, express-rate-limit, express-validator, Helmet, CORS, compression, cookie-parser, dotenv, jsonwebtoken, Morgan, node-cron, Socket.IO, UUID, Winston. Backend development: Prisma CLI, Jest, Supertest, ESLint, Prettier, nodemon.

Observed dependency mismatch: auth service imports `bcryptjs`, but `bcryptjs` is not declared; `bcrypt` is declared. No frontend testing dependency; backend test packages exist. `express-validator` validator modules are partly unused alongside Zod. `backend/src/config/prisma.js` duplicate Prisma import path. `openapi.yaml` advertises Redis-related health but no Redis package/config. Dependency usage not exhaustively certified as unused from imports; unused/duplicate candidates include express-validator/common validators, duplicate helpers/config/socket modules. No additional packages are recommended as audit scope is factual reporting.

## 10. Environment Configuration

Backend `.env.example` declares PORT, NODE_ENV, APP_VERSION, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, REFRESH_SECRET, CLIENT_URL, LOG_LEVEL, RATE_LIMIT, MAP_UPDATE_INTERVAL, AUTO_CANCEL_TIMEOUT. The actual `.env` exists locally but is excluded from this report to avoid secret disclosure; `.env.test` also exists. Root `.gitignore` ignores `.env*`, but actual ignore behavior should be checked against Git history because backend working tree includes existing changes. Frontend reads `VITE_API_BASE_URL` and `VITE_USE_MOCK_API`; no frontend example file documents them. Default API URL is `https://api.fleetflow.internal/v2`, while backend is `/api/v1` on port 5000. Environment config code expects lowercase values, but JWT helper reads undefined uppercase aliases; `socketManager.js` expects `env.CORS_ORIGIN`, not provided. `config/prisma.js` reads `env.NODE_ENV`, which is not exported. `backend/src/middlewares/rateLimit.middleware.js` reads `env.RATE_LIMIT_WINDOW_MS`/`RATE_LIMIT_MAX`, not exported, but its API limiter is unused. Secrets are required and length-checked in production by env.js; no secrets are reproduced here. Map/auto-cancel interval variables are declared but current job runner doesn't use them.

## 11. Code Quality Review

| Category | Score / 10 | Basis |
|---|---:|---|
| Folder organization | 5 | Clear domain layering, but duplicated roots, contexts, schemas, helpers, config and socket paths |
| Naming consistency | 4 | API/schema/property vocabularies and enum casing diverge; duplicate exported env names |
| SOLID separation | 6 | Controllers/services/repositories separated in core backend; frontend screens and contexts combine concerns |
| Code duplication | 4 | Multiple Prisma/JWT/async/socket/context implementations; mock and backend representations diverge |
| Reusability | 6 | Shared UI and service wrappers; operations context is broad/global |
| Performance | 5 | Paginated order query and indexes exist; analytics loads all riders; repeated full data and polling; no socket at UI |
| Security | 4 | JWT/RBAC foundations, Helmet, CORS and rate limiting exist; currently broken auth wiring, localStorage token, role ownership gaps, unauthenticated active socket |
| Scalability | 4 | PostgreSQL/Prisma and event boundaries are foundations; in-process event bus, no distributed jobs/locking, incomplete telemetry transport |
| Maintainability | 4 | Good architectural intent/docs, but docs overstate implementation and duplicated/dangling modules complicate change |

## 12. Missing Features Checklist

### Frontend
- 🟡 Admin/rider operations screens exist; most data/actions use mock mode
- ✅ Routes, role gates, layouts, responsive styling, theme, UI primitives
- ❌ Real socket updates, refresh-token lifecycle, persistent settings, stores UI, complete API error handling
- 🟡 Map/charts are rendered from demo data; backend wiring absent

### Backend
- 🟡 Controllers/services/repositories for core domains exist
- ❌ Active business API route wiring (v1 files are placeholders)
- ❌ Correct shared domain constants/JWT/dependency integration
- 🟡 Auth, logging, notifications, sockets and error layer foundations
- ❌ Scheduler jobs actually registered; authenticated active socket server

### Database
- 🟡 Comprehensive root Prisma schema and SQL constraint file
- ❌ Migration history; backend-local generated schema aligned to root schema
- 🟡 Seed scripts exist but are split and not exposed consistently
- ❌ Consistent field/model mapping across schema and service code

### Business Logic
- 🟡 Order state/assignment/movement/auto-cancel/analytics logic drafted
- ❌ Correct concurrency/authorization for rider order transitions and capacity allocation
- ❌ Running auto-cancel/movement schedules, complete notification delivery, accurate time-window analytics

### Testing
- 🟡 Backend health and status unit test files exist
- ❌ Frontend tests; broad service/API/integration/concurrency/security coverage
- ❌ Verified build/start/runtime; this audit did not execute tests or build

### Deployment
- 🟡 Backend Dockerfile and Compose for PostgreSQL/API; health check
- ❌ Frontend production deployment/container, CI/CD, migration startup/release process, operational metrics/centralized logs
- 🟡 Production env and health foundations, but several contract mismatches block deployability

## 13. Current Development Stage

The project is between foundation and integration. Frontend prototype/console UI is mature in appearance but uses mock data. Backend domain foundation and schema design are present, while endpoint wiring, cross-layer contract alignment, and operational jobs remain incomplete. It has not reached reliable end-to-end testing or deployment readiness.

## 14. Recommended Next Steps

Dependency order, based only on observed pending work:

1. Resolve the contract blockers: unify root/backend Prisma schema and generated client source; reconcile schema fields with repositories/services; restore/export domain constants; align environment property names and JWT helper; reconcile bcrypt import/dependency; reconcile validation middleware exports/imports.
2. Wire implemented legacy routes or port their handlers to active v1 routes; decide one canonical API contract and align OpenAPI verbs, paths, payloads, auth, and pagination to it.
3. Add and validate migrations/seed workflow for the canonical schema; ensure Docker build uses it.
4. Complete authorization checks for rider self-resource access and order transitions; enforce assignment capacity atomically; protect status transitions against concurrent updates.
5. Register auto-cancel and movement jobs using configured intervals/timeouts; handle job errors, overlap, shutdown, and retries.
6. Use one authenticated Socket.IO initializer connected to domain events; implement frontend socket consumption or use a deliberate polling contract.
7. Align frontend endpoint base URL, API response mapping, token naming/refresh/logout, data model/status vocabulary, and route coverage; replace mock defaults only after live service flow works.
8. Wire settings, notifications, store management, and analytics only where required by existing UI/API intent; remove placeholder-only claims from API docs or implement those documented handlers.
9. Add missing integration/security/concurrency/frontend coverage and run lint/build/test/deployment verification.

## 15. Blockers

- `backend/src/constants/index.js` exports only `HTTP_STATUS`, while many modules import `ROLES`, `ORDER_STATUS`, `RIDER_STATUS`, transition maps and limits from it. This is a module-linking blocker for imported code paths.
- Main routes mount empty `routes/v1/*` modules; implemented legacy routes are not connected. Business endpoints currently return 404.
- `helpers/jwt.js` reads undefined uppercase env properties; configured env exports lowercase names. `auth.service.js` imports undeclared `bcryptjs`.
- Routes import `validate`, while validation middleware exports `validateRequest`.
- Docker generates Prisma client using a backend-local schema with no models, while code expects the root model set. Root schema field names also diverge from code.
- Frontend API default `/v2` host and mock mode do not match backend `/api/v1`; frontend auth expects `token`, backend returns `accessToken`.
- The active socket server has no auth or domain-event bridge; the more complete socket manager is unused and references incorrect environment property names.
- Scheduler starts zero jobs; movement and auto-cancel services do not execute automatically.
- Order details and rider data authorization are incomplete; order status endpoint permits rider users to request status updates without confirming order assignment.
- Assignment's candidate read and workload increment can race across concurrent assignments. Status transition is read-then-write without locking/conditional update.
- Database models/field names differ from repository assumptions; likely runtime Prisma validation/unknown-field failures.
- Documentation/API spec materially describes endpoints and structures not implemented; this is a planning hazard.
- Git working tree was already dirty with modified and untracked backend files at audit start. This report was written separately; review repository status before attributing changes or committing.

## 16. Final Summary

Estimated completion: overall 40%; frontend 50%; backend 35%; database 65%; business logic 35%; testing 15%; deployment 20%. Health: visually substantial prototype plus backend foundation, but poor end-to-end readiness due to unreachable routes and mismatched constants, auth, schema, and API contracts. Estimated remaining work is significant: first restore a single executable backend contract and schema, then wire and secure endpoints, jobs and live updates, connect the UI, and verify with systematic tests and deployment checks. These are evidence-based estimates, not schedule commitments.

## Stabilization Changes After This Snapshot

- Selected `backend/prisma/schema.prisma` as the one canonical schema, aligned model fields with repository/service usage, generated an initial migration, and pointed Prisma generation and Docker at that schema.
- Mounted implemented controllers under one `/api/v1` route registry, centralized runtime constants and environment names, unified Zod validation, JWT helpers, bcryptjs usage, Pino logging, and authenticated Socket.IO initialization.
- Aligned frontend base URL, response unwrapping, access/refresh token handling, backend role/status mapping, and rider-specific data loading. Mock mode remains the default.
- Replaced the OpenAPI document and backend architecture/database docs with the implemented contract; removed confirmed duplicate schemas, clients, socket manager, validators, and unused frontend context/styles.
- Verified frontend production build, Prisma client generation/schema validation, backend source syntax and app module imports, Docker Compose configuration, package-lock consistency (`npm ci --dry-run --offline`), and OpenAPI YAML parsing. The test suite was not run.

Remaining limitations: no scheduled task is registered; the current API has no manual rider assignment or rider-status endpoint; the frontend keeps those interactions in mock/local state; analytics chart series are unavailable from the existing backend report. Database runtime behavior against a live PostgreSQL instance was not verified.
