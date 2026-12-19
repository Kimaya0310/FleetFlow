# FleetFlow assignment review

The assignment PDF, FullStack_Assignment_Delivery.pdf, is the reference. Status describes source coverage unless a check is explicitly marked verified. Live database and hosted behavior remain unverified.

## Required items

| Requirement | Status | Evidence or limitation |
|---|---|---|
| Delivery operations admin console, no customer app required | ✅ | Admin dashboard and order management pages |
| Node.js and Express | ✅ | Backend package and application |
| PostgreSQL | ✅ | Prisma schema and PostgreSQL migrations; schema validation passed |
| React with Vite | ✅ | Frontend build passed |
| Admin and Rider login | ⚠ | Existing flow is present; authentication behavior was not verified in this pass |
| Token required for protected APIs and role-specific actions checked on server | ⚠ | Existing implementation; authorization verification was not performed |
| JWT and bcrypt password hashing | ⚠ | Existing implementation; security verification was not performed |
| Create, list and view orders | ✅ | Order endpoints and frontend pages |
| Order store, customer coordinates and amount | ✅ | Order model, form and request schemas |
| Reject invalid order input | ✅ | Order validation tests passed |
| PLACED → ACCEPTED → RIDER_ASSIGNED → PICKED_UP → DELIVERED | ✅ | Transition map and lifecycle unit tests |
| No skipped steps; cancellation only while placed or accepted | ✅ | Transition tests passed |
| Automatically assign nearest free rider on acceptance | ✅ | Assignment service, ranking tests and pending retry job |
| Maximum two active orders per rider | ✅ | Capacity logic and assignment tests |
| Cancel unaccepted orders after two minutes | ✅ | Default timeout and scheduled service; live timing unverified |
| Server movement each second, store then customer, automatic pickup and delivery | ⚠ | Movement service and scheduler tests passed; live timing unverified |
| Live admin status groups and accept/cancel buttons | ⚠ | Dashboard and polling implemented; live database flow unverified |
| Live map of riders with click-to-view orders | ⚠ | Leaflet map and selection observed in a local mock preview; live backend updates unverified |
| Logged-in rider sees orders and statuses | ⚠ | Rider dashboard and polling implemented; live flow unverified |
| Leaflet with OpenStreetMap, no map key | ✅ | OpenStreetMap tiles and attribution observed in local preview |
| Seed at least five stores, ten located riders and 200 orders in different statuses | ⚠ | Seed script defines these counts; database execution unverified |
| Admin and Rider demo logins in README | ⚠ | Documented; seeded login unverified |
| Laptop setup, seed command and live link in README | ⚠ | Setup and seed instructions exist; public live link unverified |
| Public GitHub repository and regular commits | ⚠ | Local commit history exists; public visibility and submission unverified |
| Public live URL | ❌ | No verified public URL available |
| Three-to-five-minute video showing creation, assignment, capacity, auto-cancel and delivery | ❌ | No video link found |
| Google Form submission before 19 Dec 2026, 10 AM IST | ⚠ | External submission and timing unverified |

## Optional bonuses

| Requirement | Status | Evidence or limitation |
|---|---|---|
| Socket.IO live updates | ⚠ | Server integration exists; browser polling remains in use |
| Docker Compose starts backend, frontend and database | ⚠ | Compose includes backend and PostgreSQL; frontend runs separately |
| Status and capacity tests run with GitHub Actions | ⚠ | Functional tests passed locally; CI execution unverified |
| Average delivery time, orders per rider and cancellation rate | ✅ | Analytics service and page |
| Mobile-friendly dashboard | ⚠ | Responsive layouts present; phone browser not tested |

## Focused change

Accepted orders that could not immediately obtain a rider are now retried by the existing scheduler at the cancellation-check interval. The retry uses the existing assignment transaction and capacity rules. No database schema or API endpoint changed. Added unit tests for unavailable riders and concurrent order changes.

## Verification

- Frontend production build passed.
- Prisma schema validation passed.
- Seven functional test suites passed, 31 tests total.
- The earlier local map preview rendered OpenStreetMap tiles, markers and routes, with no observed console errors.
- Live migrations, seed execution, backend startup against a database, hosted URLs and security-specific checks remain unverified.

## Release decision

**NO-GO** for submission until live database and end-to-end checks, the public deployment and required submission artifacts are confirmed. Authentication and authorization verification remains outstanding.

Provisional production readiness is **48/100**, using the evidence checklist in the release review. Provisional assignment completion is **62/100**, allocating 24/30 to business rules, 16/25 to the working app, 12/20 to code quality, 5/15 to hosting and seed, and 5/10 to bonuses. These are estimates and do not represent official marks.
